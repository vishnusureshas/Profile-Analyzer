import { resolve } from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: resolve(__dirname, "../../.env"), quiet: true });

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().min(1).default("0.0.0.0"),
  CORS_ORIGIN: z.string().min(1).default("*"),
  MAX_UPLOAD_MB: z.coerce.number().positive().max(25).default(8),
  VISION_PROVIDER: z.enum(["mock", "openai"]).default("mock"),
  VISION_API_BASE_URL: z.string().url().default("https://api.openai.com/v1"),
  VISION_API_KEY: z.string().optional().default(""),
  VISION_MODEL: z.string().min(1).default("gpt-4o-mini"),
  VISION_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${issues}`);
}

const raw = parsed.data;

if (raw.VISION_PROVIDER === "openai" && raw.VISION_API_KEY.trim() === "") {
  throw new Error(
    "VISION_PROVIDER=openai requires VISION_API_KEY to be set in the environment."
  );
}

export const env = {
  nodeEnv: raw.NODE_ENV,
  port: raw.PORT,
  host: raw.HOST,
  corsOrigin: raw.CORS_ORIGIN,
  maxUploadBytes: Math.round(raw.MAX_UPLOAD_MB * 1024 * 1024),
  vision: {
    provider: raw.VISION_PROVIDER,
    baseUrl: raw.VISION_API_BASE_URL.replace(/\/+$/, ""),
    apiKey: raw.VISION_API_KEY,
    model: raw.VISION_MODEL,
    timeoutMs: raw.VISION_TIMEOUT_MS,
  },
} as const;
