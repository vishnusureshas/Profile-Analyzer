import type { SelectedPhoto } from '../../types/analysis';
import {
  formatFileSize,
  validateSelectedPhoto,
} from '../validateImage';

const basePhoto: SelectedPhoto = {
  uri: 'file:///cache/photo.jpg',
  fileName: 'photo.jpg',
  mimeType: 'image/jpeg',
  fileSize: 1024 * 1024,
};

describe('validateSelectedPhoto', () => {
  it('accepts a supported photo under the size limit', () => {
    const result = validateSelectedPhoto(basePhoto);

    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.photo.uri).toBe(basePhoto.uri);
      expect(result.photo.mimeType).toBe('image/jpeg');
    }
  });

  it('rejects a missing photo', () => {
    expect(validateSelectedPhoto(null)).toEqual({
      valid: false,
      message: 'Please select a photo first.',
    });
  });

  it('rejects unsupported mime types', () => {
    const result = validateSelectedPhoto({
      ...basePhoto,
      fileName: 'photo.gif',
      mimeType: 'image/gif',
    });

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.message).toMatch(/Unsupported image type/i);
    }
  });

  it('rejects photos larger than 8 MB', () => {
    const result = validateSelectedPhoto({
      ...basePhoto,
      fileSize: 9 * 1024 * 1024,
    });

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.message).toMatch(/under 8 MB/i);
    }
  });

  it('rejects empty files', () => {
    const result = validateSelectedPhoto({ ...basePhoto, fileSize: 0 });

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.message).toMatch(/empty/i);
    }
  });

  it('infers a supported mime type from the file name when metadata is missing', () => {
    const result = validateSelectedPhoto({
      ...basePhoto,
      fileName: 'portrait.PNG',
      mimeType: '',
      fileSize: undefined,
    });

    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.photo.mimeType).toBe('image/png');
      expect(result.photo.fileName).toBe('portrait.PNG');
    }
  });

  it('falls back to the URI file name when picker metadata is missing', () => {
    const result = validateSelectedPhoto({
      uri: 'file:///cache/portrait.webp?token=abc',
      fileName: '',
      mimeType: '',
      fileSize: 2048,
    });

    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.photo.fileName).toBe('portrait.webp');
      expect(result.photo.mimeType).toBe('image/webp');
    }
  });

  it('rejects photos with no usable metadata or extension', () => {
    const result = validateSelectedPhoto({
      ...basePhoto,
      fileName: 'profile-photo',
      mimeType: '',
    });

    expect(result.valid).toBe(false);
  });
});

describe('formatFileSize', () => {
  it('formats bytes, KB, and MB', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.0 MB');
  });
});
