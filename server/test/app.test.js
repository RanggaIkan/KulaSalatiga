// server/test/app.test.js
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

import app, {
  MAX_HISTORY_TURNS,
  MAX_UPLOAD_BYTES,
  RATE_LIMIT_MAX_REQUESTS,
  resetRateLimiter,
  setGenAIClientFactory,
  setGeminiTimeoutMs,
} from "../index.js";

import {
  DESTINATIONS,
  buildMultimodalHistoryTurn,
  escapeHTML,
  filterDestinations,
} from "../../client/destinations.js";

async function startTestServer() {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test.beforeEach(() => {
  resetRateLimiter();
  process.env.GEMINI_API_KEY = "test-mock-key";
  setGeminiTimeoutMs(25_000);
});

test("GET /api/health returns active model chain", async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(typeof body.primaryModel, "string");
    assert.ok(Array.isArray(body.fallbackModels));
  } finally {
    await srv.close();
  }
});

test("POST /api/chat validates empty/invalid payloads", async () => {
  const srv = await startTestServer();
  try {
    const resEmpty = await fetch(`${srv.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation: [] }),
    });
    assert.equal(resEmpty.status, 400);

    const resBlank = await fetch(`${srv.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation: [{ role: "user", text: "   " }] }),
    });
    assert.equal(resBlank.status, 400);
  } finally {
    await srv.close();
  }
});

test("POST /api/chat slices history to MAX_HISTORY_TURNS and returns mocked Gemini response", async () => {
  let capturedInput = null;
  setGenAIClientFactory(() => ({
    interactions: {
      create: async (params) => {
        capturedInput = params.input;
        return { output_text: "Sugeng rawuh lur! Ronde Jago buka jam 13.00 WIB." };
      },
    },
  }));

  const conversation = Array.from({ length: 14 }, (_, idx) => ({
    role: idx % 2 === 0 ? "user" : "model",
    text: `Pesan ke-${idx + 1}`,
  }));

  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.fallbackUsed, false);
    assert.match(body.result, /Ronde Jago/);
    assert.equal(capturedInput.length, MAX_HISTORY_TURNS);
    assert.equal(capturedInput[0].content[0].text, "Pesan ke-5");
    assert.equal(capturedInput.at(-1).content[0].text, "Pesan ke-14");
  } finally {
    await srv.close();
  }
});

test("POST /api/chat automatically falls back on 429 rate-limit error", async () => {
  const calledModels = [];
  setGenAIClientFactory(() => ({
    interactions: {
      create: async (params) => {
        calledModels.push(params.model);
        if (calledModels.length === 1) {
          const err = new Error("429 RESOURCE_EXHAUSTED");
          err.status = 429;
          throw err;
        }
        return { output_text: "Jawaban saking fallback model lur!" };
      },
    },
  }));

  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversation: [{ role: "user", text: "Rekomendasi wisata Salatiga" }],
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.fallbackUsed, true);
    assert.equal(calledModels.length, 2);
    assert.match(body.result, /fallback model/);
  } finally {
    await srv.close();
  }
});

test("POST /api/chat returns 504 when Gemini API exceeds timeout guard", async () => {
  setGeminiTimeoutMs(60);
  setGenAIClientFactory(() => ({
    interactions: {
      create: () =>
        new Promise((resolve) => {
          setTimeout(() => resolve({ output_text: "Terlambat" }), 500);
        }),
    },
  }));

  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversation: [{ role: "user", text: "Tes timeout" }],
      }),
    });
    assert.equal(res.status, 504);
    const body = await res.json();
    assert.match(body.error, /timeout/i);
  } finally {
    await srv.close();
  }
});

test("Rate limiter returns 429 after exceeding RATE_LIMIT_MAX_REQUESTS per IP", async () => {
  setGenAIClientFactory(() => ({
    interactions: {
      create: async () => ({ output_text: "Oke lur" }),
    },
  }));

  const srv = await startTestServer();
  try {
    for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i += 1) {
      const res = await fetch(`${srv.baseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Forwarded-For": "203.0.113.42",
        },
        body: JSON.stringify({ conversation: [{ role: "user", text: `Ping ${i}` }] }),
      });
      assert.equal(res.status, 200);
    }

    const blocked = await fetch(`${srv.baseUrl}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Forwarded-For": "203.0.113.42",
      },
      body: JSON.stringify({ conversation: [{ role: "user", text: "Ping limit" }] }),
    });
    assert.equal(blocked.status, 429);
  } finally {
    await srv.close();
  }
});

test("Multer upload validation rejects missing files, disallowed MIME types, and oversized files", async () => {
  setGenAIClientFactory(() => ({
    interactions: {
      create: async () => ({ output_text: "Analisis foto sukses lur!" }),
    },
  }));

  const srv = await startTestServer();
  try {
    // 1. Missing file -> 400
    const missingForm = new FormData();
    missingForm.append("prompt", "Ini apa?");
    const resMissing = await fetch(`${srv.baseUrl}/generate-from-image`, {
      method: "POST",
      body: missingForm,
    });
    assert.equal(resMissing.status, 400);

    // 2. Disallowed MIME type on image endpoint -> 400
    const badMimeForm = new FormData();
    badMimeForm.append(
      "image",
      new Blob(["#!/bin/sh\necho bad"], { type: "application/x-sh" }),
      "exploit.sh",
    );
    const resBadMime = await fetch(`${srv.baseUrl}/generate-from-image`, {
      method: "POST",
      body: badMimeForm,
    });
    assert.equal(resBadMime.status, 400);
    const badBody = await resBadMime.json();
    assert.match(badBody.message, /jinis file ora didhukung/i);

    // 3. Disallowed MIME type on document endpoint -> 400
    const badDocForm = new FormData();
    badDocForm.append(
      "document",
      new Blob(["<svg></svg>"], { type: "image/svg+xml" }),
      "vector.svg",
    );
    const resBadDoc = await fetch(`${srv.baseUrl}/generate-from-document`, {
      method: "POST",
      body: badDocForm,
    });
    assert.equal(resBadDoc.status, 400);

    // 4. Disallowed MIME type on audio endpoint -> 400
    const badAudioForm = new FormData();
    badAudioForm.append(
      "audio",
      new Blob(["not audio"], { type: "text/html" }),
      "page.html",
    );
    const resBadAudio = await fetch(`${srv.baseUrl}/generate-from-audio`, {
      method: "POST",
      body: badAudioForm,
    });
    assert.equal(resBadAudio.status, 400);

    // 5. Oversized file (> 4 MB) -> 413
    const hugeBuffer = new Uint8Array(MAX_UPLOAD_BYTES + 1024);
    const hugeForm = new FormData();
    hugeForm.append("image", new Blob([hugeBuffer], { type: "image/jpeg" }), "huge.jpg");
    const resHuge = await fetch(`${srv.baseUrl}/generate-from-image`, {
      method: "POST",
      body: hugeForm,
    });
    assert.equal(resHuge.status, 413);

    // 6. Valid image upload -> 200
    const validForm = new FormData();
    validForm.append(
      "image",
      new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type: "image/jpeg" }),
      "ronde.jpg",
    );
    validForm.append("prompt", "Ini makanan apa?");
    const resValid = await fetch(`${srv.baseUrl}/generate-from-image`, {
      method: "POST",
      body: validForm,
    });
    assert.equal(resValid.status, 200);
    const validBody = await resValid.json();
    assert.match(validBody.result, /sukses/i);
  } finally {
    await srv.close();
  }
});

test("Client helpers: escapeHTML, DESTINATIONS integrity, filterDestinations, and multimodal history turn", () => {
  assert.equal(
    escapeHTML(`<script>alert("xss'&")</script>`),
    "&lt;script&gt;alert(&quot;xss&#39;&amp;&quot;)&lt;/script&gt;",
  );

  assert.equal(DESTINATIONS.length, 9);
  assert.equal(filterDestinations(DESTINATIONS, "alam", "").length, 3);
  assert.equal(filterDestinations(DESTINATIONS, "kuliner", "").length, 3);
  assert.equal(filterDestinations(DESTINATIONS, "underrated", "").length, 3);

  // Combined category + search query filters strictly inside the active category
  const kulinerRonde = filterDestinations(DESTINATIONS, "kuliner", "ronde");
  assert.equal(kulinerRonde.length, 1);
  assert.equal(kulinerRonde[0].id, "wedang-ronde-jago");

  const mismatchCategory = filterDestinations(DESTINATIONS, "alam", "ronde");
  assert.equal(mismatchCategory.length, 0);

  const historyTurn = buildMultimodalHistoryTurn("image", "ronde.jpg", "Ini harga berapa?");
  assert.equal(historyTurn, "[Ngirim file gambar: ronde.jpg] Ini harga berapa?");
});
