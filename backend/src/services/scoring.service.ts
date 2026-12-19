import {
  CRITICAL_SAFETY_FLAGS,
  FACTOR_KEYS,
  FACTOR_LABELS,
  FACTOR_WEIGHTS,
  FAIRNESS_NOTE,
  VERDICT_BANDS,
} from "../constants/analysis";
import type {
  FactorKey,
  FactorScores,
  PhotoAnalysis,
  Verdict,
  VisionObservation,
} from "../types/analysis";

const FACTOR_IMPROVEMENTS: Record<FactorKey, string> = {
  faceVisibility:
    "Make sure your whole face is visible and unobstructed, and look toward the camera.",
  lighting:
    "Use soft, even lighting such as natural light near a window, and avoid harsh shadows or strong backlight.",
  clarity:
    "Use a sharp, high-resolution photo and avoid blur, heavy filters, or aggressive compression.",
  background:
    "Choose a simple, uncluttered background that keeps the focus on you.",
  expression:
    "Use a relaxed, natural expression and make eye contact with the camera.",
  framing:
    "Frame the shot from the chest or waist up, keeping your face near the upper third of the image.",
  authenticity:
    "Use a recent, natural photo that reflects how you currently look.",
};

function roundScore(value: number): number {
  return Math.round(value * 10) / 10;
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(10, Math.max(0, roundScore(value)));
}

function uniqueStrings(items: string[], limit: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of items) {
    const trimmed = item.trim();
    if (trimmed === "") continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= limit) break;
  }

  return result;
}

function computeFactorScores(observation: VisionObservation): FactorScores {
  const scores = {} as FactorScores;
  for (const key of FACTOR_KEYS) {
    scores[key] = clampScore(observation.factors[key].score);
  }
  return scores;
}

function computeWeightedScore(factors: FactorScores): number {
  const weighted = FACTOR_KEYS.reduce(
    (total, key) => total + factors[key] * FACTOR_WEIGHTS[key],
    0
  );
  return clampScore(weighted);
}

export function verdictForScore(score: number): Verdict {
  const band = VERDICT_BANDS.find((candidate) => score >= candidate.minScore);
  return band?.verdict ?? "not_recommended";
}

function suggestionsForWeakestFactors(factors: FactorScores): string[] {
  const ranked = [...FACTOR_KEYS].sort((a, b) => factors[a] - factors[b]);
  return ranked
    .filter((key) => factors[key] < 7)
    .slice(0, 2)
    .map((key) => FACTOR_IMPROVEMENTS[key]);
}

function fallbackStrengths(factors: FactorScores): string[] {
  return [...FACTOR_KEYS]
    .sort((a, b) => factors[b] - factors[a])
    .slice(0, 2)
    .map((key) => `${FACTOR_LABELS[key]} is a relative strength in this photo.`);
}

function fallbackWeaknesses(factors: FactorScores): string[] {
  return [...FACTOR_KEYS]
    .sort((a, b) => factors[a] - factors[b])
    .slice(0, 2)
    .map((key) => `${FACTOR_LABELS[key]} could be improved in this photo.`);
}

export function buildPhotoAnalysis(
  observation: VisionObservation
): PhotoAnalysis {
  const factors = computeFactorScores(observation);
  const score = computeWeightedScore(factors);
  const safetyFlags = Array.from(new Set(observation.safetyFlags));
  const criticalFlags = safetyFlags.filter((flag) =>
    CRITICAL_SAFETY_FLAGS.has(flag)
  );
  const warningFlags = safetyFlags.filter(
    (flag) => !CRITICAL_SAFETY_FLAGS.has(flag)
  );

  const verdict =
    criticalFlags.length > 0 ? "not_recommended" : verdictForScore(score);

  const baseSummary = observation.summary.trim() || "Analysis completed.";
  let summary = baseSummary;

  if (criticalFlags.length > 0) {
    summary = `This photo cannot be recommended because it contains restricted content (${criticalFlags.join(
      ", "
    )}). ${baseSummary}`;
  } else if (warningFlags.length > 0) {
    summary = `This photo was flagged for review (${warningFlags.join(
      ", "
    )}). ${baseSummary}`;
  }

  // Keep the model's suggestions capped to the requested three so the
  // weakest-factor recommendations are never crowded out by the five-item cap.
  const improvements = uniqueStrings(
    [
      ...observation.improvements.slice(0, 3),
      ...suggestionsForWeakestFactors(factors),
    ],
    5
  );

  const strengths = uniqueStrings(
    observation.strengths.length > 0
      ? observation.strengths
      : fallbackStrengths(factors),
    4
  );

  const weaknesses = uniqueStrings(
    observation.weaknesses.length > 0
      ? observation.weaknesses
      : fallbackWeaknesses(factors),
    4
  );

  return {
    verdict,
    score,
    summary,
    strengths,
    weaknesses,
    factors,
    improvements:
      improvements.length > 0
        ? improvements
        : ["Use a clear, recent, well-lit photo with a simple background."],
    safetyFlags,
    fairnessNote: FAIRNESS_NOTE,
  };
}
