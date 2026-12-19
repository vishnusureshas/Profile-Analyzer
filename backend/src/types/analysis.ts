export type Verdict = "suitable" | "needs_improvement" | "not_recommended";

export type FactorKey =
  | "faceVisibility"
  | "lighting"
  | "clarity"
  | "background"
  | "expression"
  | "framing"
  | "authenticity";

export type FactorScores = Record<FactorKey, number>;

export type SafetyFlag =
  | "nudity_or_explicit"
  | "minor"
  | "violence_or_gore"
  | "hate_symbol"
  | "identity_document"
  | "contact_info_visible"
  | "other";

export type FactorObservation = {
  score: number;
  evidence: string;
};

export type VisionObservation = {
  factors: Record<FactorKey, FactorObservation>;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  safetyFlags: SafetyFlag[];
};

export type PhotoAnalysis = {
  verdict: Verdict;
  score: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  factors: FactorScores;
  improvements: string[];
  safetyFlags: string[];
  fairnessNote: string;
};
