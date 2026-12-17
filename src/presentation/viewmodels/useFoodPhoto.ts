import * as ImagePicker from 'expo-image-picker';
import { useCallback, useMemo, useState } from 'react';

import { createGeminiRecognizer } from '@/data/food/geminiRecognizer';
import { prepareMealPhoto, type MealPhoto } from '@/data/food/photoStore';
import { findLocally, type FoodLibrary, type LocalFood } from '@/domain/food/library';
import { RecognitionError, type RecognizedFood } from '@/domain/food/recognition';

/** Failed estimates in a row before other ways to log the food are offered. */
const ATTEMPTS_BEFORE_MANUAL = 3;

type EstimatedFood = RecognizedFood | LocalFood;

export interface FoodPhotoViewModel {
  photo: MealPhoto | null;
  items: EstimatedFood[];
  summary: string | null;
  /** True when the items came from the history or the offline table instead of Gemini. */
  local: boolean;
  analyzing: boolean;
  error: string | null;
  /** What each model answered on the last failure. */
  errorDetail: string | null;
  /** True after `ATTEMPTS_BEFORE_MANUAL` failures, or one that retrying cannot fix. */
  offerManual: boolean;
  isConfigured: boolean;
  takePhoto: () => Promise<void>;
  pickPhoto: () => Promise<void>;
  /**
   * Resolves with what was recognized, or null when the estimate failed.
   * Without a photo it first tries the library, unless `gemini` asks to skip it.
   */
  analyze: (hint: string, options?: { gemini?: boolean }) => Promise<EstimatedFood[] | null>;
  reset: () => void;
}

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  // Full quality hands over the original file untouched; it is shrunk right after,
  // so compressing it here too would only add a second pass.
  quality: 1,
  allowsEditing: false,
};

export function useFoodPhoto(library?: FoodLibrary): FoodPhotoViewModel {
  const recognizer = useMemo(() => createGeminiRecognizer(), []);

  const [photo, setPhoto] = useState<MealPhoto | null>(null);
  const [items, setItems] = useState<EstimatedFood[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [local, setLocal] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [failures, setFailures] = useState(0);
  const [hopeless, setHopeless] = useState(false);

  const accept = useCallback(async (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled) return;

    const asset = result.assets[0];
    if (!asset) return;

    try {
      setPhoto(await prepareMealPhoto(asset.uri, asset.width, asset.height));
      setItems([]);
      setSummary(null);
      setLocal(false);
      setError(null);
      setErrorDetail(null);
    } catch {
      setError('No se pudo leer la imagen');
      setErrorDetail(null);
    }
  }, []);

  const takePhoto = useCallback(async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError('Sin permiso de cámara');
      setErrorDetail(null);
      return;
    }
    await accept(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  }, [accept]);

  const pickPhoto = useCallback(async () => {
    await accept(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
  }, [accept]);

  const analyze = useCallback(
    async (description: string, { gemini = false }: { gemini?: boolean } = {}) => {
      // A description alone is enough; the photo only adds context.
      if (!photo && description.trim().length === 0) return null;

      // A photo always goes to Gemini: the library only reads text.
      const found = !photo && !gemini && library ? findLocally(description, library) : null;
      if (found) {
        setItems(found);
        setSummary(null);
        setLocal(true);
        setError(null);
        setErrorDetail(null);
        return found;
      }

      setLocal(false);
      setSummary(null);
      setAnalyzing(true);
      setError(null);
      setErrorDetail(null);
      try {
        const result = await recognizer.recognize({
          image: photo ? { base64: photo.base64, mimeType: photo.mimeType } : undefined,
          description,
        });
        setItems(result.items);
        setSummary(result.summary);
        setFailures(0);
        setHopeless(false);
        return result.items;
      } catch (cause) {
        setItems([]);
        setSummary(null);
        setError(cause instanceof Error ? cause.message : 'No se pudo analizar la foto');
        setErrorDetail(cause instanceof RecognitionError ? cause.details : null);
        setFailures((count) => count + 1);
        setHopeless(cause instanceof RecognitionError && !cause.retryable);
        return null;
      } finally {
        setAnalyzing(false);
      }
    },
    [library, photo, recognizer]
  );

  const reset = useCallback(() => {
    setPhoto(null);
    setItems([]);
    setSummary(null);
    setLocal(false);
    setError(null);
    setErrorDetail(null);
  }, []);

  return {
    photo,
    items,
    summary,
    local,
    analyzing,
    error,
    errorDetail,
    offerManual: failures >= ATTEMPTS_BEFORE_MANUAL || hopeless,
    isConfigured: recognizer.isConfigured(),
    takePhoto,
    pickPhoto,
    analyze,
    reset,
  };
}
