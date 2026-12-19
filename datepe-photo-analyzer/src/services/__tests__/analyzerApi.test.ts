import Constants from 'expo-constants';
import { File as ExpoFile } from 'expo-file-system';

import type { PhotoAnalysis } from '../../types/analysis';
import {
  analyzePhoto,
  AnalyzerApiError,
  getApiBaseUrl,
} from '../analyzerApi';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { hostUri: '192.168.1.20:8081' } },
}));

jest.mock('expo-file-system', () => ({
  File: class MockFile {
    uri: string;
    name: string;
    type: string;

    constructor(uri: string) {
      this.uri = uri;
      this.name = 'photo.jpg';
      this.type = 'image/jpeg';
    }
  },
}));

const validAnalysis: PhotoAnalysis = {
  verdict: 'suitable',
  score: 8.2,
  summary: 'A clear, well-framed photo.',
  strengths: ['Face is clearly visible.'],
  weaknesses: ['Background is slightly busy.'],
  factors: {
    faceVisibility: 9,
    lighting: 8,
    clarity: 8.5,
    background: 6.5,
    expression: 8,
    framing: 9,
    authenticity: 8,
  },
  improvements: ['Try a simpler background.'],
  safetyFlags: [],
  fairnessNote: 'Presentation only; no identity or attractiveness scoring.',
};

const originalFetch = global.fetch;
const originalApiUrl = process.env.EXPO_PUBLIC_API_URL;

function mockResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () =>
      typeof body === 'string' ? body : JSON.stringify(body),
  } as Response;
}

describe('getApiBaseUrl', () => {
  const originalHostUri = Constants.expoConfig?.hostUri;

  afterEach(() => {
    (Constants as unknown as { expoConfig: { hostUri?: string } }).expoConfig = {
      hostUri: originalHostUri,
    };
    if (originalApiUrl === undefined) {
      delete process.env.EXPO_PUBLIC_API_URL;
    } else {
      process.env.EXPO_PUBLIC_API_URL = originalApiUrl;
    }
  });

  it('uses EXPO_PUBLIC_API_URL when configured', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test/';

    expect(getApiBaseUrl()).toBe('https://api.example.test');
  });

  it('falls back to the Expo dev server host on port 4000', () => {
    delete process.env.EXPO_PUBLIC_API_URL;

    expect(getApiBaseUrl()).toBe('http://192.168.1.20:4000');
  });

  it('uses the Expo tunnel origin so API calls proxy through Metro', () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    (Constants as unknown as { expoConfig: { hostUri?: string } }).expoConfig = {
      hostUri: 'abc-8081.exp.direct',
    };

    expect(getApiBaseUrl()).toBe('https://abc-8081.exp.direct');
  });
});

describe('analyzePhoto', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('uploads the image and returns a validated analysis', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(mockResponse(validAnalysis));

    const result = await analyzePhoto('file:///photo.jpg', 'photo.jpg');

    expect(result).toEqual(validAnalysis);
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(String(url)).toMatch(/\/api\/analyze$/);
    expect(init.method).toBe('POST');
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.signal).toBeDefined();
  });

  it('appends native images as expo-file-system Files', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(mockResponse(validAnalysis));
    const appendSpy = jest.spyOn(FormData.prototype, 'append');

    await analyzePhoto('file:///photo.jpg', 'photo.jpg');

    expect(appendSpy).toHaveBeenCalledTimes(1);
    const [fieldName, file] = appendSpy.mock.calls[0];
    expect(fieldName).toBe('image');
    expect(file).toBeInstanceOf(ExpoFile);
    expect((file as unknown as { uri: string }).uri).toBe('file:///photo.jpg');
  });

  it('surfaces the backend error message for a failed request', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      mockResponse(
        {
          error: {
            code: 'UNSUPPORTED_IMAGE_TYPE',
            message: 'Only JPEG, PNG, and WebP images are supported.',
          },
        },
        415
      )
    );

    await expect(
      analyzePhoto('file:///photo.gif', 'photo.gif')
    ).rejects.toMatchObject({
      name: 'AnalyzerApiError',
      code: 'SERVER_ERROR',
      status: 415,
      message: 'Only JPEG, PNG, and WebP images are supported.',
    });
  });

  it('retries when the Metro proxy reports the backend is unavailable', async () => {
    jest.useFakeTimers();
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(
        mockResponse(
          {
            error: {
              code: 'BACKEND_UNAVAILABLE',
              message:
                'The analysis server is unavailable. Check that the backend is running.',
            },
          },
          502
        )
      )
      .mockResolvedValueOnce(mockResponse(validAnalysis));

    const request = analyzePhoto('file:///photo.jpg', 'photo.jpg');
    await jest.advanceTimersByTimeAsync(2000);

    await expect(request).resolves.toEqual(validAnalysis);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('uses a fallback message when an error body is not structured', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      mockResponse('upstream failure', 500)
    );

    await expect(
      analyzePhoto('file:///photo.jpg', 'photo.jpg')
    ).rejects.toMatchObject({
      code: 'SERVER_ERROR',
      status: 500,
      message: 'The photo could not be analysed. Please try again.',
    });
  });

  it('rejects an invalid response payload without returning a fake score', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      mockResponse({ ...validAnalysis, score: 42 })
    );

    await expect(
      analyzePhoto('file:///photo.jpg', 'photo.jpg')
    ).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('reports a network error when the server cannot be reached', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(
      analyzePhoto('file:///photo.jpg', 'photo.jpg')
    ).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('aborts and reports a timeout after 45 seconds', async () => {
    jest.useFakeTimers();
    (global.fetch as jest.Mock).mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            const error = new Error('Aborted');
            error.name = 'AbortError';
            reject(error);
          });
        })
    );

    const expectation = expect(
      analyzePhoto('file:///photo.jpg', 'photo.jpg')
    ).rejects.toMatchObject({
      code: 'TIMEOUT',
    });

    await jest.advanceTimersByTimeAsync(45_000);
    await expectation;
  });

  it('exposes AnalyzerApiError metadata for callers', () => {
    const error = new AnalyzerApiError('Failed', 'NETWORK_ERROR', 503);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('AnalyzerApiError');
    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.status).toBe(503);
  });
});
