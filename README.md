# Hybrid Text Summarization Berita Bahasa Indonesia (TextRank + IndoSBERT → mT5-base + LoRA)

Repository penelitian dan aplikasi web **Model Hybrid Text Summarization** untuk berita online Bahasa Indonesia menggunakan konfigurasi terbaik **B5 Epoch 5 (`checkpoint-3125`)**.

- **Demo Live:** https://claywowor.tiunima.web.id
- **Tahap 1 (Ekstraktif):** TextRank berbasis representasi semantik IndoSBERT (`firqaaa/indo-sentence-bert-base`) dengan *Soft Personalized PageRank* (`γ = 0.75`, `d = 0.85`, Top-k adaptif `60%`, `min = 3`, `maks = 10` kalimat).
- **Tahap 2 (Abstraktif):** `google/mt5-base` yang di-finetune dengan LoRA (`r = 16`, `α = 32`, Epoch 5, `1.77M` parameter terlatih) pada 23.994 artikel dataset berita Liputan6 (`beam = 4`, `max_length = 128`).

---

## Struktur Repository

```text
.
├── dashboard/                         # Aplikasi web full-stack (produksi)
│   ├── backend/                       # FastAPI AI inference service (TextRank + mT5 LoRA)
│   ├── frontend/                      # Next.js App Router + Tailwind CSS + Prisma ORM
│   ├── model_mt5_lora_b5_epoch5/      # Adapter LoRA B5 Epoch 5 & tokenizer
│   ├── run_dashboard.ps1              # Script menjalankan backend & frontend (Windows)
│   ├── JALANKAN_DASHBOARD.bat         # Launcher cepat Windows
│   └── README.md                      # Panduan detail setup dashboard
└── FINAL_PROJECT/                     # Notebook eksperimen, training, & evaluasi
    ├── PreprocessingLiputan6.ipynb
    ├── Extractive_TextRank_IndoSBERT_B5.ipynb
    ├── TrainingmT5_LoRA_B5_Epoch5_Ready.ipynb
    ├── Evaluasi_Baseline_B5_Epoch5_Ready.ipynb
    ├── uji_ablasi_oracle.py
    └── mt5_lora_b5_output/            # Hasil metrik evaluasi, prediksi, & grafik training
```

---

## Menjalankan Dashboard Secara Lokal

Panduan lengkap tersedia di [`dashboard/README.md`](./dashboard/README.md). Secara ringkas:

1. **Siapkan environment frontend:**
   ```bash
   cd dashboard/frontend
   cp .env.example .env
   # Isi DATABASE_URL PostgreSQL pada file .env
   npm install
   npx prisma db push
   ```
2. **Install dependency backend Python:**
   ```bash
   cd dashboard/backend
   pip install -r requirements.txt
   ```
3. **Jalankan backend & frontend:**
   - Backend FastAPI (`http://127.0.0.1:8000`):
     ```bash
     cd dashboard/backend
     python main.py
     ```
   - Frontend Next.js (`http://localhost:3000`):
     ```bash
     cd dashboard/frontend
     npm run dev
     ```

---

## Catatan Dataset & Base Model

- Dataset mentah **Liputan6** dan bobot dasar **`google/mt5-base`** tidak disertakan langsung di repository karena ukuran file yang besar; base model dan embedder (`firqaaa/indo-sentence-bert-base`) diunduh otomatis dari Hugging Face saat backend pertama kali dijalankan.
