import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_MB,
} from '../constants/scoring';
import type { SelectedPhoto } from '../types/analysis';

export type ImageValidationResult =
  | { valid: true; photo: SelectedPhoto }
  | { valid: false; message: string };

const EXTENSION_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function fileNameFromUri(uri: string): string | null {
  const segment = uri.split('?')[0]?.split('/').pop()?.trim();
  if (!segment) return null;
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function inferMimeType(fileName: string): string | null {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (!extension) return null;
  return EXTENSION_TO_MIME[extension] ?? null;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Validates the picked photo before upload. Local Expo URIs are expected
 * here; they are never treated as public URLs.
 */
export function validateSelectedPhoto(
  photo: SelectedPhoto | null | undefined
): ImageValidationResult {
  if (!photo || !photo.uri) {
    return { valid: false, message: 'Please select a photo first.' };
  }

  const fileName =
    photo.fileName?.trim() || fileNameFromUri(photo.uri) || 'profile-photo.jpg';
  const declaredMime = photo.mimeType?.trim().toLowerCase() ?? '';
  const mimeType = declaredMime || inferMimeType(fileName) || '';

  if (
    !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType)
  ) {
    return {
      valid: false,
      message:
        'Unsupported image type. Please choose a JPEG, PNG, or WebP photo.',
    };
  }

  if (
    typeof photo.fileSize === 'number' &&
    Number.isFinite(photo.fileSize)
  ) {
    if (photo.fileSize <= 0) {
      return {
        valid: false,
        message: 'That file appears to be empty. Please choose another photo.',
      };
    }

    if (photo.fileSize > MAX_UPLOAD_BYTES) {
      return {
        valid: false,
        message: `That photo is ${formatFileSize(
          photo.fileSize
        )}. Please choose a photo under ${MAX_UPLOAD_MB} MB.`,
      };
    }
  }

  return {
    valid: true,
    photo: {
      ...photo,
      fileName,
      mimeType,
    },
  };
}
