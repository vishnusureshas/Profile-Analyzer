import { FACTOR_ORDER } from '../constants/scoring';
import type {
  FactorKey,
  FactorScores,
  PhotoAnalysis,
  Verdict,
} from '../types/analysis';

const VALID_VERDICTS: Verdict[] = [
  'suitable',
  'needs_improvement',
  'not_recommended',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'string' && item.trim() !== '')
  );
}

function isScore(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 10
  );
}

export type ScoreTone = 'success' | 'warning' | 'danger';

export function getScoreTone(score: number): ScoreTone {
  if (score >= 7.5) return 'success';
  if (score >= 5) return 'warning';
  return 'danger';
}

export function formatScore(score: number): string {
  return (Math.round(score * 10) / 10).toFixed(1);
}

/**
 * Defensively validates the backend response. Arbitrary model text or
 * malformed values must never break the result screen.
 */
export function validateAnalysisResponse(payload: unknown): PhotoAnalysis {
  if (!isRecord(payload)) {
    throw new Error('The server returned an unexpected response.');
  }

  const verdict = payload.verdict;
  if (
    typeof verdict !== 'string' ||
    !VALID_VERDICTS.includes(verdict as Verdict)
  ) {
    throw new Error('The server returned an invalid verdict.');
  }

  if (!isScore(payload.score)) {
    throw new Error('The server returned an invalid score.');
  }

  if (typeof payload.summary !== 'string' || payload.summary.trim() === '') {
    throw new Error('The server returned an incomplete summary.');
  }

  const rawFactors = payload.factors;
  if (
    !isRecord(rawFactors) ||
    !FACTOR_ORDER.every((key) => isScore(rawFactors[key]))
  ) {
    throw new Error('The server returned invalid factor scores.');
  }

  if (
    !isStringArray(payload.strengths) ||
    !isStringArray(payload.weaknesses) ||
    !isStringArray(payload.improvements) ||
    !isStringArray(payload.safetyFlags)
  ) {
    throw new Error('The server returned invalid analysis details.');
  }

  if (
    typeof payload.fairnessNote !== 'string' ||
    payload.fairnessNote.trim() === ''
  ) {
    throw new Error('The server returned an incomplete fairness note.');
  }

  const factors = {} as FactorScores;
  for (const key of FACTOR_ORDER) {
    factors[key] = Math.round(Number(rawFactors[key]) * 10) / 10;
  }

  return {
    verdict: verdict as Verdict,
    score: Math.round(payload.score * 10) / 10,
    summary: payload.summary.trim(),
    strengths: payload.strengths.map((item) => item.trim()),
    weaknesses: payload.weaknesses.map((item) => item.trim()),
    factors: factors as Record<FactorKey, number>,
    improvements: payload.improvements.map((item) => item.trim()),
    safetyFlags: payload.safetyFlags,
    fairnessNote: payload.fairnessNote.trim(),
  };
}
