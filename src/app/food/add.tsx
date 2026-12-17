import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CustomFood } from '@/domain/entities/customFood';
import { wholeKcal } from '@/domain/entities/energy';
import {
  MEAL_LABELS,
  MEAL_ORDER,
  timestampForDay,
  type MealType,
  type PastFood,
} from '@/domain/entities/foodLog';
import {
  fromCustomFood,
  fromLibrary,
  fromPast,
  searchCustomFoods,
  searchLibrary,
  type LibraryFood,
  type LocalSource,
} from '@/domain/food/library';
import { UNIT_LABELS } from '@/domain/food/ports';
import {
  totalCalories,
  withQuantity,
  type Portion,
  type RecognizedFood,
} from '@/domain/food/recognition';
import {
  FREQUENT_MIN_DAYS,
  FREQUENT_WINDOW_DAYS,
  searchFoods,
} from '@/domain/usecases/frequentFoods';
import { Button } from '@/presentation/components/Button';
import { Card } from '@/presentation/components/Card';
import { PortionField } from '@/presentation/components/PortionField';
import { SegmentedControl } from '@/presentation/components/SegmentedControl';
import { TextField } from '@/presentation/components/TextField';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { fromIsoDate } from '@/presentation/utils/date';
import { formatKcal, formatPortion, parseDecimal } from '@/presentation/utils/format';
import { useFoodHistory } from '@/presentation/viewmodels/useFoodHistory';
import { useFoodLogs } from '@/presentation/viewmodels/useFoodLogs';
import { useFoodPhoto } from '@/presentation/viewmodels/useFoodPhoto';

/**
 * An item about to be saved: those with a `source` were found without Gemini
 * and the rest were estimated by it. `picked` ones were added by the user, from
 * a list or typed in (`manual`), so a new estimate does not replace them.
 */
type DraftItem = RecognizedFood & {
  source?: LocalSource;
  picked?: boolean;
  manual?: boolean;
  /** The row it came from, which then shows it is already in the list. */
  pickKey?: string;
  brand?: string | null;
  /**
   * The portion its numbers belong to, which every new amount scales from. Unset,
   * it is taken from the item on the next change, as after typing calories or a
   * macro by hand. Null when the item had no amount: its calories cover a portion
   * nobody measured, so typing one must not multiply them digit by digit.
   */
  base?: Portion | null;
};

const SOURCE_LABELS: Record<LocalSource, string> = {
  mine: 'Mis alimentos',
  plate: 'Igual que la última vez',
  history: 'De tu historial',
  table: 'Tabla USDA',
};

/** Past this many saved foods, their section gets its own search. */
const MINE_SEARCH_FROM = 6;

export default function AddFoodScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ day?: string; meal?: string; description?: string }>();
  const day = useMemo(() => fromIsoDate(params.day ?? ''), [params.day]);

  const [meal, setMeal] = useState<MealType>(() =>
    MEAL_ORDER.includes(params.meal as MealType) ? (params.meal as MealType) : 'BREAKFAST'
  );
  const [hint, setHint] = useState(params.description ?? '');
  const [saving, setSaving] = useState(false);

  const history = useFoodHistory();
  const { frequent, known, mine, table } = history;
  const {
    photo,
    items,
    summary,
    local,
    analyzing,
    error,
    errorDetail,
    offerManual,
    isConfigured,
    takePhoto,
    pickPhoto,
    analyze,
  } = useFoodPhoto(history);
  const { addFood } = useFoodLogs(day);
  const [query, setQuery] = useState('');
  const mineMatches = useMemo(() => searchCustomFoods(mine, query), [mine, query]);
  const matches = useMemo(() => searchFoods(known, query), [known, query]);
  const tableMatches = useMemo(() => searchLibrary(table, query), [table, query]);
  const [mineQuery, setMineQuery] = useState('');
  const mineShown = useMemo(
    () => (mineQuery.trim() ? searchCustomFoods(mine, mineQuery) : mine),
    [mine, mineQuery]
  );

  // The model's numbers are a starting point, so they land in editable fields.
  const [edited, setEdited] = useState<DraftItem[] | null>(null);
  const shown: DraftItem[] = edited ?? items;
  const estimate = shown.filter((item) => !item.picked);
  const inList = new Set(shown.map((item) => item.pickKey));
  // Card keys: renaming an item must not remount its fields, but a new estimate
  // or a removal shifts positions, so those start a fresh generation.
  const [generation, setGeneration] = useState(0);

  const runAnalysis = async (options?: { gemini?: boolean }) => {
    // The new estimate goes first and what the user picked stays after it, even
    // if picked while waiting. When Gemini is asked to double-check what was
    // found without it, a failure keeps that result.
    setEdited(shown.filter((item) => item.picked));
    setGeneration((current) => current + 1);
    const found = await analyze(hint, options);
    const fresh = found ?? (options?.gemini ? estimate : []);
    setEdited((current) => [...fresh, ...(current ?? [])]);
    setGeneration((current) => current + 1);
  };

  const addManual = () => {
    setEdited([
      ...shown,
      {
        name: hint.trim(),
        quantity: null,
        unit: 'g',
        gramsPerPiece: null,
        calories: 0,
        proteinG: null,
        carbsG: null,
        fatG: null,
        picked: true,
        manual: true,
      },
    ]);
  };

  const addFromTable = (food: LibraryFood) => {
    setEdited([...shown, { ...fromLibrary(food), picked: true, pickKey: `table:${food.id}` }]);
  };

  const addPast = (food: PastFood) => {
    setEdited([
      ...shown,
      { ...fromPast(food), brand: food.brand, picked: true, pickKey: `past:${food.key}` },
    ]);
  };

  const addMine = (food: CustomFood) => {
    setEdited([
      ...shown,
      { ...fromCustomFood(food), brand: food.brand, picked: true, pickKey: `mine:${food.foodId}` },
    ]);
  };

  const patch = (index: number, changes: Partial<DraftItem>) => {
    setEdited(shown.map((item, position) => (position === index ? { ...item, ...changes } : item)));
  };

  const changeQuantity = (index: number, item: DraftItem, quantity: number | null) => {
    const base = baseOf(item);
    patch(index, { ...(base ? withQuantity(item, quantity, base) : { ...item, quantity }), base });
  };

  const removeItem = (index: number) => {
    setEdited(shown.filter((_, position) => position !== index));
    setGeneration((current) => current + 1);
  };

  const unnamed = shown.some((item) => item.name.trim().length === 0);

  const save = async () => {
    if (shown.length === 0 || unnamed) return;

    setSaving(true);
    try {
      const timestamp = timestampForDay(day, meal, Date.now());
      for (const item of shown) {
        await addFood({
          timestamp,
          mealType: meal,
          foodName: item.name.trim(),
          brand: item.brand ?? null,
          quantity: item.quantity,
          quantityUnit: item.unit,
          gramsPerPiece: item.gramsPerPiece,
          calories: item.calories,
          proteinG: item.proteinG,
          carbsG: item.carbsG,
          fatG: item.fatG,
          sourceType: item.manual || item.source ? 'MANUAL' : 'AI_VISION',
          externalId: null,
          // Every item from the same plate keeps the photo and the description.
          photoUri: photo?.uri ?? null,
          description: hint.trim() || summary,
        });
      }
      router.dismissTo('/food');
    } finally {
      setSaving(false);
    }
  };

  if (!isConfigured) {
    return (
      <View style={styles.notice}>
        <Ionicons name="key-outline" size={26} color={colors.accent} />
        <Text style={styles.noticeTitle}>Falta la API key de Gemini</Text>
        <Text style={styles.noticeText}>
          Crea una gratis en aistudio.google.com con tu cuenta de Google y agrégala como
          GEMINI_API_KEY en el archivo .env. Los pasos están en docs/gemini-setup.md.
        </Text>
        <Button label="Volver" variant="secondary" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <SegmentedControl
        options={MEAL_ORDER.map((value) => ({ value, label: MEAL_LABELS[value] }))}
        value={meal}
        onChange={setMeal}
      />

      <TextField
        label="¿Qué comiste y cómo lo preparaste?"
        value={hint}
        onChangeText={setHint}
        placeholder="2 huevos estrellados con 1 cucharada de aceite, 2 tortillas…"
        multiline
        hint="Puedes describirlo sin foto. Lo que más mejora la estimación es decir cuánto: piezas, cucharadas o gramos."
      />

      {photo ? (
        <Image source={{ uri: photo.uri }} style={styles.preview} contentFit="cover" />
      ) : null}

      <View style={styles.pickRow}>
        <Button
          label={photo ? 'Otra foto' : 'Cámara'}
          variant="secondary"
          icon="camera-outline"
          onPress={() => void takePhoto()}
          style={styles.grow}
        />
        <Button
          label="Galería"
          variant="secondary"
          icon="images-outline"
          onPress={() => void pickPhoto()}
          style={styles.grow}
        />
      </View>

      <Button
        label={analyzing ? 'Estimando…' : items.length > 0 ? 'Estimar otra vez' : 'Estimar'}
        icon="sparkles-outline"
        onPress={() => void runAnalysis()}
        loading={analyzing}
        disabled={!photo && hint.trim().length === 0}
      />

      {error && <Text style={styles.error}>{error}</Text>}
      {error && errorDetail && (
        <Text style={styles.errorDetail}>{`Lo que respondió cada modelo: ${errorDetail}`}</Text>
      )}

      {offerManual && !analyzing && (
        <View style={styles.favorites}>
          <View>
            <Text style={styles.sectionTitle}>Agrégalo sin Gemini</Text>
            <Text style={styles.sectionHint}>
              Busca en Mis alimentos, en lo que ya registraste o en la tabla de alimentos, o
              escribe tú las calorías.
            </Text>
          </View>
          <TextField
            label="Buscar en Mis alimentos, tu historial y la tabla"
            value={query}
            onChangeText={setQuery}
            placeholder="Tortilla, plátano, café con leche…"
          />
          {mineMatches.map((food) => (
            <MineRow
              key={food.foodId}
              food={food}
              added={inList.has(`mine:${food.foodId}`)}
              onPress={() => addMine(food)}
            />
          ))}
          {matches.map((food) => (
            <FoodRow
              key={food.key}
              food={food}
              added={inList.has(`past:${food.key}`)}
              onPress={() => addPast(food)}
            />
          ))}
          {tableMatches.map((food) => (
            <TableRow
              key={food.id}
              food={food}
              added={inList.has(`table:${food.id}`)}
              onPress={() => addFromTable(food)}
            />
          ))}
          {query.trim().length > 0 &&
            mineMatches.length === 0 &&
            matches.length === 0 &&
            tableMatches.length === 0 && (
              <Text style={styles.sectionHint}>
                Nada con ese nombre en Mis alimentos, tu historial ni la tabla.
              </Text>
            )}
          <Button
            label="Escribir a mano"
            variant="secondary"
            icon="create-outline"
            onPress={addManual}
          />
        </View>
      )}

      {summary && estimate.length > 0 && (
        <Card
          title="Lo que reconoció"
          subtitle={`${formatKcal(totalCalories(estimate))} kcal en total`}>
          <Text style={styles.summary}>{summary}</Text>
        </Card>
      )}

      {/* Stays without its items: removing them is when Gemini is most wanted. */}
      {local && (
        <Card
          title="Sin usar Gemini"
          subtitle={
            estimate.length > 0 ? `${formatKcal(totalCalories(estimate))} kcal en total` : undefined
          }>
          <Text style={styles.summary}>{localNote(estimate)}</Text>
          <Button
            label="Estimar con Gemini"
            variant="secondary"
            icon="sparkles-outline"
            onPress={() => void runAnalysis({ gemini: true })}
            style={styles.localButton}
          />
        </Card>
      )}

      {shown.map((item, index) => (
        <Card
          key={`${generation}-${index}`}
          title={item.name.trim() || 'Sin nombre'}
          subtitle={
            item.manual ? 'Escrito a mano' : item.source ? SOURCE_LABELS[item.source] : undefined
          }
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Quitar ${item.name}`}
              onPress={() => removeItem(index)}
              style={styles.remove}>
              <Ionicons name="close" size={16} color={colors.danger} />
            </Pressable>
          }>
          <TextField
            label="Nombre"
            value={item.name}
            onChangeText={(text) => patch(index, { name: text })}
          />
          <View style={styles.portion}>
            <PortionField
              amount={item.quantity}
              unit={item.unit}
              gramsPerPiece={item.gramsPerPiece}
              onChange={(quantity) => changeQuantity(index, item, quantity)}
            />
          </View>
          <View style={styles.row}>
            <TextField
              style={styles.grow}
              label="Calorías"
              value={item.manual && item.calories === 0 ? '' : String(wholeKcal(item.calories))}
              onChangeText={(text) =>
                patch(index, { calories: parseDecimal(text) ?? 0, base: undefined })
              }
              keyboardType="decimal-pad"
              unit="kcal"
              hint={caloriesHint(item)}
            />
          </View>
          <View style={styles.row}>
            <MacroField
              label="Proteína"
              value={item.proteinG}
              onChange={(value) => patch(index, { proteinG: value, base: undefined })}
            />
            <MacroField
              label="Carbos"
              value={item.carbsG}
              onChange={(value) => patch(index, { carbsG: value, base: undefined })}
            />
            <MacroField
              label="Grasa"
              value={item.fatG}
              onChange={(value) => patch(index, { fatG: value, base: undefined })}
            />
          </View>
        </Card>
      ))}

      {shown.length > 0 && (
        <Button
          label={`Guardar ${shown.length} ${shown.length === 1 ? 'alimento' : 'alimentos'} · ${formatKcal(totalCalories(shown))} kcal`}
          onPress={save}
          loading={saving}
          disabled={unnamed}
        />
      )}

      {(mine.length > 0 || shown.length === 0) && (
        <View style={styles.favorites}>
          <View style={styles.sectionHeader}>
            <View style={styles.grow}>
              <Text style={styles.sectionTitle}>Mis alimentos</Text>
              <Text style={styles.sectionHint}>
                {mine.length > 0
                  ? 'Con los datos de su etiqueta. Tócalo para agregarlo a la lista y ajustar la cantidad.'
                  : 'Guarda los datos de la etiqueta de lo que comes seguido para agregarlo con un toque.'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nuevo alimento en Mis alimentos"
              onPress={() => router.push('/my-foods/new')}
              hitSlop={8}>
              <Text style={styles.sectionLink}>Nuevo</Text>
            </Pressable>
          </View>
          {mine.length > MINE_SEARCH_FROM && (
            <TextField
              label="Buscar en Mis alimentos"
              value={mineQuery}
              onChangeText={setMineQuery}
              placeholder="Nombre o marca"
            />
          )}
          {mineShown.map((food) => (
            <MineRow
              key={food.foodId}
              food={food}
              added={inList.has(`mine:${food.foodId}`)}
              onPress={() => addMine(food)}
            />
          ))}
          {mineQuery.trim().length > 0 && mineShown.length === 0 && (
            <Text style={styles.sectionHint}>Nada con ese nombre en Mis alimentos.</Text>
          )}
        </View>
      )}

      {(frequent.length > 0 || shown.length === 0) && (
        <View style={styles.favorites}>
          <View>
            <Text style={styles.sectionTitle}>Frecuentes</Text>
            <Text style={styles.sectionHint}>
              {frequent.length > 0
                ? `Lo que registraste en ${FREQUENT_MIN_DAYS} días distintos o más de los últimos ${FREQUENT_WINDOW_DAYS}. Tócalo para agregarlo a la lista y ajustar la cantidad.`
                : `Aquí aparecerá lo que registres en ${FREQUENT_MIN_DAYS} días distintos o más de los últimos ${FREQUENT_WINDOW_DAYS}.`}
            </Text>
          </View>
          {frequent.map((food) => (
            <FoodRow
              key={food.key}
              food={food}
              added={inList.has(`past:${food.key}`)}
              onPress={() => addPast(food)}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function baseOf(item: DraftItem): Portion | null {
  if (item.base !== undefined) return item.base;
  const { quantity, calories, proteinG, carbsG, fatG } = item;
  return quantity != null && quantity > 0 ? { quantity, calories, proteinG, carbsG, fatG } : null;
}

/** Shows what 100 g carry, so it is clear the calories follow the amount. */
function caloriesHint(item: DraftItem): string {
  const base = baseOf(item);
  if (base && base.quantity && base.calories > 0) {
    const per100 = formatKcal((base.calories / base.quantity) * 100);
    return `${per100} kcal por 100 ${UNIT_LABELS[item.unit]}; cambian solas con la cantidad`;
  }
  if (base) return 'Se ajustan solas al cambiar la cantidad';
  return item.manual
    ? 'De toda la porción'
    : 'No se guardó la porción, así que no cambian con la cantidad';
}

function localNote(estimate: readonly DraftItem[]): string {
  if (estimate.length === 0) {
    return 'Quitaste lo que encontró; Gemini puede estimar lo que escribiste.';
  }
  if (estimate.some((item) => item.source === 'plate')) {
    return 'Ya habías escrito exactamente esto; son los alimentos que guardaste esa vez.';
  }
  return 'Todo lo que escribiste está en Mis alimentos, tu historial o la tabla del USDA. Revisa las cantidades antes de guardar.';
}

interface RowProps {
  added: boolean;
  onPress: () => void;
}

/** Adds a card with the portion of the last time, to adjust before saving. */
function FoodRow({ food, ...row }: RowProps & { food: PastFood }) {
  const days = `${food.days} ${food.days === 1 ? 'día' : 'días'}`;
  return (
    <PickRow
      {...row}
      title={food.foodName}
      detail={
        food.quantity != null
          ? `${Math.round(food.quantity)} ${UNIT_LABELS[food.quantityUnit]} · ${days}`
          : days
      }
      calories={food.calories}
    />
  );
}

/** Adds a card with the portion from the label, to adjust before saving. */
function MineRow({ food, ...row }: RowProps & { food: CustomFood }) {
  const portion = formatPortion(food.quantity, food.unit, food.gramsPerPiece);
  return (
    <PickRow
      {...row}
      title={food.name}
      detail={food.brand ? `${portion} · ${food.brand}` : portion}
      calories={food.calories}
    />
  );
}

/** Adds a card with one piece, or 100 g, to adjust before saving. */
function TableRow({ food, ...row }: RowProps & { food: LibraryFood }) {
  const portion = fromLibrary(food);
  const amount = `${Math.round(portion.quantity ?? 0)} ${UNIT_LABELS[food.unit]}`;
  return (
    <PickRow
      {...row}
      title={food.name}
      detail={`${portion.gramsPerPiece ? `1 pieza, ${amount}` : amount} · Tabla USDA`}
      calories={portion.calories}
    />
  );
}

/** Once its card is in the list it stays checked, so a second tap does not add it twice. */
function PickRow({
  title,
  detail,
  calories,
  added,
  onPress,
}: RowProps & {
  title: string;
  detail: string;
  calories: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={added ? `${title}, ya está en la lista` : `Agregar ${title}`}
      accessibilityState={{ disabled: added }}
      disabled={added}
      onPress={onPress}
      style={({ pressed }) => [styles.favorite, pressed && styles.favoritePressed]}>
      <View style={styles.favoriteText}>
        <Text style={styles.favoriteTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.favoriteSubtitle}>{added ? `${detail} · En la lista` : detail}</Text>
      </View>
      <Text style={styles.favoriteCalories}>{`${formatKcal(calories)} kcal`}</Text>
      <Ionicons
        name={added ? 'checkmark-circle' : 'add-circle-outline'}
        size={20}
        color={colors.accent}
      />
    </Pressable>
  );
}

function MacroField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <TextField
      style={styles.grow}
      label={label}
      value={value != null ? String(Math.round(value)) : ''}
      onChangeText={(text) => onChange(parseDecimal(text))}
      keyboardType="decimal-pad"
      unit="g"
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  preview: {
    width: '100%',
    height: 220,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
  },
  placeholder: {
    width: '100%',
    height: 220,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  placeholderText: {
    ...typography.body,
    color: colors.textMuted,
  },
  pickRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  grow: {
    flex: 1,
  },
  portion: {
    marginTop: spacing.md,
  },
  summary: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  localButton: {
    marginTop: spacing.md,
  },
  error: {
    ...typography.body,
    color: colors.danger,
  },
  errorDetail: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: -spacing.sm,
  },
  remove: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favorites: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
  },
  sectionHint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  sectionLink: {
    ...typography.label,
    color: colors.accent,
    fontWeight: '600',
  },
  favorite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
  },
  favoritePressed: {
    opacity: 0.7,
  },
  favoriteText: {
    flex: 1,
    gap: 1,
  },
  favoriteTitle: {
    ...typography.body,
    color: colors.textPrimary,
  },
  favoriteSubtitle: {
    ...typography.caption,
    color: colors.textMuted,
  },
  favoriteCalories: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  notice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  noticeTitle: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  noticeText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
