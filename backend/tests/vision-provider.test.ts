import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";

const SAMPLE_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

type StubObservation = {
  factors: Record<string, { score: number; evidence: string }>;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  safetyFlags: string[];
};

const VALID_OBSERVATION: StubObservation = {
  factors: {
    faceVisibility: { score: 8, evidence: "The face is visible." },
    lighting: { score: 8, evidence: "Lighting is even." },
    clarity: { score: 8, evidence: "The image is sharp." },
    background: { score: 8, evidence: "Background is simple." },
    expression: { score: 8, evidence: "Expression is natural." },
    framing: { score: 8, evidence: "Subject is well framed." },
    authenticity: { score: 8, evidence: "Photo looks natural." },
  },
  summary: "A clear, well-presented photo.",
  strengths: ["The face is clearly visible."],
  weaknesses: ["None significant."],
  improvements: ["Keep the background simple."],
  safetyFlags: [],
};

let appServer: http.Server;
let stubServer: http.Server;
let appBaseUrl = "";
let providerResponse: unknown = VALID_OBSERVATION;
let providerContentOverride: unknown = null;
let lastProviderRequest: {
  url?: string;
  headers: http.IncomingHttpHeaders;
  body: Record<string, any> | null;
} | null = null;

function imageForm(data: Buffer, mimeType: string, fileName = "photo.png"): FormData {
  const form = new FormData();
  form.append("image", new Blob([data], { type: mimeType }), fileName);
  return form;
}

before(async () => {
  stubServer = http.createServer((req, res) => {
    let raw = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      let body: Record<string, any> | null = null;
      try {
        body = JSON.parse(raw) as Record<string, any>;
      } catch {
        body = null;
      }
      lastProviderRequest = { url: req.url, headers: req.headers, body };
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  providerContentOverride ??
                  JSON.stringify(providerResponse),
              },
            },
          ],
        })
      );
    });
  });

  await new Promise<void>((resolve) => {
    stubServer.listen(0, "127.0.0.1", () => resolve());
  });
  const stubAddress = stubServer.address() as AddressInfo;

  process.env.NODE_ENV = "test";
  process.env.VISION_PROVIDER = "openai";
  process.env.VISION_API_KEY = "test-key";
  process.env.VISION_API_BASE_URL = `http://127.0.0.1:${stubAddress.port}/v1`;
  process.env.VISION_MODEL = "test-vision";
  process.env.VISION_TIMEOUT_MS = "5000";

  const { default: app } = await import("../src/app");
  await new Promise<void>((resolve) => {
    appServer = app.listen(0, "127.0.0.1", () => resolve());
  });
  const appAddress = appServer.address() as AddressInfo;
  appBaseUrl = `http://127.0.0.1:${appAddress.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    appServer.close((error) => (error ? reject(error) : resolve()));
  });
  await new Promise<void>((resolve, reject) => {
    stubServer.close((error) => (error ? reject(error) : resolve()));
  });
});

test("OpenAI-compatible provider path sends the image and returns validated analysis", async () => {
  providerResponse = VALID_OBSERVATION;
  lastProviderRequest = null;

  const response = await fetch(`${appBaseUrl}/api/analyze`, {
    method: "POST",
    body: imageForm(SAMPLE_PNG, "image/png"),
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.score, 8);
  assert.equal(body.verdict, "suitable");
  assert.equal(body.summary, VALID_OBSERVATION.summary);
  assert.ok(body.fairnessNote.includes("does not score attractiveness"));

  assert.ok(lastProviderRequest);
  assert.equal(lastProviderRequest.url, "/v1/chat/completions");
  assert.equal(lastProviderRequest.headers.authorization, "Bearer test-key");
  assert.match(
    String(lastProviderRequest.headers["content-type"]),
    /^application\/json/
  );

  const providerBody = lastProviderRequest.body;
  assert.ok(providerBody);
  assert.equal(providerBody.model, "test-vision");
  assert.equal(providerBody.temperature, 0.2);
  assert.equal(providerBody.max_tokens, 1200);
  assert.deepEqual(providerBody.response_format, { type: "json_object" });

  const messages = providerBody.messages as Array<{
    role: string;
    content: string | Array<Record<string, any>>;
  }>;
  assert.equal(messages[0]?.role, "system");
  assert.match(String(messages[0]?.content), /must NOT judge/i);

  const userContent = messages[1]?.content;
  assert.ok(Array.isArray(userContent));
  const imagePart = userContent.find((part) => part.type === "image_url");
  assert.ok(imagePart);
  assert.match(String(imagePart.image_url.url), /^data:image\/png;base64,/);
});

test("provider responses with array content are accepted", async () => {
  providerResponse = VALID_OBSERVATION;
  providerContentOverride = [
    { type: "text", text: JSON.stringify(VALID_OBSERVATION) },
  ];

  try {
    const response = await fetch(`${appBaseUrl}/api/analyze`, {
      method: "POST",
      body: imageForm(SAMPLE_PNG, "image/png"),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.score, 8);
  } finally {
    providerContentOverride = null;
  }
});

test("incomplete provider output returns an error instead of a fake zero score", async () => {
  providerResponse = {};

  const response = await fetch(`${appBaseUrl}/api/analyze`, {
    method: "POST",
    body: imageForm(SAMPLE_PNG, "image/png"),
  });
  const body = await response.json();

  assert.equal(response.status, 502);
  assert.equal(body.error.code, "VISION_INVALID_RESPONSE");
});
