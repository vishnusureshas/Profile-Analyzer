let lastAnalyzedPhotoUri: string | null = null;

export function setLastAnalyzedPhotoUri(uri: string | null): void {
  lastAnalyzedPhotoUri = uri;
}

export function getLastAnalyzedPhotoUri(): string | null {
  return lastAnalyzedPhotoUri;
}
