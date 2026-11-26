// server/index.js
import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";
import { salatigaSystemInstruction } from "./response.js";

const app = express();

// Explicit memoryStorage ensures zero local filesystem writes (Vercel serverless safe)
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (within Vercel's 4.5 MB body limit)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

const MODEL_CHAIN = [
  process.env.GEMINI_MODEL || "gemini-3.8-flash",
  process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
].filter((model, index, list) => Boolean(model) && list.indexOf(model) === index);

const MAX_HISTORY_TURNS = 10;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const requestLogByIp = new Map();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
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

  // Prevent unbounded memory growth on long-lived processes
  if (requestLogByIp.size > 1000) {
    for (const [key, list] of requestLogByIp.entries()) {
      const fresh = list.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) requestLogByIp.delete(key);
      else requestLogByIp.set(key, fresh);
    }
  }

  next();
}

function isRetryableModelError(error) {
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
    msg.includes("503")
  );
}

async function generateWithFallback({ input, maxOutputTokens = 1536 }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY belum dikonfigurasi di server.");
    err.statusCode = 500;
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });
  let lastError = null;

  for (let i = 0; i < MODEL_CHAIN.length; i += 1) {
    const model = MODEL_CHAIN[i];
    try {
      const generationConfig = { max_output_tokens: maxOutputTokens };
      if (model === "gemini-4-hydrogen") {
        generationConfig.thinking_level = "low";
      }

      const interaction = await ai.interactions.create({
        model,
        input,
        system_instruction: salatigaSystemInstruction,
        store: false,
        generation_config: generationConfig,
      });

      const text = interaction.output_text;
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
      const hasNext = i < MODEL_CHAIN.length - 1;
      if (!hasNext || !isRetryableModelError(error)) {
        break;
      }
      console.warn(`[KulaSalatiga AI] Falling back to "${MODEL_CHAIN[i + 1]}"...`);
    }
  }

  throw lastError || new Error("Semua model Gemini gagal merespons.");
}

// 1. Health Check
app.get("/", (req, res) => {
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
  const { conversation } = req.body;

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
    });

    res.status(200).json({ result: text, model, fallbackUsed });
  } catch (error) {
    console.error("Chat Error:", error);
    const status = error?.statusCode || (isRetryableModelError(error) ? 429 : 500);
    res.status(status).json({
      error: error?.message || "Gagal memproses percakapan dengan AI",
    });
  }
});

// 3. Analisis Gambar (Image)
app.post("/generate-from-image", rateLimitMiddleware, upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "File gambar wajib diunggah!" });
    }

    const { prompt } = req.body;
    const base64Image = req.file.buffer.toString("base64");
    const mimeType = req.file.mimetype || "image/jpeg";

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
    });

    res.status(200).json({ result: text, model, fallbackUsed });
  } catch (error) {
    console.error("Image Analysis Error:", error);
    const status = error?.statusCode || (isRetryableModelError(error) ? 429 : 500);
    res.status(status).json({
      message: error?.message || "Gagal menganalisis gambar",
    });
  }
});

// 4. Analisis Dokumen (PDF/Text)
app.post("/generate-from-document", rateLimitMiddleware, upload.single("document"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "File dokumen wajib diunggah!" });
    }

    const { prompt } = req.body;
    const base64Doc = req.file.buffer.toString("base64");
    let mimeType = req.file.mimetype;
    if (!mimeType || mimeType === "application/octet-stream") {
      mimeType = "application/pdf";
    }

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
    });

    res.status(200).json({ result: text, model, fallbackUsed });
  } catch (error) {
    console.error("Document Analysis Error:", error);
    const status = error?.statusCode || (isRetryableModelError(error) ? 429 : 500);
    res.status(status).json({
      message: error?.message || "Gagal memproses dokumen",
    });
  }
});

// 5. Transkripsi & Analisis Audio (Voice Note / Audio Record)
app.post("/generate-from-audio", rateLimitMiddleware, upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "File audio wajib diunggah!" });
    }

    const { prompt } = req.body;
    const base64Audio = req.file.buffer.toString("base64");
    let mimeType = req.file.mimetype;
    if (!mimeType || mimeType === "application/octet-stream") {
      mimeType = "audio/mp3";
    }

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
    });

    res.status(200).json({ result: text, model, fallbackUsed });
  } catch (error) {
    console.error("Audio Analysis Error:", error);
    const status = error?.statusCode || (isRetryableModelError(error) ? 429 : 500);
    res.status(status).json({
      message: error?.message || "Gagal memproses audio",
    });
  }
});

// Global Multer / Express error handler
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      message: "Ukuran file terlalu besar (maksimal 4 MB). Coba kompres dulu ya lur!",
    });
  }
  console.error("Unhandled Server Error:", err);
  return res.status(500).json({
    error: err?.message || "Terjadi kesalahan internal pada server.",
  });
});

const PORT = process.env.PORT || 3000;
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🌿 Server Sobat Salatiga (${MODEL_CHAIN[0]}) berjalan di http://localhost:${PORT}`);
  });
}

export default app;
