import Constants from 'expo-constants';

import { typicalPieceWeight } from '@/domain/food/pieceWeights';
import type { FoodUnit } from '@/domain/food/ports';
import {
  RecognitionError,
  type FoodRecognizer,
  type RecognitionRequest,
  type RecognitionResult,
  type RecognizedFood,
} from '@/domain/food/recognition';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';

interface ModelChoice {
  id: string;
  /** The default level spends about 1,000 thinking tokens a photo without changing the estimate. */
  thinkingLevel?: 'low';
  timeoutMs: number;
}

/**
 * Gives the best estimate, but the free tier allows it only 20 requests a day.
 * Out of quota or overloaded, it says so in under a second and the backups start.
 * Its timeout matches the moment the late backups give up, so it never cuts the
 * wait short nor makes it longer.
 */
const PRIMARY: ModelChoice = { id: 'gemini-3.8-flash', thinkingLevel: 'low', timeoutMs: 30_000 };

/**
 * Raced against each other, since each has its own quota and capacity. Healthy,
 * they answer in 3 to 9 s, so one still silent at 15 s is stuck in Google's queue.
 * `gemini-3.1-flash-lite` shuts down on May 7, 2027; once retired it only drops
 * out of the race.
 */
const BACKUPS: readonly ModelChoice[] = [
  { id: 'gemini-3.5-flash-lite', timeoutMs: 15_000 },
  { id: 'gemini-3.1-flash-lite', timeoutMs: 15_000 },
];

/** The primary answers a photo in 7 to 21 s; still silent past this, the backups join in. */
const BACKUP_DELAY_MS = 15_000;

/**
 * Google's 503 says demand spikes "are usually temporary", so a backup that gets
 * one asks once more after this pause, if that still ends within the primary's
 * timeout. The primary never retries: its 20 daily requests are worth more.
 */
const RETRY_AFTER_MS = 2_000;

const PROMPT = [
  'Eres un nutriólogo que estima la composición de lo que una persona comió.',
  'Separa todo en ingredientes, aunque se sirvan juntos o un solo nombre los junte:',
  'cada ingrediente es un elemento con su propia cantidad. Arroz, pollo y frijoles son tres;',
  '"café con leche" son dos, café y leche, y con azúcar son tres; unos huevos con jamón son',
  'huevo y jamón; una quesadilla, tortilla y queso; un sándwich, el pan y cada cosa que lleva.',
  'Lo que se agrega (leche, azúcar, crema, queso, mantequilla, aceite, salsa) es otro elemento.',
  'Deja junto solo lo que no se puede separar, como una salsa, una masa o un pan dulce.',
  'Estima la porción de cada uno en gramos, o en mililitros si es una bebida.',
  'Da calorías y macronutrientes de la porción estimada, no por 100 gramos.',
  'Si el alimento se cuenta por piezas (huevos, tortillas, frutas, piezas de pan),',
  'incluye "grams_per_piece" con el peso de UNA sola pieza, nunca del total;',
  '"quantity" es siempre el total. Ejemplo: 2 huevos grandes son quantity 100 y',
  'grams_per_piece 50. Si no se cuenta por piezas, pon grams_per_piece en 0.',
  'En "name" pon solo el alimento, sin la cantidad: "Huevo estrellado", no "2 huevos".',
  'Conoces la cocina mexicana: chilaquiles, pozole, tamales, tacos y sus porciones típicas.',
  'Usa nombres en español. Si algo no se puede estimar, usa null en ese campo.',
  'En "summary" describe brevemente lo que identificaste y cómo parece preparado.',
].join(' ');

/** Mirrors the response_format schema so the model cannot drift from it. */
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'Descripción breve del plato en español.' },
    items: {
      type: 'array',
      description: 'Un elemento por ingrediente, nunca un platillo o bebida combinados.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Un solo ingrediente, sin la cantidad.' },
          quantity: { type: 'number', description: 'Porción estimada.' },
          unit: { type: 'string', enum: ['g', 'ml'] },
          grams_per_piece: {
            type: 'number',
            description: 'Peso de UNA pieza si se cuenta por unidades; 0 si no.',
          },
          calories: { type: 'number' },
          protein_g: { type: 'number' },
          carbs_g: { type: 'number' },
          fat_g: { type: 'number' },
        },
        // Required so the model has to decide, rather than silently leaving it out.
        required: ['name', 'unit', 'calories', 'grams_per_piece'],
      },
    },
  },
  required: ['items'],
} as const;

interface GeminiContent {
  type?: string;
  text?: string;
}

interface GeminiStep {
  type?: string;
  content?: GeminiContent[];
}

interface GeminiInteraction {
  status?: string;
  steps?: GeminiStep[];
  error?: { message?: string };
}

interface RawItem {
  name?: string;
  quantity?: number | null;
  unit?: string;
  grams_per_piece?: number | null;
  calories?: number;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
}

export function getGeminiApiKey(): string | null {
  const extra = Constants.expoConfig?.extra as { geminiApiKey?: string } | undefined;
  const key = extra?.geminiApiKey?.trim();
  return key ? key : null;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

/**
 * Pulls the generated text out of the Interaction envelope.
 *
 * The response is a timeline of steps: thoughts, tool calls and finally
 * `model_output`. Only the last `model_output` carries the answer, and its text
 * may arrive split across consecutive blocks.
 */
function extractText(interaction: GeminiInteraction): string | null {
  const outputs = (interaction.steps ?? []).filter((step) => step.type === 'model_output');
  const last = outputs[outputs.length - 1];
  if (!last) return null;

  const text = (last.content ?? [])
    .filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('');

  return text.length > 0 ? text : null;
}

function toRecognized(raw: RawItem): RecognizedFood | null {
  const name = raw.name?.trim();
  const calories = numberOrNull(raw.calories);
  if (!name || calories == null) return null;

  const unit: FoodUnit = raw.unit === 'ml' ? 'ml' : 'g';
  const quantity = numberOrNull(raw.quantity);
  let gramsPerPiece = numberOrNull(raw.grams_per_piece);
  // One piece cannot outweigh the whole portion; the model sometimes reports the
  // total there, and a wrong piece weight would show nonsense counts.
  if (gramsPerPiece != null && (gramsPerPiece <= 0 || (quantity != null && gramsPerPiece > quantity))) {
    gramsPerPiece = null;
  }
  // Lighter models sometimes skip it; common countable food has a known weight.
  if (gramsPerPiece == null && unit === 'g') {
    const typical = typicalPieceWeight(name);
    if (typical != null && (quantity == null || typical <= quantity)) gramsPerPiece = typical;
  }

  return {
    name,
    quantity,
    unit,
    gramsPerPiece,
    calories,
    proteinG: numberOrNull(raw.protein_g),
    carbsG: numberOrNull(raw.carbs_g),
    fatG: numberOrNull(raw.fat_g),
  };
}

export function createGeminiRecognizer(): FoodRecognizer {
  return {
    name: 'gemini',

    isConfigured() {
      return getGeminiApiKey() != null;
    },

    async recognize(request: RecognitionRequest, signal?: AbortSignal): Promise<RecognitionResult> {
      const apiKey = getGeminiApiKey();
      if (!apiKey) {
        throw new RecognitionError('Falta la API key de Gemini en la configuración de la app');
      }

      const description = request.description?.trim();
      if (!description && !request.image) {
        throw new RecognitionError('Describe el alimento o toma una foto');
      }

      const prompt = description ? `${PROMPT}\n\nLo que comió: ${description}` : PROMPT;

      // The image is optional: a description alone covers home cooking that no
      // barcode database has.
      const input: Record<string, unknown>[] = [{ type: 'text', text: prompt }];
      if (request.image) {
        input.push({
          type: 'image',
          data: request.image.base64,
          mime_type: request.image.mimeType,
        });
      }

      const response = await callModels(apiKey, input, signal);
      const interaction = (await response.json()) as GeminiInteraction;
      const text = extractText(interaction);
      if (!text) throw new RecognitionError('Gemini no devolvió una respuesta legible');

      let parsed: { summary?: string; items?: RawItem[] };
      try {
        parsed = JSON.parse(text) as { summary?: string; items?: RawItem[] };
      } catch {
        throw new RecognitionError('Gemini devolvió un formato inesperado');
      }

      const items = (parsed.items ?? [])
        .map(toRecognized)
        .filter((item): item is RecognizedFood => item !== null);

      if (items.length === 0) {
        throw new RecognitionError('No se reconoció ningún alimento');
      }

      return { items, summary: parsed.summary?.trim() || null };
    },
  };
}

class RequestFailure extends Error {
  constructor(
    readonly model: string,
    readonly kind: 'timeout' | 'network' | 'http',
    readonly status = 0,
    readonly detail = ''
  ) {
    super(kind === 'http' ? `HTTP ${status}` : kind);
  }
}

async function post(
  apiKey: string,
  choice: ModelChoice,
  input: Record<string, unknown>[],
  signal?: AbortSignal
): Promise<Response> {
  // React Native rejects every aborted fetch as a plain AbortError, so a timeout
  // can only be told apart from a lost connection by tracking it here.
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, choice.timeoutMs);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort, { once: true });

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: choice.id,
        input,
        response_format: { type: 'text', mime_type: 'application/json', schema: RESPONSE_SCHEMA },
        ...(choice.thinkingLevel ? { generation_config: { thinking_level: choice.thinkingLevel } } : {}),
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new RequestFailure(choice.id, 'http', response.status, detail);
    }
    return response;
  } catch (error) {
    if (error instanceof RequestFailure || signal?.aborted) throw error;
    throw new RequestFailure(choice.id, timedOut ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

/** React Native has no global DOMException, so this mimics what an aborted fetch throws. */
function abortError(): Error {
  const error = new Error('Aborted');
  error.name = 'AbortError';
  return error;
}

/** A bad key or an empty prepaid balance fails the same way on every model. */
function failsOnEveryModel(failure: RequestFailure): boolean {
  return (
    (failure.status === 400 && failure.detail.includes('API key')) ||
    failure.status === 401 ||
    failure.status === 402 ||
    failure.status === 403
  );
}

/**
 * Asks the primary model and, once it fails or runs late, both backups at once.
 * The first answer wins and the requests still running are cancelled.
 */
async function callModels(
  apiKey: string,
  input: Record<string, unknown>[],
  signal?: AbortSignal
): Promise<Response> {
  if (signal?.aborted) throw abortError();

  const race = new AbortController();
  const forwardAbort = () => race.abort();
  signal?.addEventListener('abort', forwardAbort, { once: true });
  const timers: ReturnType<typeof setTimeout>[] = [];
  const startedAt = Date.now();

  try {
    return await new Promise<Response>((resolve, reject) => {
      // Ends the race even when only a retry is waiting and nothing is in flight.
      race.signal.addEventListener('abort', () => reject(abortError()), { once: true });
      const failures: RequestFailure[] = [];
      // Requests in flight plus retries waiting their turn; zero means all failed.
      let pending = 0;
      let backupsStarted = false;

      const startBackups = () => {
        if (backupsStarted) return;
        backupsStarted = true;
        BACKUPS.forEach((choice) => start(choice, true));
      };

      const canRetry = (choice: ModelChoice, error: RequestFailure, mayRetry: boolean) =>
        mayRetry &&
        choice !== PRIMARY &&
        error.status >= 500 &&
        Date.now() - startedAt + RETRY_AFTER_MS + choice.timeoutMs <= PRIMARY.timeoutMs;

      function start(choice: ModelChoice, mayRetry: boolean) {
        pending += 1;
        post(apiKey, choice, input, race.signal).then(resolve, (error: unknown) => {
          pending -= 1;
          if (!(error instanceof RequestFailure)) return reject(error);
          if (failsOnEveryModel(error)) {
            return reject(new RecognitionError(describeFailure(error), false, describeAttempts([error])));
          }
          failures.push(error);
          if (canRetry(choice, error, mayRetry)) {
            pending += 1;
            timers.push(
              setTimeout(() => {
                pending -= 1;
                start(choice, false);
              }, RETRY_AFTER_MS)
            );
            return;
          }
          if (choice === PRIMARY) startBackups();
          if (pending === 0 && backupsStarted) reject(failureError(failures));
        });
      }

      timers.push(setTimeout(startBackups, BACKUP_DELAY_MS));
      start(PRIMARY, false);
    });
  } finally {
    timers.forEach(clearTimeout);
    race.abort();
    signal?.removeEventListener('abort', forwardAbort);
  }
}

function isDailyQuota(failure: RequestFailure): boolean {
  return failure.status === 429 && /per day/i.test(failure.detail);
}

/** "Please retry in 7h28m24s" becomes "a las 17:44", or "mañana a las 9:05". */
function renewalTime(detail: string): string | null {
  const delay = /retry in ((?:\d+h)?(?:\d+m)?(?:[\d.]+s)?)/i.exec(detail)?.[1];
  if (!delay) return null;

  const part = (unit: string) => Number(new RegExp(`([\\d.]+)${unit}`).exec(delay)?.[1] ?? 0);
  const ms = ((part('h') * 60 + part('m')) * 60 + part('s')) * 1000;
  if (!(ms > 0)) return null;

  const now = new Date();
  const at = new Date(now.getTime() + ms);
  const hour = at.getHours();
  const time = `${hour === 1 ? 'a la' : 'a las'} ${hour}:${String(at.getMinutes()).padStart(2, '0')}`;
  return at.toDateString() === now.toDateString() ? time : `mañana ${time}`;
}

function failureError(failures: readonly RequestFailure[]): RecognitionError {
  const fail = (message: string, retryable = true) =>
    new RecognitionError(message, retryable, describeAttempts(failures));

  // A retired model says nothing about the moment; the others do.
  const telling = failures.filter((failure) => failure.status !== 404);
  if (telling.length === 0) return fail(describeFailure(failures[0]), false);

  if (telling.every((failure) => failure.kind === 'network')) {
    return fail('Sin conexión a internet. Revisa tus datos o el Wi-Fi e intenta de nuevo.', false);
  }

  const quota =
    telling.find((failure) => failure.model === PRIMARY.id && isDailyQuota(failure)) ??
    telling.find(isDailyQuota);
  const renewal = quota ? renewalTime(quota.detail) : null;

  if (telling.every((failure) => failure.status === 429)) {
    return fail(
      renewal
        ? `Se acabaron las consultas gratis de Gemini de hoy. Se renuevan ${renewal}.`
        : 'Se acabaron las consultas gratis de Gemini por ahora. Intenta más tarde.',
      false
    );
  }

  const busy = telling.every(
    (failure) => failure.kind === 'timeout' || failure.status >= 500 || failure.status === 429
  );
  if (!busy) return fail(describeFailure(telling[telling.length - 1]));

  const overloaded = telling.some((failure) => failure.status >= 500);
  if (quota?.model === PRIMARY.id) {
    const when = renewal ? ` (se renuevan ${renewal})` : '';
    const backups = overloaded ? 'están saturados' : 'no respondieron a tiempo';
    return fail(
      `El modelo principal ya usó sus consultas gratis de hoy${when} y los de respaldo ${backups}. Intenta en unos minutos.`
    );
  }
  return fail(
    overloaded
      ? 'Gemini está saturado en este momento. Intenta en unos minutos.'
      : 'Gemini no respondió a tiempo: puede estar saturado o tu conexión lenta. Intenta en unos minutos.'
  );
}

/** "3.8-flash: sin consultas de hoy (429) · 3.5-flash-lite: saturado (503), luego no contestó en 15 s" */
function describeAttempts(failures: readonly RequestFailure[]): string {
  const chain = [PRIMARY, ...BACKUPS].map((choice) => choice.id);
  const byModel = new Map<string, string[]>(chain.map((id) => [id, []]));
  for (const failure of failures) {
    byModel.set(failure.model, [...(byModel.get(failure.model) ?? []), describeOutcome(failure)]);
  }
  return [...byModel]
    .filter(([, outcomes]) => outcomes.length > 0)
    .map(([model, outcomes]) => `${model.replace(/^gemini-/, '')}: ${outcomes.join(', luego ')}`)
    .join(' · ');
}

function describeOutcome(failure: RequestFailure): string {
  const { kind, status, detail } = failure;
  if (kind === 'timeout') {
    const choice = [PRIMARY, ...BACKUPS].find((candidate) => candidate.id === failure.model);
    return choice ? `no contestó en ${choice.timeoutMs / 1000} s` : 'no contestó a tiempo';
  }
  if (kind === 'network') return 'sin conexión';
  if (isDailyQuota(failure)) return 'sin consultas de hoy (429)';
  if (status === 429) return /per minute/i.test(detail) ? 'límite por minuto (429)' : 'sin cuota (429)';
  if (status >= 500) return `saturado (${status})`;
  if (status === 404) return 'retirado (404)';
  if (status === 402) return 'sin saldo (402)';
  if (status === 400 || status === 401 || status === 403) return `llave rechazada (${status})`;
  return `respondió ${status}`;
}

function describeFailure(failure: RequestFailure): string {
  const { kind, status, detail } = failure;
  if (kind === 'timeout') return 'Gemini tardó demasiado en responder. Intenta de nuevo.';
  if (kind === 'network') return 'No se pudo conectar con Gemini. Revisa tu conexión.';
  if (status === 400 && detail.includes('API key')) return 'La API key de Gemini no es válida';
  if (status === 401 || status === 403) return 'La API key de Gemini fue rechazada';
  if (status === 402) return 'Se acabó el saldo de Gemini. Recarga créditos en aistudio.google.com/billing.';
  if (status === 404) return 'El modelo de Gemini ya no está disponible';
  if (status === 429) return 'Se agotó la cuota de Gemini por ahora, intenta más tarde';
  if (status >= 500) return 'Gemini está saturado en este momento, intenta de nuevo';
  return `Gemini respondió ${status}`;
}
