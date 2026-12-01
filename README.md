# 🌿 KulaSalatiga — Digital Heritage & AI Multimodal Travel Companion

<p align="center">
  <a href="https://github.com/RanggaIkan/KulaSalatiga/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/RanggaIkan/KulaSalatiga/ci.yml?branch=main&style=for-the-badge&label=CI" alt="CI Status" />
  </a>
  <img src="https://img.shields.io/badge/Node.js-v24_LTS-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express.js-5-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" />
  <img src="https://img.shields.io/badge/Google_Gemini-3.8_Flash_%2B_Fallback-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Google Gemini" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-Nusantara_UI-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
</p>

---

## 📌 Ringkasan Proyek

**KulaSalatiga** (Sobat Salatiga AI) adalah platform pemandu wisata cerdas berbasis *Generative AI* untuk mengeksplorasi keindahan alam lereng Gunung Merbabu, kuliner legendaris, serta *hidden gems* di Kota Salatiga, Jawa Tengah — dibalut dalam identitas visual **Nusantara Vintage Glassmorphism**.

Backend dibangun dengan **Express.js 5** + **Google GenAI SDK (`@google/genai` Interactions API)** menggunakan model utama **`gemini-3.8-flash`** dengan *automatic fallback* ke **`gemini-3.5-flash-lite`** dan **`gemini-4-hydrogen`**.

---

## ✨ Fitur Utama & Ruang Lingkup

### 1. 🤖 Pemandu Lokal Berbasis Pengetahuan Terkurasi
* **Persona Sobat Salatiga:** Bahasa Indonesia kasual berpadu sapaan *Basa Jawa* hangat (*Sugeng Rawuh*, *Monggo Pinarak*, *Sekedhap nggih*, *Lur*, *Coba Maneh*, *Mandheg*).
* **Guardrails Fokus Salatiga:** Menjawab seputar wisata alam, kuliner, dan *hidden gems* Salatiga serta lereng Merbabu/Kopeng/Tingkir/Senjoyo.
* **Konteks Multi-Turn & Multimodal:** Menyimpan riwayat teks (maksimal 10 turn terakhir) serta menyertakan ringkasan unggahan gambar/PDF/audio ke dalam riwayat percakapan agar pertanyaan lanjutan tetap nyambung.

### 2. 📸 Pipeline Multimodal (Teks, Foto, Dokumen, Audio)
* **`/api/chat`:** Percakapan teks multi-turn.
* **`/generate-from-image`:** Analisis foto kuliner atau tempat wisata (`JPG`, `PNG`, `WEBP`, `GIF`, maks 4 MB).
* **`/generate-from-document`:** Ringkasan dokumen itinerary (`PDF`, `TXT`, maks 4 MB).
* **`/generate-from-audio`:** Transkripsi dan tanya jawab dari rekaman suara (`MP3`, `WAV`, `OGG`, `WEBM`, `M4A`, maks 4 MB).

### 3. 🛡️ Keamanan, Reliabilitas & UX Mobile
* **Sanitasi XSS:** Output Markdown dibersihkan menggunakan **DOMPurify** sebelum dirender, nama file di-escape, dan tidak ada inline `onclick`/`onkeyup` handler.
* **Perlindungan Backend:** `trust proxy` untuk IP akurat di belakang Vercel, CORS berbasis `ALLOWED_ORIGINS`, validasi MIME ketat per-endpoint di Multer, per-IP rate limiting (20 req/menit), timeout guard `AbortController`, dan tombol **Mandheg** di sisi klien untuk membatalkan request yang sedang berjalan.
* **Katalog Interaktif & Modal Detail:** 9 destinasi terkurasi dalam `client/destinations.js` dengan sinkronisasi filter kategori + pencarian instan, *empty state*, modal detail lengkap (*Jam Buka*, *Rega/Tiket*, *Wektu Paling Apik*, *Google Maps*), dan responsif penuh di layar mobile `390px`.

---

## ⚡ Optimasi Media & Performa

Semua aset video dan foto destinasi dikompresi agar hemat kuota dan cepat dimuat di perangkat mobile, dilengkapi **Network & Motion-Aware Video Loading** (`saveData`, koneksi `2g`/`slow-2g`, atau `prefers-reduced-motion: reduce` otomatis menampilkan poster WebP ringan tanpa mengunduh video).

Perintah `ffmpeg` yang digunakan untuk mengompresi video dan membuat poster:

```bash
# Ekstrak poster WebP ringan (maks lebar 1280px)
ffmpeg -y -ss 0.5 -i client/background.mp4 -vframes 1 -vf "scale='min(1280,iw)':-2" -c:v libwebp -quality 78 client/background-poster.webp
ffmpeg -y -ss 0.5 -i client/pawon.mp4 -vframes 1 -vf "scale='min(1280,iw)':-2" -c:v libwebp -quality 78 client/pawon-poster.webp

# Kompres video MP4 (tanpa audio, 720p max, CRF 28, faststart streaming)
ffmpeg -y -i input.mp4 -an -vf "scale='min(1280,iw)':-2" -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart output.mp4
```

---

## 🛠️ Tech Stack

| Lapisan | Teknologi / Library | Fungsi Utama |
| :--- | :--- | :--- |
| **Frontend** | HTML5, Tailwind CSS, Marked.js, DOMPurify, ES Modules | Katalog interaktif, modal detail, dan chat multimodal aman |
| **Backend** | Node.js 24, Express 5, Multer (`memoryStorage`), CORS | API stateless (Vercel serverless compatible) & validasi upload |
| **AI SDK** | `@google/genai` (Interactions API) | `gemini-3.8-flash` dengan fallback otomatis & timeout guard |
| **Quality & CI** | `node --test`, `node --check`, GitHub Actions | Linting sintaks, cek aset/keamanan, dan automated testing |

---

## 🚀 Menjalankan Secara Lokal

1. **Install dependencies:**
   ```bash
   npm --prefix server install
   ```
2. **Konfigurasi environment:**
   Salin `server/.env.example` menjadi `server/.env` dan isi `GEMINI_API_KEY` dari Google AI Studio.
   ```bash
   cp server/.env.example server/.env
   ```
   Variabel penting di `server/.env`:
   - `GEMINI_API_KEY` *(wajib)* — API key Google AI Studio (hanya di server).
   - `GEMINI_MODEL` *(opsional)* — Default `gemini-3.8-flash`.
   - `GEMINI_FALLBACK_MODEL` *(opsional)* — Default `gemini-3.5-flash-lite`.
   - `GEMINI_TIMEOUT_MS` *(opsional)* — Batas waktu request AI dalam ms (default `25000`).
   - `ALLOWED_ORIGINS` *(opsional)* — Daftar origin CORS dipisah koma.
   - `PORT` *(opsional)* — Default `3000`.
3. **Jalankan server + frontend statis:**
   ```bash
   npm start
   # 🌿 Server Sobat Salatiga (gemini-3.8-flash) berjalan di http://localhost:3000
   ```
4. **Jalankan lint & automated tests:**
   ```bash
   npm run lint
   npm test
   ```

---

## 📡 Dokumentasi Endpoint REST API

| Endpoint | Method | Tipe Konten | Payload / Body | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | `application/json` | - | Health-check & konfigurasi model aktif |
| `/api/chat` | `POST` | `application/json` | `{ "conversation": [...] }` | Percakapan teks multi-turn (slice 10 turn terakhir) |
| `/generate-from-image` | `POST` | `multipart/form-data` | `image` (JPG/PNG/WEBP/GIF ≤ 4MB), `prompt` | Analisis foto kuliner/wisata Salatiga |
| `/generate-from-document` | `POST` | `multipart/form-data` | `document` (PDF/TXT ≤ 4MB), `prompt` | Ringkasan dokumen itinerary |
| `/generate-from-audio` | `POST` | `multipart/form-data` | `audio` (MP3/WAV/OGG/WEBM/M4A ≤ 4MB), `prompt` | Transkrip suara & tanya jawab wisata |

---

## 👨‍💻 Pengembang

* **Rangga Wikan Raditya** — AI Engineering & Fullstack Integration Program (**Hacktiv8**, 2026)
