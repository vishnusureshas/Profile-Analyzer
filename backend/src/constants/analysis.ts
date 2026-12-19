import type { FactorKey, SafetyFlag, Verdict } from "../types/analysis";

export const FACTOR_KEYS = [
  "faceVisibility",
  "lighting",
  "clarity",
  "background",
  "expression",
  "framing",
  "authenticity",
] as const satisfies readonly FactorKey[];

export const FACTOR_LABELS: Record<FactorKey, string> = {
  faceVisibility: "Face visibility",
  lighting: "Lighting",
  clarity: "Image clarity",
  background: "Background",
  expression: "Expression and eye contact",
  framing: "Framing and composition",
  authenticity: "Authenticity and recency",
};

// Weights sum to 1. Face visibility and clarity together carry the 20%
// "face visibility and clarity" weight from the plan; lighting carries
// the full 20% "lighting and image quality" weight.
export const FACTOR_WEIGHTS: Record<FactorKey, number> = {
  faceVisibility: 0.1,
  clarity: 0.1,
  lighting: 0.2,
  framing: 0.2,
  background: 0.15,
  expression: 0.15,
  authenticity: 0.1,
};

export const VERDICT_BANDS: ReadonlyArray<{
  verdict: Verdict;
  minScore: number;
  label: string;
}> = [
  { verdict: "suitable", minScore: 7.5, label: "Suitable" },
  { verdict: "needs_improvement", minScore: 5, label: "Needs improvement" },
  { verdict: "not_recommended", minScore: 0, label: "Not recommended" },
];

export const SAFETY_FLAGS = [
  "nudity_or_explicit",
  "minor",
  "violence_or_gore",
  "hate_symbol",
  "identity_document",
  "contact_info_visible",
  "other",
] as const satisfies readonly SafetyFlag[];

export const CRITICAL_SAFETY_FLAGS: ReadonlySet<SafetyFlag> = new Set([
  "nudity_or_explicit",
  "minor",
  "violence_or_gore",
  "hate_symbol",
]);

export const FAIRNESS_NOTE =
  "This analysis reviews photo presentation only: visibility, lighting, clarity, framing, background, expression, and authenticity. It does not score attractiveness, identity, gender, age, skin tone, or background, and it does not use face recognition.";
