export type Verdict = 'suitable' | 'needs_improvement' | 'not_recommended';

export type FactorKey =
  | 'faceVisibility'
  | 'lighting'
  | 'clarity'
  | 'background'
  | 'expression'
  | 'framing'
  | 'authenticity';

export type FactorScores = Record<FactorKey, number>;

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

export type SelectedPhoto = {
  uri: string;
  fileName: string;
  mimeType: string;
  fileSize?: number;
  width?: number;
  height?: number;
  webFile?: File;
};
