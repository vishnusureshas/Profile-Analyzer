import { AppError } from "./AppError";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export function isAllowedImageMimeType(
  mimeType: string
): mimeType is AllowedImageMimeType {
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType);
}

function matchesMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;

  switch (mimeType) {
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case "image/webp":
      return (
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP"
      );
    default:
      return false;
  }
}

/**
 * Verifies the uploaded buffer is a non-empty, supported image. The declared
 * MIME type alone is not trusted; the file signature must also match.
 */
export function validateImageBuffer(
  buffer: Buffer | undefined,
  declaredMimeType: string
): asserts buffer is Buffer {
  if (!buffer || buffer.length === 0) {
    throw new AppError(400, "The uploaded file is empty.", "EMPTY_UPLOAD");
  }

  if (!isAllowedImageMimeType(declaredMimeType)) {
    throw new AppError(
      415,
      "Unsupported image type. Please upload a JPEG, PNG, or WebP image.",
      "UNSUPPORTED_IMAGE_TYPE"
    );
  }

  if (!matchesMagicBytes(buffer, declaredMimeType)) {
    throw new AppError(
      415,
      "The file does not look like a valid image. Please upload a JPEG, PNG, or WebP image.",
      "INVALID_IMAGE_CONTENT"
    );
  }
}

export function toDataUrl(buffer: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${buffer.toString("base64")}`;
}
