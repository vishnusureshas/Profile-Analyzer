import Constants from 'expo-constants';
import { File as ExpoFile } from 'expo-file-system';

import type { PhotoAnalysis } from '../types/analysis';
import { validateAnalysisResponse } from '../utils/scorePhoto';

const REQUEST_TIMEOUT_MS = 45000;
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 700;

export class AnalyzerApiError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly backendCode?: string;

  constructor(
    message: string,
    code: string,
    status?: number,
    backendCode?: string
  ) {
    super(message);
    this.name = 'AnalyzerApiError';
    this.code = code;
    this.status = status;
    this.backendCode = backendCode;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }

  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(':')[0];
  if (host) {
    const isExpoTunnel =
      host.endsWith('.exp.direct') ||
      host.endsWith('.exp.host') ||
      host.endsWith('.on.expo.app');
    return isExpoTunnel ? `https://${host}` : `http://${host}:4000`;
  }

  return 'http://localhost:4000';
}

function readErrorInfo(payload: unknown): {
  message: string | null;
  code: string | null;
} {
  if (typeof payload !== 'object' || payload === null) {
    return { message: null, code: null };
  }
  const error = (payload as { error?: unknown }).error;
  if (typeof error !== 'object' || error === null) {
    return { message: null, code: null };
  }
  const message = (error as { message?: unknown }).message;
  const code = (error as { code?: unknown }).code;
  return {
    message:
      typeof message === 'string' && message.trim() !== ''
        ? message.trim()
        : null,
    code: typeof code === 'string' && code.trim() !== '' ? code.trim() : null,
  };
}

async function requestAnalysis(
  uri: string,
  fileName: string,
  webFile?: File
): Promise<PhotoAnalysis> {
  const formData = new FormData();

  if (webFile) {
    formData.append('image', webFile, fileName);
  } else {
    formData.append('image', new ExpoFile(uri));
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${getApiBaseUrl()}/api/analyze`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: formData,
      signal: controller.signal,
    });

    const responseText = await response.text();
    let payload: unknown = null;

    try {
      payload = responseText ? JSON.parse(responseText) : null;
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const info = readErrorInfo(payload);
      throw new AnalyzerApiError(
        info.message ?? 'The photo could not be analysed. Please try again.',
        'SERVER_ERROR',
        response.status,
        info.code ?? undefined
      );
    }

    try {
      return validateAnalysisResponse(payload);
    } catch {
      throw new AnalyzerApiError(
        'The server returned an unexpected response. Please try again.',
        'INVALID_RESPONSE'
      );
    }
  } catch (error) {
    if (error instanceof AnalyzerApiError) throw error;

    if (error instanceof Error && error.name === 'AbortError') {
      throw new AnalyzerApiError(
        'The analysis took too long. Check your connection and try again.',
        'TIMEOUT'
      );
    }

    throw new AnalyzerApiError(
      `Could not reach the analysis server at ${getApiBaseUrl()}. Make sure the backend is running and your connection is stable.`,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function analyzePhoto(
  uri: string,
  fileName: string,
  webFile?: File
): Promise<PhotoAnalysis> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      return await requestAnalysis(uri, fileName, webFile);
    } catch (error) {
      lastError = error;

      const isBackendUnavailable =
        error instanceof AnalyzerApiError &&
        error.backendCode === 'BACKEND_UNAVAILABLE';

      if (!isBackendUnavailable || attempt === MAX_ATTEMPTS) {
        throw error;
      }

      await delay(RETRY_DELAY_MS * attempt);
    }
  }

  throw lastError;
}
