// server/index.js
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { salatigaSystemInstruction } from "./response.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from working directory or server/.env when started from repo root
dotenv.config({ quiet: true });
dotenv.config({ path: path.join(__dirname, ".env"), quiet: true });

const app = express();
app.set("trust proxy", 1);

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (within Vercel's 4.5 MB body limit)
export const MAX_HISTORY_TURNS = 10;
export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 20;

export const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const ALLOWED_DOCUMENT_MIMES = new Set([
  "application/pdf",
  "text/plain",
]);

export const ALLOWED_AUDIO_MIMES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/ogg",
  "audio/webm",
  "audio/mp4",
  "audio/x-m4a",
]);

export const MODEL_CHAIN = [
  process.env.GEMINI_MODEL || "gemini-3.8-flash",
  process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
].filter((model, index, list) => Boolean(model) && list.indexOf(model) === index);

let geminiTimeoutMs = Math.max(1000, Number(process.env.GEMINI_TIMEOUT_MS) || 25_000);
let genAIClientFactory = ({ apiKey }) => new GoogleGenAI({ apiKey });
const requestLogByIp = new Map();

export function resetRateLimiter() {
  requestLogByIp.clear();
}

export function setGenAIClientFactory(factory) {
  genAIClientFactory = factory;
}

export function setGeminiTimeoutMs(ms) {
  geminiTimeoutMs = Math.max(50, Number(ms) || 25_000);
}

function createMimeError(allowedLabel) {
  const err = new Error(
    `Nyuwun sewu lur, jinis file ora didhukung. Monggo unggah format ${allowedLabel} nggih!`,
  );
  err.statusCode = 400;
  err.code = "UNSUPPORTED_FILE_TYPE";
  return err;
}

function createUploadMiddleware(allowedMimes, allowedLabel) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_UPLOAD_BYTES },
    fileFilter: (req, file, cb) => {
      const mime = String(file?.mimetype || "").toLowerCase();
      if (allowedMimes.has(mime)) {
        return cb(null, true);
      }
      return cb(createMimeError(allowedLabel));
    },
  });
}

const uploadImage = createUploadMiddleware(
  ALLOWED_IMAGE_MIMES,
  "gambar (JPG, PNG, WEBP, utawa GIF)",
);
const uploadDocument = createUploadMiddleware(
  ALLOWED_DOCUMENT_MIMES,
  "dokumen (PDF utawa TXT)",
);
const uploadAudio = createUploadMiddleware(
  ALLOWED_AUDIO_MIMES,
  "audio (MP3, WAV, OGG, WEBM, utawa M4A)",
);

function parseAllowedOrigins() {
  const raw = process.env.ALLOWED_ORIGINS?.trim();
  if (!raw) return null;
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function isOriginAllowed(origin) {
  if (!origin) return true;
  const configured = parseAllowedOrigins();
  if (configured) {
    return configured.includes("*") || configured.includes(origin);
  }
  if (origin === "https://kula-salatiga.vercel.app") {
    return true;
  }
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      const err = new Error("Origin ora diijinake dening kebijakan CORS server.");
      err.statusCode = 403;
      err.code = "CORS_ORIGIN_FORBIDDEN";
      return callback(err);
    },
  }),
);
app.use(express.json({ limit: "1mb" }));

function getClientIp(req) {
  if (req.ip) return req.ip;
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function rateLimitMiddleware(req, res, next) {
  const ip = getClientIp(req);
  const now = Date.now();
  const timestamps = (requestLogByIp.get(ip) || []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS,
  );

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    return res.status(429).json({
      error: "429: Kuota request lagi padat lur, tunggu sebentar lalu coba lagi ya!",
    });
  }

  timestamps.push(now);
  requestLogByIp.set(ip, timestamps);

  if (requestLogByIp.size > 1000) {
    for (const [key, list] of requestLogByIp.entries()) {
      const fresh = list.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) requestLogByIp.delete(key);
      else requestLogByIp.set(key, fresh);
    }
  }

  next();
}

function isTimeoutError(error) {
  const name = String(error?.name || "").toLowerCase();
  const code = String(error?.code || "").toLowerCase();
  const msg = String(error?.message || "").toLowerCase();
  return (
    name === "aborterror" ||
    name === "requesttimeouterror" ||
    code === "etimedout" ||
    code === "gemini_timeout" ||
    msg.includes("timed out") ||
    msg.includes("timeout")
  );
}

function isRetryableModelError(error) {
  if (error?.code === "CLIENT_ABORTED") {
    return false;
  }
  if (isTimeoutError(error)) {
    return true;
  }
  const status = error?.status ?? error?.statusCode ?? error?.code;
  if ([429, 500, 502, 503, 504].includes(Number(status))) {
    return true;
  }
  const msg = String(error?.message || "").toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("resource_exhausted") ||
    msg.includes("overloaded") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("503")
  );
}

function runWithAbortAndTimeout(callFactory, signal, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false;

    const onAbort = () => {
      if (settled) return;
      settled = true;
      const reason = signal.reason;
      if (reason instanceof Error) {
        reject(reason);
      } else {
        const err = new Error(
          "Sekedhap nggih lur, respon AI kesuwen (timeout). Coba maneh sedhela ya!",
        );
        err.statusCode = 504;
        err.code = "GEMINI_TIMEOUT";
        reject(err);
      }
    };

    if (signal.aborted) {
      onAbort();
      return;
    }

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      const err = new Error(
        "Sekedhap nggih lur, respon AI kesuwen (timeout). Coba maneh sedhela ya!",
      );
      err.statusCode = 504;
      err.code = "GEMINI_TIMEOUT";
      reject(err);
    }, timeoutMs);

    signal.addEventListener("abort", onAbort, { once: true });

    Promise.resolve()
      .then(() => callFactory())
      .then(
        (value) => {
          clearTimeout(timer);
          signal.removeEventListener("abort", onAbort);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          signal.removeEventListener("abort", onAbort);
          if (!settled) {
            settled = true;
            reject(err);
          }
        },
      );
  });
}

async function generateWithFallback({ input, maxOutputTokens = 1536, req }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY belum dikonfigurasi di server.");
    err.statusCode = 500;
    throw err;
  }

  const ai = genAIClientFactory({ apiKey });
  let lastError = null;
  const deadline = Date.now() + geminiTimeoutMs;

  for (let i = 0; i < MODEL_CHAIN.length; i += 1) {
    const model = MODEL_CHAIN[i];
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      break;
    }

    const hasNext = i < MODEL_CHAIN.length - 1;
    const attemptTimeoutMs = hasNext
      ? Math.max(15, Math.min(remainingMs, Math.floor(geminiTimeoutMs * 0.55)))
      : remainingMs;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      const timeoutErr = new Error(
        "Sekedhap nggih lur, respon AI kesuwen (timeout). Coba maneh sedhela ya!",
      );
      timeoutErr.statusCode = 504;
      timeoutErr.code = "GEMINI_TIMEOUT";
      controller.abort(timeoutErr);
    }, attemptTimeoutMs);

    const onRequestClose = () => {
      if (req && !req.complete) {
        const abortErr = new Error("Permintaan dibatalake dening pangguna.");
        abortErr.statusCode = 499;
        abortErr.code = "CLIENT_ABORTED";
        controller.abort(abortErr);
      }
    };

    if (req) {
      req.on("aborted", onRequestClose);
    }

    try {
      const generationConfig = { max_output_tokens: maxOutputTokens };
      if (model === "gemini-4-hydrogen") {
        generationConfig.thinking_level = "low";
      }

      const interaction = await runWithAbortAndTimeout(
        () =>
          ai.interactions.create(
            {
              model,
              input,
              system_instruction: salatigaSystemInstruction,
              store: false,
              generation_config: generationConfig,
            },
            {
              signal: controller.signal,
              timeout_ms: attemptTimeoutMs,
              retries: { strategy: "none" },
            },
          ),
        controller.signal,
        attemptTimeoutMs,
      );

      const text = interaction?.output_text;
      if (!text) {
        throw new Error(`Empty response returned by model ${model}`);
      }

      return {
        text,
        model,
        fallbackUsed: i > 0,
      };
    } catch (error) {
      lastError = error;
      console.error(`[KulaSalatiga AI] Model "${model}" failed:`, error?.message || error);
      if (!hasNext || !isRetryableModelError(error)) {
        break;
      }
      console.warn(`[KulaSalatiga AI] Falling back to "${MODEL_CHAIN[i + 1]}"...`);
    } finally {
      clearTimeout(timeoutId);
      if (req) {
        req.off("aborted", onRequestClose);
      }
    }
  }

  throw lastError || new Error("Semua model Gemini gagal merespons.");
}

function sendErrorResponse(res, error, fallbackMessage, useMessageKey = false) {
  const status =
    error?.statusCode ||
    (isTimeoutError(error) ? 504 : isRetryableModelError(error) ? 429 : 500);
  const text =
    status === 504
      ? "Sekedhap nggih lur, respon AI kesuwen (timeout). Coba maneh sedhela ya!"
      : error?.message || fallbackMessage;

  if (useMessageKey) {
    return res.status(status).json({ message: text, error: text });
  }
  return res.status(status).json({ error: text });
}

// 1. Health Check
app.get("/api", (req, res) => {
  res.send("🌿 Server Sobat Salatiga AI (Gemini 3.8 Flash) Siap Berjalan!");
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    primaryModel: MODEL_CHAIN[0],
    fallbackModels: MODEL_CHAIN.slice(1),
  });
});

// 2. Chatbot Endpoint (Stateless Multi-Turn with History Slicing)
app.post("/api/chat", rateLimitMiddleware, async (req, res) => {
  const { conversation } = req.body || {};

  try {
    if (!Array.isArray(conversation) || conversation.length === 0) {
      return res.status(400).json({ error: "Conversation must be a non-empty array" });
    }

    const recentMessages = conversation.slice(-MAX_HISTORY_TURNS);
    const steps = recentMessages
      .filter((msg) => msg && typeof msg.text === "string" && msg.text.trim() !== "")
      .map(({ role, text }) => ({
        type: role === "user" ? "user_input" : "model_output",
        content: [{ type: "text", text: text.trim().slice(0, 3000) }],
      }));

    if (steps.length === 0) {
      return res.status(400).json({ error: "Pesan tidak boleh kosong." });
    }

    const { text, model, fallbackUsed } = await generateWithFallback({
      input: steps,
      maxOutputTokens: 1536,
      req,
    });

    res.status(200).json({ result: text, model, fallbackUsed });
  } catch (error) {
    console.error("Chat Error:", error);
    sendErrorResponse(res, error, "Gagal memproses percakapan dengan AI");
  }
});

// 3. Analisis Gambar (Image)
app.post(
  "/generate-from-image",
  rateLimitMiddleware,
  uploadImage.single("image"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "File gambar wajib diunggah!",
          error: "File gambar wajib diunggah!",
        });
      }

      const { prompt } = req.body || {};
      const base64Image = req.file.buffer.toString("base64");
      const mimeType = req.file.mimetype;

      const { text, model, fallbackUsed } = await generateWithFallback({
        input: [
          {
            type: "text",
            text:
              prompt?.trim() ||
              "Tolong jelaskan tempat wisata atau kuliner pada gambar ini, kaitkan dengan rekomendasi terbaik di Kota Salatiga!",
          },
          {
            type: "image",
            data: base64Image,
            mime_type: mimeType,
          },
        ],
        maxOutputTokens: 1536,
        req,
      });

      res.status(200).json({ result: text, model, fallbackUsed });
    } catch (error) {
      console.error("Image Analysis Error:", error);
      sendErrorResponse(res, error, "Gagal menganalisis gambar", true);
    }
  },
);

// 4. Analisis Dokumen (PDF/Text)
app.post(
  "/generate-from-document",
  rateLimitMiddleware,
  uploadDocument.single("document"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "File dokumen wajib diunggah!",
          error: "File dokumen wajib diunggah!",
        });
      }

      const { prompt } = req.body || {};
      const base64Doc = req.file.buffer.toString("base64");
      const mimeType = req.file.mimetype;

      const { text, model, fallbackUsed } = await generateWithFallback({
        input: [
          {
            type: "text",
            text:
              prompt?.trim() ||
              "Tolong ringkas dokumen ini dan beri rekomendasi atau catatan penting terkait wisata/kuliner Salatiga.",
          },
          {
            type: "document",
            data: base64Doc,
            mime_type: mimeType,
          },
        ],
        maxOutputTokens: 1536,
        req,
      });

      res.status(200).json({ result: text, model, fallbackUsed });
    } catch (error) {
      console.error("Document Analysis Error:", error);
      sendErrorResponse(res, error, "Gagal memproses dokumen", true);
    }
  },
);

// 5. Transkripsi & Analisis Audio (Voice Note / Audio Record)
app.post(
  "/generate-from-audio",
  rateLimitMiddleware,
  uploadAudio.single("audio"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "File audio wajib diunggah!",
          error: "File audio wajib diunggah!",
        });
      }

      const { prompt } = req.body || {};
      const base64Audio = req.file.buffer.toString("base64");
      const mimeType = req.file.mimetype;

      const { text, model, fallbackUsed } = await generateWithFallback({
        input: [
          {
            type: "text",
            text:
              prompt?.trim() ||
              "Dengarkan rekaman audio ini. Buatkan transkrip singkat lalu jawab pertanyaan/keinginan liburan pengguna di Kota Salatiga sesuai panduanmu!",
          },
          {
            type: "audio",
            data: base64Audio,
            mime_type: mimeType,
          },
        ],
        maxOutputTokens: 1536,
        req,
      });

      res.status(200).json({ result: text, model, fallbackUsed });
    } catch (error) {
      console.error("Audio Analysis Error:", error);
      sendErrorResponse(res, error, "Gagal memproses audio", true);
    }
  },
);

// Serve static frontend locally (mirrors Vercel's client/** static routing)
if (!process.env.VERCEL) {
  app.use(express.static(path.resolve(__dirname, "../client")));
} else {
  app.get("/", (req, res) => {
    res.send("🌿 Server Sobat Salatiga AI (Gemini 3.8 Flash) Siap Berjalan!");
  });
}

// Global Multer / Express error handler
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      const msg = "Ukuran file terlalu besar (maksimal 4 MB). Coba kompres dulu ya lur!";
      return res.status(413).json({ message: msg, error: msg });
    }
    const msg = `Gagal memproses unggahan file: ${err.message}`;
    return res.status(400).json({ message: msg, error: msg });
  }
  if (err?.code === "UNSUPPORTED_FILE_TYPE" || err?.code === "CORS_ORIGIN_FORBIDDEN") {
    return res.status(err.statusCode || 400).json({
      message: err.message,
      error: err.message,
    });
  }
  console.error("Unhandled Server Error:", err);
  const status = err?.statusCode || 500;
  const msg = err?.message || "Terjadi kesalahan internal pada server.";
  return res.status(status).json({ error: msg, message: msg });
});

const PORT = process.env.PORT || 3000;
const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (!process.env.VERCEL && isEntrypoint) {
  app.listen(PORT, () => {
    console.log(`🌿 Server Sobat Salatiga (${MODEL_CHAIN[0]}) berjalan di http://localhost:${PORT}`);
  });
}

export default app;
