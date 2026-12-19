import assert from "node:assert/strict";
import test from "node:test";
import { FAIRNESS_NOTE } from "../src/constants/analysis";
import {
  buildPhotoAnalysis,
  verdictForScore,
} from "../src/services/scoring.service";
import { analyzeImage } from "../src/services/vision.service";
import type {
  FactorKey,
  FactorObservation,
  SafetyFlag,
  VisionObservation,
} from "../src/types/analysis";
import { AppError } from "../src/utils/AppError";
import { validateImageBuffer } from "../src/utils/image";
import {
  normalizeVisionPayload,
  visionObservationSchema,
} from "../src/validators/analyze.schema";

const SAMPLE_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

function makeFactors(
  overrides: Partial<Record<FactorKey, number>> = {}
): Record<FactorKey, FactorObservation> {
  const keys: FactorKey[] = [
    "faceVisibility",
    "lighting",
    "clarity",
    "background",
    "expression",
    "framing",
    "authenticity",
  ];

  return Object.fromEntries(
    keys.map((key) => [
      key,
      { score: overrides[key] ?? 8, evidence: `Evidence for ${key}.` },
    ])
  ) as Record<FactorKey, FactorObservation>;
}

function makeObservation(
  overrides: Partial<VisionObservation> = {}
): VisionObservation {
  return {
    factors: makeFactors(),
    summary: "A clear, well-presented photo.",
    strengths: ["Face is clearly visible."],
    weaknesses: ["Lighting is slightly uneven."],
    improvements: ["Face a window for softer light."],
    safetyFlags: [],
    ...overrides,
  };
}

test("verdict bands follow documented thresholds", () => {
  assert.equal(verdictForScore(10), "suitable");
  assert.equal(verdictForScore(7.5), "suitable");
  assert.equal(verdictForScore(7.4), "needs_improvement");
  assert.equal(verdictForScore(5), "needs_improvement");
  assert.equal(verdictForScore(4.9), "not_recommended");
  assert.equal(verdictForScore(0), "not_recommended");
});

test("weighted score matches documented factor weights", () => {
  const observation = makeObservation({
    factors: makeFactors({
      faceVisibility: 9,
      lighting: 6,
      clarity: 8,
      background: 7,
      expression: 5,
      framing: 10,
      authenticity: 4,
    }),
  });

  const analysis = buildPhotoAnalysis(observation);

  // 9*0.10 + 6*0.20 + 8*0.10 + 7*0.15 + 5*0.15 + 10*0.20 + 4*0.10 = 7.1
  assert.equal(analysis.score, 7.1);
  assert.equal(analysis.verdict, "needs_improvement");
  assert.deepEqual(analysis.factors, {
    faceVisibility: 9,
    lighting: 6,
    clarity: 8,
    background: 7,
    expression: 5,
    framing: 10,
    authenticity: 4,
  });
  assert.equal(analysis.fairnessNote, FAIRNESS_NOTE);
});

test("uniform scores produce the same weighted score", () => {
  const analysis = buildPhotoAnalysis(makeObservation());
  assert.equal(analysis.score, 8);
  assert.equal(analysis.verdict, "suitable");
});

test("critical safety flags override the verdict", () => {
  const flags: SafetyFlag[] = ["nudity_or_explicit"];
  const analysis = buildPhotoAnalysis(
    makeObservation({
      factors: makeFactors({ lighting: 10, framing: 10 }),
      safetyFlags: flags,
    })
  );

  assert.equal(analysis.score, 8.8);
  assert.equal(analysis.verdict, "not_recommended");
  assert.match(analysis.summary, /cannot be recommended/i);
  assert.deepEqual(analysis.safetyFlags, flags);
});

test("non-critical safety flags do not override a suitable verdict", () => {
  const analysis = buildPhotoAnalysis(
    makeObservation({ factors: makeFactors(), safetyFlags: ["other"] })
  );

  assert.equal(analysis.verdict, "suitable");
  assert.deepEqual(analysis.safetyFlags, ["other"]);
  assert.match(analysis.summary, /flagged for review/i);
  assert.match(analysis.summary, /other/);
});

test("duplicate critical safety flags are reported once", () => {
  const analysis = buildPhotoAnalysis(
    makeObservation({
      safetyFlags: ["nudity_or_explicit", "nudity_or_explicit"],
    })
  );

  assert.deepEqual(analysis.safetyFlags, ["nudity_or_explicit"]);
  assert.equal(
    analysis.summary.match(/nudity_or_explicit/g)?.length,
    1
  );
});

test("weakest-factor suggestions survive many model improvements", () => {
  const analysis = buildPhotoAnalysis(
    makeObservation({
      factors: makeFactors({ authenticity: 3, expression: 4 }),
      improvements: [
        "Suggestion one.",
        "Suggestion two.",
        "Suggestion three.",
        "Suggestion four.",
        "Suggestion five.",
      ],
    })
  );

  assert.equal(analysis.improvements.length, 5);
  assert.ok(
    analysis.improvements.some((item) => /recent, natural photo/i.test(item))
  );
  assert.ok(
    analysis.improvements.some((item) =>
      /relaxed, natural expression/i.test(item)
    )
  );
});

test("improvements are tied to the weakest factors and deduplicated", () => {
  const analysis = buildPhotoAnalysis(
    makeObservation({
      factors: makeFactors({ authenticity: 3, expression: 4 }),
      improvements: ["Face a window for softer light."],
    })
  );

  assert.ok(analysis.improvements.length >= 2);
  assert.ok(analysis.improvements.length <= 5);
  assert.ok(
    analysis.improvements.some((item) => /recent, natural photo/i.test(item))
  );
  assert.ok(
    analysis.improvements.some((item) => /relaxed, natural expression/i.test(item))
  );
  assert.equal(
    new Set(analysis.improvements.map((item) => item.toLowerCase())).size,
    analysis.improvements.length
  );
});

test("missing strengths and weaknesses get fallbacks", () => {
  const analysis = buildPhotoAnalysis(
    makeObservation({ strengths: [], weaknesses: [], improvements: [] })
  );

  assert.ok(analysis.strengths.length > 0);
  assert.ok(analysis.weaknesses.length > 0);
  assert.ok(analysis.improvements.length > 0);
});

test("vision payload normalisation accepts loose model output", () => {
  const raw = {
    factors: {
      faceVisibility: { score: "7", evidence: "Face is visible." },
      lighting: 85,
      clarity: { score: 12, evidence: "" },
      background: 6,
      expression: { score: 7.5, evidence: "Natural smile." },
      framing: 8,
      authenticity: 9,
      extraUnknownFactor: 5,
    },
    summary: "  Looks good overall.  ",
    strengths: ["Clear face", 42, "  Clear face  "],
    weaknesses: null,
    improvements: ["Use softer light."],
    safetyFlags: ["contact_info_visible", "something_unknown", "", "other"],
    unexpected: true,
  };

  const parsed = visionObservationSchema.parse(normalizeVisionPayload(raw));

  assert.equal(parsed.factors.faceVisibility.score, 7);
  assert.equal(parsed.factors.lighting.score, 8.5);
  assert.equal(parsed.factors.clarity.score, 10);
  assert.equal(parsed.factors.clarity.evidence, "No evidence provided.");
  assert.equal(parsed.summary, "Looks good overall.");
  assert.deepEqual(parsed.strengths, ["Clear face", "Clear face"]);
  assert.deepEqual(parsed.weaknesses, []);
  assert.deepEqual(parsed.safetyFlags, ["contact_info_visible", "other"]);
});

test("vision payload normalisation accepts snake_case keys and benign flags", () => {
  const raw = {
    factors: {
      face_visibility: 8,
      lighting: { score: 7, evidence: "Even light." },
      clarity: 7,
      background: 7,
      expression: 7,
      framing: 7,
      authenticity: 7,
    },
    summary: "Looks good.",
    strengths: ["Clear face."],
    weaknesses: [],
    improvements: [],
    safetyFlags: ["none", "no concerns", "No-Issues", " "],
  };

  const parsed = visionObservationSchema.parse(normalizeVisionPayload(raw));

  assert.equal(parsed.factors.faceVisibility.score, 8);
  assert.equal(parsed.factors.lighting.score, 7);
  assert.deepEqual(parsed.safetyFlags, []);
});

test("incomplete model output is rejected instead of becoming a zero score", () => {
  const missing = normalizeVisionPayload({
    factors: { faceVisibility: "not a score" },
    summary: "",
  });
  assert.equal(visionObservationSchema.safeParse(missing).success, false);

  const partial = normalizeVisionPayload({
    factors: { faceVisibility: 8 },
    summary: "Only one factor was returned.",
  });
  assert.equal(visionObservationSchema.safeParse(partial).success, false);

  const outOfDomain = normalizeVisionPayload({
    factors: {
      faceVisibility: 150,
      lighting: 7,
      clarity: 7,
      background: 7,
      expression: 7,
      framing: 7,
      authenticity: 7,
    },
    summary: "One factor is out of domain.",
  });
  assert.equal(visionObservationSchema.safeParse(outOfDomain).success, false);
});

test("image validation rejects empty, unsupported, and fake uploads", () => {
  assert.doesNotThrow(() =>
    validateImageBuffer(SAMPLE_PNG, "image/png")
  );

  assert.throws(
    () => validateImageBuffer(undefined, "image/png"),
    (error: unknown) =>
      error instanceof AppError &&
      error.statusCode === 400 &&
      error.code === "EMPTY_UPLOAD"
  );

  assert.throws(
    () => validateImageBuffer(SAMPLE_PNG, "text/plain"),
    (error: unknown) =>
      error instanceof AppError &&
      error.statusCode === 415 &&
      error.code === "UNSUPPORTED_IMAGE_TYPE"
  );

  assert.throws(
    () =>
      validateImageBuffer(Buffer.from("not an image at all"), "image/png"),
    (error: unknown) =>
      error instanceof AppError &&
      error.statusCode === 415 &&
      error.code === "INVALID_IMAGE_CONTENT"
  );
});

test("mock vision provider is deterministic for the same image", async () => {
  const input = { buffer: SAMPLE_PNG, mimeType: "image/png" };
  const first = await analyzeImage(input);
  const second = await analyzeImage(input);

  assert.deepEqual(first, second);
  assert.deepEqual(first.safetyFlags, []);
  assert.equal(visionObservationSchema.safeParse(first).success, true);
});
