import { z } from "zod";
import { FACTOR_KEYS, SAFETY_FLAGS } from "../constants/analysis";
import type { FactorKey } from "../types/analysis";

const factorObservationSchema = z.object({
  score: z.number().min(0).max(10),
  evidence: z.string().trim().min(1).max(600),
});

export const visionObservationSchema = z.object({
  factors: z.object({
    faceVisibility: factorObservationSchema,
    lighting: factorObservationSchema,
    clarity: factorObservationSchema,
    background: factorObservationSchema,
    expression: factorObservationSchema,
    framing: factorObservationSchema,
    authenticity: factorObservationSchema,
  }),
  summary: z.string().trim().min(1).max(1200),
  strengths: z.array(z.string().trim().min(1).max(300)).max(6).default([]),
  weaknesses: z.array(z.string().trim().min(1).max(300)).max(6).default([]),
  improvements: z.array(z.string().trim().min(1).max(300)).max(6).default([]),
  safetyFlags: z.array(z.enum(SAFETY_FLAGS)).max(10).default([]),
});

const safetyFlagSet = new Set<string>(SAFETY_FLAGS);

const BENIGN_SAFETY_FLAGS = new Set([
  "none",
  "no",
  "n/a",
  "na",
  "no_flags",
  "no_issues",
  "no_concerns",
  "clean",
  "safe",
]);

const FACTOR_ALIASES = new Map<string, FactorKey>(
  FACTOR_KEYS.map((key) => [key.toLowerCase(), key])
);

function canonicalFactorKey(rawKey: string): FactorKey | null {
  const compact = rawKey.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (compact === "") return null;
  return FACTOR_ALIASES.get(compact) ?? null;
}

function normalizeSafetyFlag(raw: string): string | null {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (normalized === "" || BENIGN_SAFETY_FLAGS.has(normalized)) return null;
  return safetyFlagSet.has(normalized) ? normalized : "other";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readScore(value: unknown): number | null {
  let numeric: number;
  if (typeof value === "number") {
    numeric = value;
  } else if (typeof value === "string" && value.trim() !== "") {
    numeric = Number(value);
  } else {
    return null;
  }

  if (!Number.isFinite(numeric) || numeric > 100) return null;

  // Tolerate models that answer on a 0-100 scale (e.g. 85 -> 8.5), while
  // slightly out-of-range 0-10 answers (e.g. 12) clamp to the 0-10 bounds.
  const normalised = numeric > 20 ? numeric / 10 : numeric;
  return Math.min(10, Math.max(0, Math.round(normalised * 10) / 10));
}

function readString(value: unknown, maxLength = 600): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function readStringArray(value: unknown, maxItems = 6): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, 300))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

/**
 * Normalises loosely-shaped model output into the strict contract before
 * validation. Unknown fields are dropped and unsafe values are clamped so a
 * single bad value cannot break the result screen.
 */
export function normalizeVisionPayload(input: unknown): unknown {
  if (!isRecord(input)) return input;

  const rawFactors = isRecord(input.factors) ? input.factors : {};
  const factorEntries = new Map<FactorKey, unknown>();

  for (const key of FACTOR_KEYS) {
    if (key in rawFactors) factorEntries.set(key, rawFactors[key]);
  }
  for (const [rawKey, value] of Object.entries(rawFactors)) {
    const canonical = canonicalFactorKey(rawKey);
    if (canonical && !factorEntries.has(canonical)) {
      factorEntries.set(canonical, value);
    }
  }

  const factors = Object.fromEntries(
    FACTOR_KEYS.map((key) => {
      const raw = factorEntries.get(key);
      if (isRecord(raw)) {
        return [
          key,
          {
            score: readScore(raw.score),
            evidence: readString(raw.evidence) || "No evidence provided.",
          },
        ];
      }
      return [
        key,
        {
          score: readScore(raw),
          evidence: "No evidence provided.",
        },
      ];
    })
  ) as Record<FactorKey, { score: number; evidence: string }>;

  const rawFlags = Array.isArray(input.safetyFlags) ? input.safetyFlags : [];
  const safetyFlags = Array.from(
    new Set(
      rawFlags
        .filter((flag): flag is string => typeof flag === "string")
        .map(normalizeSafetyFlag)
        .filter((flag): flag is string => flag !== null)
    )
  );

  return {
    factors,
    summary: readString(input.summary, 1200),
    strengths: readStringArray(input.strengths),
    weaknesses: readStringArray(input.weaknesses),
    improvements: readStringArray(input.improvements),
    safetyFlags,
  };
}
