import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import app from "../src/app";

const SAMPLE_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

let baseUrl = "";
let server: ReturnType<typeof app.listen>;

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

function imageForm(
  data: Buffer | string,
  mimeType: string,
  fileName = "photo.png"
): FormData {
  const form = new FormData();
  const blob = new Blob([data], { type: mimeType });
  form.append("image", blob, fileName);
  return form;
}

test("GET /health reports an ok status", async () => {
  const response = await fetch(`${baseUrl}/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.status, "ok");
  assert.equal(body.service, "datepe-photo-analyzer-backend");
  assert.ok(["mock", "openai"].includes(body.visionProvider));
});

test("POST /api/analyze returns a valid PhotoAnalysis contract", async () => {
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    body: imageForm(SAMPLE_PNG, "image/png"),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.ok(
    ["suitable", "needs_improvement", "not_recommended"].includes(body.verdict)
  );
  assert.ok(typeof body.score === "number");
  assert.ok(body.score >= 0 && body.score <= 10);
  assert.ok(typeof body.summary === "string" && body.summary.length > 0);
  assert.ok(Array.isArray(body.strengths));
  assert.ok(Array.isArray(body.weaknesses));
  assert.ok(Array.isArray(body.improvements));
  assert.ok(Array.isArray(body.safetyFlags));
  assert.ok(typeof body.fairnessNote === "string");

  const factorKeys = [
    "faceVisibility",
    "lighting",
    "clarity",
    "background",
    "expression",
    "framing",
    "authenticity",
  ];
  for (const key of factorKeys) {
    assert.ok(typeof body.factors[key] === "number", `${key} is numeric`);
    assert.ok(body.factors[key] >= 0 && body.factors[key] <= 10);
  }

  // No persisting of uploads: temporary directory is not created.
  assert.deepEqual(
    Object.keys(body).sort(),
    [
      "factors",
      "fairnessNote",
      "improvements",
      "safetyFlags",
      "score",
      "strengths",
      "summary",
      "verdict",
      "weaknesses",
    ].sort()
  );
});

test("POST /api/analyze rejects a missing image with 400", async () => {
  const response = await fetch(`${baseUrl}/api/analyze`, { method: "POST" });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.code, "MISSING_IMAGE");
});

test("POST /api/analyze rejects unsupported mime types with 415", async () => {
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    body: imageForm(SAMPLE_PNG, "text/plain", "photo.txt"),
  });
  const body = await response.json();

  assert.equal(response.status, 415);
  assert.equal(body.error.code, "UNSUPPORTED_IMAGE_TYPE");
});

test("POST /api/analyze rejects files whose bytes are not an image", async () => {
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    body: imageForm("this is not a real image", "image/png"),
  });
  const body = await response.json();

  assert.equal(response.status, 415);
  assert.equal(body.error.code, "INVALID_IMAGE_CONTENT");
});

test("POST /api/analyze rejects oversized uploads with 413", async () => {
  const oversized = Buffer.alloc(9 * 1024 * 1024);
  SAMPLE_PNG.copy(oversized);

  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    body: imageForm(oversized, "image/png"),
  });
  const body = await response.json();

  assert.equal(response.status, 413);
  assert.equal(body.error.code, "FILE_TOO_LARGE");
});

test("malformed JSON returns a structured 400", async () => {
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.code, "INVALID_JSON");
});

test("unknown routes return a structured 404", async () => {
  const response = await fetch(`${baseUrl}/api/unknown`);
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.equal(body.error.code, "NOT_FOUND");
});
