import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Meal photos live outside the cache so they survive the system reclaiming space. */
const FOLDER = 'meal-photos';

/**
 * Gemini scales larger photos down to about this much detail anyway, so a bigger
 * file only makes the upload slower.
 */
const MAX_PHOTO_SIDE = 1024;

export interface MealPhoto {
  uri: string;
  base64: string;
  mimeType: string;
}

function folder(): Directory {
  const directory = new Directory(Paths.document, FOLDER);
  if (!directory.exists) directory.create({ intermediates: true });
  return directory;
}

/**
 * Moves a freshly picked photo into the app's own storage.
 *
 * The picker hands back a URI in a temporary location that the system is free to
 * clear, so anything worth keeping has to be copied out of it.
 */
function persistMealPhoto(sourceUri: string): string | null {
  try {
    const source = new File(sourceUri);
    if (!source.exists) return null;

    const extension = source.extension || '.jpg';
    const destination = new File(folder(), `${randomUUID()}${extension}`);
    source.copySync(destination);
    return destination.uri;
  } catch {
    // A missing photo must never block saving the meal itself.
    return null;
  }
}

/** Shrinks a freshly picked photo and keeps the smaller copy in the app's storage. */
export async function prepareMealPhoto(
  sourceUri: string,
  width: number,
  height: number
): Promise<MealPhoto> {
  const context = ImageManipulator.manipulate(sourceUri);
  try {
    if (Math.max(width, height) > MAX_PHOTO_SIDE) {
      context.resize(
        width >= height
          ? { width: MAX_PHOTO_SIDE, height: null }
          : { width: null, height: MAX_PHOTO_SIDE }
      );
    }
    const image = await context.renderAsync();
    try {
      const saved = await image.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
      if (!saved.base64) throw new Error('The resized photo came back without its data');
      return {
        uri: persistMealPhoto(saved.uri) ?? saved.uri,
        base64: saved.base64,
        mimeType: 'image/jpeg',
      };
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}

export function deleteMealPhoto(uri: string | null): void {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Nothing actionable: an orphaned file is harmless.
  }
}
