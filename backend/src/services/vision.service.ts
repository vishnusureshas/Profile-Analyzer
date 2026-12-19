import { createHash } from "node:crypto";
import { env } from "../config/env";
import { FACTOR_KEYS, FACTOR_LABELS, SAFETY_FLAGS } from "../constants/analysis";
import type {
  FactorKey,
  FactorObservation,
  VisionObservation,
} from "../types/analysis";
import { AppError } from "../utils/AppError";
import { toDataUrl } from "../utils/image";
import {
  normalizeVisionPayload,
  visionObservationSchema,
} from "../validators/analyze.schema";

export type VisionInput = {
  buffer: Buffer;
  mimeType: string;
};

const FACTOR_GUIDANCE: Record<FactorKey, string> = {
  faceVisibility:
    "How clearly the subject's face is visible, unobstructed, and recognisable (not whether they are attractive).",
  lighting:
    "Evenness and adequacy of lighting, absence of harsh shadows, overexposure, or backlighting.",
  clarity:
    "Sharpness and resolution of the photo, absence of blur, noise, or heavy filters.",
  background:
    "Whether the background is uncluttered and supports the subject rather than distracting from them.",
  expression:
    "Naturalness of expression and whether the subject appears engaged with the camera. Do not judge attractiveness.",
  framing:
    "Composition, crop, headroom, and how well the subject is positioned in the frame.",
  authenticity:
    "Whether the photo looks natural, recent, and representative rather than heavily edited or misleading.",
};

const SYSTEM_PROMPT = [
  "You are a photo-presentation reviewer for a dating profile photo analyzer.",
  "You assess only observable photo quality and presentation.",
  "You must NOT judge or mention attractiveness, physical features, identity, gender, age, skin tone, ethnicity, disability, or socioeconomic background.",
  "The only exception is the 'minor' safety flag, which is used strictly for child-safety moderation; do not otherwise estimate or mention age.",
  "You must NOT attempt face recognition or guess who the person is.",
  "Return only a single JSON object. Do not include markdown fences or commentary.",
  "Every factor score must be a number from 0 to 10 (higher is better) and must include one short evidence sentence based on what is visible.",
  "Be consistent: a score of 8-10 means strong presentation, 5-7 means acceptable, and 0-4 means a clear problem.",
  `Allowed safetyFlags values: ${SAFETY_FLAGS.join(", ")}. Use only these values. Use an empty array when there is no concern.`,
  "Safety flags describe content concerns, not quality penalties.",
].join(" ");

const USER_PROMPT = [
  "Analyse this dating profile photo and return JSON with exactly this shape:",
  `{
  "factors": {
${FACTOR_KEYS.map(
  (key) => `    "${key}": { "score": number, "evidence": string }`
).join(",\n")}
  },
  "summary": string,
  "strengths": string[],
  "weaknesses": string[],
  "improvements": string[],
  "safetyFlags": string[]
}`,
  "Factor definitions:",
  ...FACTOR_KEYS.map((key) => `- ${key}: ${FACTOR_GUIDANCE[key]}`),
  "Keep strengths, weaknesses, and improvements to at most 3 items each. Improvements must be specific and actionable.",
  "If the image is a group photo, note that it is unclear which person is the profile owner.",
].join("\n");

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
  error?: {
    message?: unknown;
  };
};

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(10, Math.max(0, Math.round(value * 10) / 10));
}

function readMessageContent(content: unknown): string | null {
  if (typeof content === "string") {
    return content.trim() === "" ? null : content;
  }

  if (!Array.isArray(content)) return null;

  const text = content
    .map((part) => {
      if (typeof part === "string") return part;
      if (
        typeof part === "object" &&
        part !== null &&
        (part as { type?: unknown }).type === "text" &&
        typeof (part as { text?: unknown }).text === "string"
      ) {
        return (part as { text: string }).text;
      }
      return "";
    })
    .filter((part) => part.trim() !== "")
    .join("\n");

  return text.trim() === "" ? null : text;
}

function extractJson(content: string): unknown {
  const trimmed = content.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();

  try {
    return JSON.parse(unfenced);
  } catch {
    const start = unfenced.indexOf("{");
    const end = unfenced.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(unfenced.slice(start, end + 1));
      } catch {
        // fall through to the error below
      }
    }
  }

  throw new AppError(
    502,
    "The vision model returned an unreadable response. Please try again.",
    "VISION_BAD_RESPONSE"
  );
}

function validateObservation(payload: unknown): VisionObservation {
  const normalized = normalizeVisionPayload(payload);
  const parsed = visionObservationSchema.safeParse(normalized);

  if (!parsed.success) {
    throw new AppError(
      502,
      "The vision model returned an incomplete analysis. Please try again.",
      "VISION_INVALID_RESPONSE",
      parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  const observation = parsed.data;

  return {
    ...observation,
    factors: observation.factors as VisionObservation["factors"],
    safetyFlags: Array.from(new Set(observation.safetyFlags)),
  };
}

async function analyzeWithOpenAI(input: VisionInput): Promise<VisionObservation> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.vision.timeoutMs);

  try {
    const response = await fetch(`${env.vision.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.vision.apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: env.vision.model,
        temperature: 0.2,
        max_tokens: 1200,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: USER_PROMPT },
              {
                type: "image_url",
                image_url: {
                  url: toDataUrl(input.buffer, input.mimeType),
                  detail: "high",
                },
              },
            ],
          },
        ],
      }),
    });

    const responseText = await response.text();

    if (!response.ok) {
      let providerMessage = "The vision service rejected the request.";
      try {
        const errorBody = JSON.parse(responseText) as ChatCompletionResponse;
        if (typeof errorBody.error?.message === "string") {
          providerMessage = errorBody.error.message;
        }
      } catch {
        // keep the generic message
      }

      throw new AppError(
        502,
        "The vision service could not analyse this photo. Please try again.",
        "VISION_PROVIDER_ERROR",
        { status: response.status, providerMessage }
      );
    }

    let body: ChatCompletionResponse;
    try {
      body = JSON.parse(responseText) as ChatCompletionResponse;
    } catch {
      throw new AppError(
        502,
        "The vision service returned an unreadable response. Please try again.",
        "VISION_BAD_RESPONSE"
      );
    }

    const content = readMessageContent(body.choices?.[0]?.message?.content);
    if (content === null) {
      throw new AppError(
        502,
        "The vision service returned an empty analysis. Please try again.",
        "VISION_EMPTY_RESPONSE"
      );
    }

    return validateObservation(extractJson(content));
  } catch (error) {
    if (error instanceof AppError) throw error;

    if (error instanceof Error && error.name === "AbortError") {
      throw new AppError(
        504,
        "The vision service took too long to respond. Please try again.",
        "VISION_TIMEOUT"
      );
    }

    throw new AppError(
      502,
      "The vision service is currently unavailable. Please try again later.",
      "VISION_UNAVAILABLE"
    );
  } finally {
    clearTimeout(timeout);
  }
}

function analyzeWithMock(input: VisionInput): VisionObservation {
  const digest = createHash("sha256").update(input.buffer).digest();
  const factors = {} as Record<FactorKey, FactorObservation>;

  FACTOR_KEYS.forEach((key, index) => {
    const byte = digest[index] ?? 0;
    const score = clampScore(4.5 + (byte % 46) / 10);
    factors[key] = {
      score,
      evidence: `Mock provider estimate for ${FACTOR_LABELS[
        key
      ].toLowerCase()} based on the uploaded image bytes.`,
    };
  });

  const ranked = [...FACTOR_KEYS].sort(
    (a, b) => factors[b].score - factors[a].score
  );
  const strongest = ranked.slice(0, 2);
  const weakest = ranked.slice(-2).reverse();

  return {
    factors,
    summary:
      "Mock analysis generated locally for development. Configure VISION_PROVIDER=openai with an API key for real vision analysis.",
    strengths: strongest.map(
      (key) => `${FACTOR_LABELS[key]} is a relative strength in this photo.`
    ),
    weaknesses: weakest.map(
      (key) => `${FACTOR_LABELS[key]} could be improved in this photo.`
    ),
    improvements: weakest.map(
      (key) => `Improve ${FACTOR_LABELS[key].toLowerCase()} in this photo.`
    ),
    safetyFlags: [],
  };
}

export async function analyzeImage(
  input: VisionInput
): Promise<VisionObservation> {
  if (env.vision.provider === "mock") {
    return analyzeWithMock(input);
  }

  return analyzeWithOpenAI(input);
}
