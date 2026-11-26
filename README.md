# 🌿 KulaSalatiga — Digital Heritage & AI Multimodal Travel Companion

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-v24_LTS-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express.js-Backend-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" />
  <img src="https://img.shields.io/badge/Google_Gemini-3.8_Flash_%2B_Fallback-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Google Gemini" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-Modern_UI-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Hacktiv8-AI_Engineering-E53E3E?style=for-the-badge" alt="Hacktiv8" />
</p>

---

## 📌 Ringkasan Proyek

**KulaSalatiga** (Sobat Salatiga AI) adalah platform pemandu wisata cerdas berbasis *Generative AI* yang didesain khusus untuk mengeksplorasi keindahan alam lereng Gunung Merbabu, kekayaan kuliner legendaris, serta *hidden gems* di Kota Salatiga, Jawa Tengah.

Aplikasi ini menggabungkan antarmuka interaktif bertema **Nusantara Vintage Glassmorphism** dengan arsitektur backend multimodal bertenaga **Google GenAI SDK (`@google/genai` Interactions API)** menggunakan **`gemini-3.8-flash`** dan *automatic fallback* ke **`gemini-3.5-flash-lite`** agar tetap stabil pada Free Tier. Pengguna dapat berinteraksi melalui teks (*multi-turn conversation*), mengunggah foto makanan/tempat wisata, dokumen itinerary PDF, maupun rekaman suara (*voice note*).

---

## ✨ Fitur Utama

### 1. 🤖 Pemandu Cerdas & Guardrails Lokal Ketat
* **Persona Sobat Salatiga:** Berbahasa santun, ramah, kasual, serta menyisipkan sapaan lokal khas Jawa secara natural.
* **Domain Guardrails:** AI secara konsisten berfokus pada Kota Salatiga dan sekitarnya (lereng Merbabu, Kopeng, Tingkir, Senjoyo).
* **Token History Slicing & Rate Limiting:** Membatasi riwayat percakapan aktif (10 pesan terakhir) dan menambahkan per-IP rate limiting untuk menjaga stabilitas kuota Free Tier.
* **Resilient Model Fallback:** Otomatis beralih dari `gemini-3.8-flash` ke `gemini-3.5-flash-lite` (dan `gemini-4-hydrogen`) apabila terjadi rate limit (`429`) atau lonjakan trafik sementara.

### 2. 📸 Pipeline Multimodal Lengkap
* **Analisis Foto (`/generate-from-image`):** Mengenali kuliner khas (Ronde Jago, Tumpang Koyor, Gethuk Kethek) atau spot wisata dari foto yang diunggah.
* **Pemrosesan Dokumen (`/generate-from-document`):** Meringkas dokumen rencana perjalanan (PDF) dan menyelaraskannya dengan rekomendasi lokal.
* **Transkripsi & Analisis Audio (`/generate-from-audio`):** Memproses rekaman suara pengguna untuk memberikan rekomendasi wisata secara instan.

### 3. 🎨 UI/UX Interaktif & Sinematik
* **Dual-Mode Antarmuka:** Katalog destinasi (`salatiga.html`) dengan filter kategori + *Floating Chat Widget*, serta halaman percakapan penuh (`chat.html`) untuk eksplorasi multimodal.
* **Natural Response Rendering:** Dukungan `marked.js`, *typewriter effect*, reset sesi, dan *friendly error recovery*.

---

## 🛠️ Tech Stack

| Lapisan | Teknologi / Library | Fungsi Utama |
| :--- | :--- | :--- |
| **Frontend** | HTML5, Tailwind CSS, Marked.js, Vanilla JS | UI responsif mobile, state history, dan async multimodal upload |
| **Backend** | Node.js, Express.js 5, Multer (`memoryStorage`) | Server REST API stateless (kompatibel Vercel Serverless) & upload in-memory |
| **AI Integration** | `@google/genai` (Interactions API) | Konektor resmi Google Gemini API |
| | `gemini-3.8-flash` (+ `gemini-3.5-flash-lite` fallback) | Model multimodal utama dengan fallback otomatis |

---

## 🚀 Panduan Menjalankan Proyek Secara Lokal

1. Clone repository:
   ```bash
   git clone https://github.com/RanggaIkan/KulaSalatiga.git
   cd KulaSalatiga/server
   npm install
   ```
2. Salin konfigurasi environment dan isi API key dari [Google AI Studio](https://aistudio.google.com/apikey):
   ```bash
   cp .env.example .env
   ```
3. Jalankan backend:
   ```bash
   node index.js
   # 🌿 Server Sobat Salatiga (gemini-3.8-flash) berjalan di http://localhost:3000
   ```

---

## 📡 Dokumentasi Endpoint REST API

| Endpoint | Method | Tipe Konten | Payload / Body | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | `application/json` | - | Health-check & konfigurasi model aktif |
| `/api/chat` | `POST` | `application/json` | `{ "conversation": [...] }` | Percakapan teks dinamis multi-turn |
| `/generate-from-image` | `POST` | `multipart/form-data` | `image` (File ≤ 4MB), `prompt` | Analisis foto kuliner/tempat wisata |
| `/generate-from-document` | `POST` | `multipart/form-data` | `document` (PDF ≤ 4MB), `prompt` | Ekstraksi & ringkasan dokumen itinerary |
| `/generate-from-audio` | `POST` | `multipart/form-data` | `audio` (MP3/WAV ≤ 4MB), `prompt` | Transkrip suara & tanya jawab wisata |

---

## 👨‍💻 Pengembang

* **Rangga Wikan Raditya** — AI Engineering & Fullstack Integration Program (**Hacktiv8**, 2026)
