# 📰 Dashboard Hybrid Text Summarization (mT5 + TextRank)

Website & Dashboard Peringkasan Berita Otomatis Bahasa Indonesia berbasis Model Hybrid:
- **Tahap 1 (Ekstraktif)**: TextRank berbasis representasi semantik IndoSBERT (`firqaaa/indo-sentence-bert-base`) dengan *Soft Personalized PageRank* (γ = 0,75, rasio 60%, min 3, maks 10 kalimat).
- **Tahap 2 (Abstraktif)**: mT5-base (`google/mt5-base`) yang di-finetune menggunakan LoRA (*Low-Rank Adaptation*, B5 Epoch 5 / `checkpoint-3125`) pada 23.994 artikel dataset berita Liputan6.

---

## 🏗️ Arsitektur Teknologi

- **Frontend**: Next.js 15 (App Router, React, Lucide Icons)
- **Styling**: Tailwind CSS v3 (Modern Dark Theme, Glassmorphism, Micro-animations)
- **Database**: PostgreSQL (Cloud-ready: Neon.tech / Supabase / Local) via **Prisma ORM**
- **AI Backend**: FastAPI (Python 3.12, PyTorch, Transformers, PEFT)

---

## ⚡ Panduan Menjalankan Aplikasi

### 1. Menyiapkan Database PostgreSQL (Gratis via Neon.tech)
1. Buka [neon.tech](https://neon.tech) (atau Supabase) dan daftar akun gratis.
2. Buat database baru (pilih region terdekat: `Singapore` / `ap-southeast-1`).
3. Salin **Connection String** yang diberikan (berformat `postgresql://...`).
4. Buka file `dashboard/frontend/.env` dan paste connection string tersebut:
   ```env
   DATABASE_URL="postgresql://neondb_owner:password@ep-xyz.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
   FASTAPI_URL="http://127.0.0.1:8000"
   ```
5. Sinkronkan tabel database ke PostgreSQL:
   ```bash
   cd dashboard/frontend
   npx prisma db push
   ```

*(Catatan: Jika Anda belum sempat memasang PostgreSQL, aplikasi tetap dapat digunakan untuk meringkas teks secara normal!)*

---

### 2. Menjalankan Dashboard Sekaligus (Cara Termudah)

Cukup klik kanan file `run_dashboard.ps1` dan pilih **Run with PowerShell**, atau jalankan di terminal:

```powershell
cd "d:\Semester 8\PROJECT SKRPSI\dashboard"
.\run_dashboard.ps1
```

Script ini akan otomatis:
1. Menjalankan backend AI FastAPI pada `http://127.0.0.1:8000`
2. Menjalankan frontend Next.js pada `http://localhost:3000`

---

### 3. Menjalankan Secara Manual (2 Terminal)

#### Terminal 1 — Backend AI (FastAPI):
```powershell
cd "d:\Semester 8\PROJECT SKRPSI\dashboard\backend"
python main.py
```
*API docs interaktif dapat diakses di: `http://127.0.0.1:8000/docs`*

#### Terminal 2 — Frontend (Next.js):
```powershell
cd "d:\Semester 8\PROJECT SKRPSI\dashboard\frontend"
npm run dev
```
*Buka browser di: `http://localhost:3000`*

---

## 📋 Fitur Utama
1. **Input Teks & URL Scraper**: Paste teks berita atau masukkan tautan URL dari 20+ portal media Indonesia (Kompas, Detik, Liputan6, CNN, Tempo, dll.).
2. **Visualizer 3-Tahap**:
   - *Tahap 0: Preprocessing* (pembersihan noise, segmentasi kalimat EYD).
   - *Tahap 1: Ekstraktif* (highlight kalimat representatif & skor graf PageRank).
   - *Tahap 2: Abstraktif* (generasi ringkasan akhir berbasis sequence-to-sequence).
3. **Kartu Statistik Kompresi**: Rasio reduksi kata (%), waktu eksekusi CPU per tahap, dan rasio kalimat terseleksi.
4. **Riwayat PostgreSQL**: Setiap ringkasan tersimpan otomatis dan dapat dilihat kembali lengkap dengan perbandingan teks sumber.
