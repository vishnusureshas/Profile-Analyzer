import { File, Paths } from 'expo-file-system';

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

let previousPreviewUri: string | null = null;

function makePreviewFileName(extension: string): string {
  const stamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 8);
  return `datepe-analysis-preview-${stamp}-${random}.${extension}`;
}

// Copies the picked photo to a fresh cache file for each analysis so image
// caches never reuse the previous result preview.
export async function createStablePhotoPreview(
  uri: string,
  mimeType: string
): Promise<string> {
  try {
    const extension = EXTENSION_BY_MIME[mimeType] ?? 'jpg';
    const source = new File(uri);

    if (!source.exists) return uri;

    const destination = new File(
      Paths.cache,
      makePreviewFileName(extension)
    );

    await source.copy(destination, { overwrite: true });

    if (previousPreviewUri && previousPreviewUri !== destination.uri) {
      try {
        const previous = new File(previousPreviewUri);
        if (previous.exists) previous.delete();
      } catch {
        // ignore cleanup errors
      }
    }

    previousPreviewUri = destination.uri;
    return destination.uri;
  } catch {
    return uri;
  }
}
