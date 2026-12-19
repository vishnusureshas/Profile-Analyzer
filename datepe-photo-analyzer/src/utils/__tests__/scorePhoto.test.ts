import type { PhotoAnalysis } from '../../types/analysis';
import {
  formatScore,
  getScoreTone,
  validateAnalysisResponse,
} from '../scorePhoto';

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

describe('validateAnalysisResponse', () => {
  it('accepts a valid backend response', () => {
    expect(validateAnalysisResponse(validAnalysis)).toEqual(validAnalysis);
  });

  it('accepts empty strengths and weaknesses lists', () => {
    const result = validateAnalysisResponse({
      ...validAnalysis,
      strengths: [],
      weaknesses: [],
    });

    expect(result.strengths).toEqual([]);
    expect(result.weaknesses).toEqual([]);
  });

  it.each([-1, 10.1, Number.NaN, '8'])(
    'rejects an invalid score value (%p)',
    (score) => {
      expect(() =>
        validateAnalysisResponse({ ...validAnalysis, score })
      ).toThrow();
    }
  );

  it('rejects an unknown verdict', () => {
    expect(() =>
      validateAnalysisResponse({ ...validAnalysis, verdict: 'great' })
    ).toThrow(/verdict/i);
  });

  it('rejects missing or out-of-range factor scores', () => {
    expect(() =>
      validateAnalysisResponse({
        ...validAnalysis,
        factors: { ...validAnalysis.factors, lighting: 11 },
      })
    ).toThrow(/factor scores/i);

    const { lighting: _lighting, ...missingLighting } =
      validAnalysis.factors;
    expect(() =>
      validateAnalysisResponse({ ...validAnalysis, factors: missingLighting })
    ).toThrow(/factor scores/i);
  });

  it('rejects non-array strengths or blank entries', () => {
    expect(() =>
      validateAnalysisResponse({ ...validAnalysis, strengths: 'none' })
    ).toThrow(/analysis details/i);

    expect(() =>
      validateAnalysisResponse({ ...validAnalysis, weaknesses: ['  '] })
    ).toThrow(/analysis details/i);
  });

  it('rejects non-object payloads and missing fairness notes', () => {
    expect(() => validateAnalysisResponse(null)).toThrow();
    expect(() =>
      validateAnalysisResponse({ ...validAnalysis, fairnessNote: '' })
    ).toThrow(/fairness/i);
  });
});

describe('score helpers', () => {
  it('maps scores to visual tones', () => {
    expect(getScoreTone(9)).toBe('success');
    expect(getScoreTone(7.5)).toBe('success');
    expect(getScoreTone(7.4)).toBe('warning');
    expect(getScoreTone(5)).toBe('warning');
    expect(getScoreTone(4.9)).toBe('danger');
  });

  it('formats scores to one decimal place', () => {
    expect(formatScore(8)).toBe('8.0');
    expect(formatScore(7.46)).toBe('7.5');
  });
});
