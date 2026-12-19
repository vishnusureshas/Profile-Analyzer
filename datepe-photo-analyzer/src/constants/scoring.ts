import type { FactorKey, Verdict } from '../types/analysis';

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const MAX_UPLOAD_MB = 8;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const FACTOR_ORDER: FactorKey[] = [
  'faceVisibility',
  'clarity',
  'lighting',
  'framing',
  'background',
  'expression',
  'authenticity',
];

export const FACTOR_LABELS: Record<FactorKey, string> = {
  faceVisibility: 'Face visibility',
  clarity: 'Image clarity',
  lighting: 'Lighting',
  framing: 'Framing & composition',
  background: 'Background',
  expression: 'Expression & eye contact',
  authenticity: 'Authenticity & recency',
};

export const FACTOR_WEIGHTS: Record<FactorKey, number> = {
  faceVisibility: 0.1,
  clarity: 0.1,
  lighting: 0.2,
  framing: 0.2,
  background: 0.15,
  expression: 0.15,
  authenticity: 0.1,
};

export const VERDICT_META: Record<
  Verdict,
  { label: string; description: string }
> = {
  suitable: {
    label: 'Suitable',
    description: 'This photo presents you clearly and is ready to use.',
  },
  needs_improvement: {
    label: 'Needs improvement',
    description: 'This photo works, but a few changes would make it stronger.',
  },
  not_recommended: {
    label: 'Not recommended',
    description: 'Consider choosing a different photo before using this one.',
  },
};
