# ==============================================================================
# SKRIP UJI ABLASI TAHAP EKSTRAKTIF (TEXTRANK + INDOSBERT)
# Mengukur Oracle Recall, Extractive ROUGE, Panjang Token mT5 (<512),
# dan Uji Ketahanan Dashboard (Non-Piramida Terbalik)
# Durasi eksekusi di Kaggle GPU T4: ~1-2 menit (cukup 1 sel!)
# ==============================================================================

import os
import time
import warnings
from pathlib import Path
from typing import List, Dict

import numpy as np
import pandas as pd
import networkx as nx
import torch
from tqdm.auto import tqdm
from sklearn.metrics.pairwise import cosine_similarity

warnings.filterwarnings("ignore")

# Install paket jika belum ada di sesi baru
try:
    from sentence_transformers import SentenceTransformer
    from rouge_score import rouge_scorer
    from transformers import AutoTokenizer
except ImportError:
    os.system('pip install -q "sentence-transformers>=2.2.0" "rouge-score" "transformers>=4.38.0" "sentencepiece" "pyarrow>=15"')
    from sentence_transformers import SentenceTransformer
    from rouge_score import rouge_scorer
    from transformers import AutoTokenizer

# ------------------------------------------------------------------------------
# 1. CARI DATASET PARQUET (mendukung output Notebook 1 maupun Notebook 2)
# ------------------------------------------------------------------------------
SPLIT_TO_EVAL = "test"  # bisa diganti "validation" jika ingin di data validasi
INDOSBERT_MODEL_NAME = "firqaaa/indo-sentence-bert-base"
MT5_MODEL_NAME = "google/mt5-base"
DAMPING_FACTOR = 0.85
MAX_INPUT_LENGTH = 512

search_roots = [Path("/kaggle/input"), Path("/kaggle/working"), Path("."), Path("..")]
parquet_path = None
for root in search_roots:
    if root.exists():
        cands = sorted(root.rglob(f"*{SPLIT_TO_EVAL}*.parquet"))
        if cands:
            parquet_path = cands[0]
            break

if parquet_path is None:
    raise FileNotFoundError("File parquet tidak ditemukan! Pastikan output Notebook 1 atau Notebook 2 sudah di-attach di Input.")

print(f"Memuat dataset dari: {parquet_path}")
df = pd.read_parquet(parquet_path)
print(f"Total artikel ({SPLIT_TO_EVAL}): {len(df):,}")

def as_list(x):
    return x.tolist() if isinstance(x, np.ndarray) else list(x)

sentences_list = [as_list(s) for s in df["article_sentences"]]
oracles_list = [set(as_list(o)) for o in df["oracle_indices"]]
targets_list = [str(t) for t in df["target_text"]]

# ------------------------------------------------------------------------------
# 2. HITUNG TOKEN PER KALIMAT (mT5 SentencePiece) & EMBEDDING INDOSBERT SEKALI SAJA
# ------------------------------------------------------------------------------
print("\n[1/3] Memuat tokenizer mT5 & menghitung panjang token setiap kalimat...")
tokenizer = AutoTokenizer.from_pretrained(MT5_MODEL_NAME, legacy=True)

flat_sentences = [s for sents in sentences_list for s in sents]
flat_token_lens = [len(ids) for ids in tokenizer(flat_sentences, truncation=False, add_special_tokens=False)["input_ids"]]

sent_token_lens = []
cursor = 0
for sents in sentences_list:
    k = len(sents)
    sent_token_lens.append(flat_token_lens[cursor : cursor + k])
    cursor += k

device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"\n[2/3] Menghitung embedding IndoSBERT untuk {len(flat_sentences):,} kalimat di {device.upper()} (1x proses batch)...")
t0 = time.time()
sbert = SentenceTransformer(INDOSBERT_MODEL_NAME, device=device)
flat_embeddings = sbert.encode(
    flat_sentences,
    batch_size=256 if device == "cuda" else 64,
    show_progress_bar=True,
    convert_to_numpy=True,
)

# Susun kembali per artikel dan hitung PageRank dasar + Personalized PageRank
article_graphs = []
cursor = 0
print("\nMenghitung matriks kemiripan & skor sentralitas graf per artikel...")
for sents in tqdm(sentences_list, desc="Precomputing Graphs"):
    n = len(sents)
    emb = flat_embeddings[cursor : cursor + n]
    cursor += n

    if n <= 1:
        article_graphs.append({
            "n": n,
            "pr_uniform": np.ones(n),
            "pr_ppr_05": np.ones(n),
            "pr_ppr_075": np.ones(n),
        })
        continue

    sim = cosine_similarity(emb)
    np.fill_diagonal(sim, 0)
    sim = np.maximum(sim, 0)
    G = nx.from_numpy_array(sim)

    # (a) PageRank Standar (Uniform / Tanpa Lead Bias)
    try:
        pr_u = nx.pagerank(G, alpha=DAMPING_FACTOR, max_iter=100, tol=1e-6)
        pr_uniform = np.array([pr_u[i] for i in range(n)])
    except Exception:
        pr_uniform = np.ones(n) / n

    # (b) Soft Personalized PageRank (gamma = 0.5 -> peluruhan sangat halus 1/sqrt(i+1))
    p_05 = {i: 1.0 / ((i + 1) ** 0.5) for i in range(n)}
    try:
        pr_p05 = nx.pagerank(G, alpha=DAMPING_FACTOR, personalization=p_05, max_iter=100, tol=1e-6)
        pr_ppr_05 = np.array([pr_p05[i] for i in range(n)])
    except Exception:
        pr_ppr_05 = pr_uniform.copy()

    # (c) Soft Personalized PageRank (gamma = 0.75 -> peluruhan moderat 1/(i+1)^0.75)
    p_075 = {i: 1.0 / ((i + 1) ** 0.75) for i in range(n)}
    try:
        pr_p075 = nx.pagerank(G, alpha=DAMPING_FACTOR, personalization=p_075, max_iter=100, tol=1e-6)
        pr_ppr_075 = np.array([pr_p075[i] for i in range(n)])
    except Exception:
        pr_ppr_075 = pr_uniform.copy()

    article_graphs.append({
        "n": n,
        "pr_uniform": pr_uniform,
        "pr_ppr_05": pr_ppr_05,
        "pr_ppr_075": pr_ppr_075,
    })

print(f"Precomputation selesai dalam {time.time() - t0:.1f} detik.")

# ------------------------------------------------------------------------------
# 3. FUNGSI SELEKSI & EVALUASI KONFIGURASI ABLASI
# ------------------------------------------------------------------------------
scorer = rouge_scorer.RougeScorer(["rouge1", "rouge2", "rougeL"], use_stemmer=False)

def get_scores(g: dict, mode: str, beta: float = 0.0) -> np.ndarray:
    n = g["n"]
    if n <= 1:
        return np.ones(n)
    if mode == "uniform":
        return g["pr_uniform"]
    elif mode == "ppr_05":
        return g["pr_ppr_05"]
    elif mode == "ppr_075":
        return g["pr_ppr_075"]
    elif mode == "soft_convex":
        # Normalisasi min-max skor PageRank IndoSBERT ke [0, 1]
        pr = g["pr_uniform"]
        pr_min, pr_max = pr.min(), pr.max()
        pr_norm = (pr - pr_min) / (pr_max - pr_min) if pr_max > pr_min else np.ones(n)
        # Prior posisi halus: 1 / (i + 1)^0.6
        pos_prior = np.array([1.0 / ((i + 1) ** 0.6) for i in range(n)])
        return (1.0 - beta) * pr_norm + beta * pos_prior
    else:
        raise ValueError(f"Mode tidak dikenal: {mode}")

# Daftar kandidat konfigurasi yang diuji
CANDIDATES = [
    # --- KELOMPOK A: MURNI SEMANTIK INDOSBERT (TANPA LEAD BIAS) ---
    {"label": "A1. Tanpa Bias (30%, min=2, max=5) [LAMA]", "mode": "uniform", "beta": 0.0, "ratio": 0.30, "min_k": 2, "max_k": 5},
    {"label": "A2. Tanpa Bias (40%, min=2, max=6)",        "mode": "uniform", "beta": 0.0, "ratio": 0.40, "min_k": 2, "max_k": 6},
    {"label": "A3. Tanpa Bias (50%, min=3, max=7)",        "mode": "uniform", "beta": 0.0, "ratio": 0.50, "min_k": 3, "max_k": 7},
    {"label": "A4. Tanpa Bias (50%, min=3, max=8)",        "mode": "uniform", "beta": 0.0, "ratio": 0.50, "min_k": 3, "max_k": 8},
    {"label": "A5. Tanpa Bias (60%, min=3, max=8)",        "mode": "uniform", "beta": 0.0, "ratio": 0.60, "min_k": 3, "max_k": 8},
    {"label": "A6. Tanpa Bias (60%, min=3, max=10)",       "mode": "uniform", "beta": 0.0, "ratio": 0.60, "min_k": 3, "max_k": 10},
    {"label": "A7. Tanpa Bias (65%, min=3, max=10)",       "mode": "uniform", "beta": 0.0, "ratio": 0.65, "min_k": 3, "max_k": 10},
    {"label": "A8. Tanpa Bias (70%, min=4, max=10)",       "mode": "uniform", "beta": 0.0, "ratio": 0.70, "min_k": 4, "max_k": 10},

    # --- KELOMPOK B: SOFT PERSONALIZED PAGERANK (Damping 85% IndoSBERT + 15% Teleport Prior) ---
    {"label": "B1. Soft PPR-0.5 (50%, min=3, max=8)",      "mode": "ppr_05",  "beta": 0.0, "ratio": 0.50, "min_k": 3, "max_k": 8},
    {"label": "B2. Soft PPR-0.5 (60%, min=3, max=8)",      "mode": "ppr_05",  "beta": 0.0, "ratio": 0.60, "min_k": 3, "max_k": 8},
    {"label": "B3. Soft PPR-0.75 (50%, min=3, max=8)",     "mode": "ppr_075", "beta": 0.0, "ratio": 0.50, "min_k": 3, "max_k": 8},
    {"label": "B4. Soft PPR-0.75 (60%, min=3, max=8)",     "mode": "ppr_075", "beta": 0.0, "ratio": 0.60, "min_k": 3, "max_k": 8},
    {"label": "B5. Soft PPR-0.75 (60%, min=3, max=10)",    "mode": "ppr_075", "beta": 0.0, "ratio": 0.60, "min_k": 3, "max_k": 10},
    {"label": "B6. Soft PPR-0.75 (70%, min=4, max=10)",    "mode": "ppr_075", "beta": 0.0, "ratio": 0.70, "min_k": 4, "max_k": 10},

    # --- KELOMPOK C: SOFT CONVEX (80% IndoSBERT + 20% Prior Posisi Halus) ---
    {"label": "C1. Soft 85/15 (50%, min=3, max=8)",        "mode": "soft_convex", "beta": 0.15, "ratio": 0.50, "min_k": 3, "max_k": 8},
    {"label": "C2. Soft 85/15 (60%, min=3, max=8)",        "mode": "soft_convex", "beta": 0.15, "ratio": 0.60, "min_k": 3, "max_k": 8},
    {"label": "C3. Soft 80/20 (50%, min=3, max=8)",        "mode": "soft_convex", "beta": 0.20, "ratio": 0.50, "min_k": 3, "max_k": 8},
    {"label": "C4. Soft 80/20 (60%, min=3, max=8)",        "mode": "soft_convex", "beta": 0.20, "ratio": 0.60, "min_k": 3, "max_k": 8},
    {"label": "C5. Soft 80/20 (60%, min=3, max=10)",       "mode": "soft_convex", "beta": 0.20, "ratio": 0.60, "min_k": 3, "max_k": 10},
    {"label": "C6. Soft 80/20 (65%, min=3, max=10)",       "mode": "soft_convex", "beta": 0.20, "ratio": 0.65, "min_k": 3, "max_k": 10},
    {"label": "C7. Soft 80/20 (70%, min=4, max=10)",       "mode": "soft_convex", "beta": 0.20, "ratio": 0.70, "min_k": 4, "max_k": 10},
]

print(f"\n[3/3] Mengevaluasi {len(CANDIDATES)} konfigurasi ablasi pada {len(df):,} artikel...")
rows = []

for cfg in tqdm(CANDIDATES, desc="Evaluasi Ablasi"):
    ratio, min_k, max_k = cfg["ratio"], cfg["min_k"], cfg["max_k"]
    macro_recalls, full_oracle_hits = [], []
    total_oracle_hit, total_oracle_cnt = 0, 0
    k_used_list, words_list, tokens_list = [], [], []
    r1_list, r2_list, rl_list = [], [], []

    for idx, g in enumerate(article_graphs):
        sents = sentences_list[idx]
        oracles = oracles_list[idx]
        tok_lens = sent_token_lens[idx]
        n = g["n"]

        top_k = max(min_k, min(max_k, round(n * ratio)))
        if n <= top_k:
            sel_idx = list(range(n))
        else:
            scores = get_scores(g, cfg["mode"], cfg["beta"])
            top_indices = scores.argsort()[-top_k:][::-1]
            sel_idx = sorted(top_indices.tolist())

        sel_set = set(sel_idx)
        if len(oracles) > 0:
            hit = len(oracles & sel_set)
            macro_recalls.append(hit / len(oracles))
            full_oracle_hits.append(1.0 if hit == len(oracles) else 0.0)
            total_oracle_hit += hit
            total_oracle_cnt += len(oracles)

        ext_text = " ".join(sents[i] for i in sel_idx)
        k_used_list.append(len(sel_idx))
        words_list.append(len(ext_text.split()))
        tokens_list.append(sum(tok_lens[i] for i in sel_idx) + 1)

        # Hitung ROUGE ekstraktif terhadap target_text
        rg = scorer.score(targets_list[idx], ext_text)
        r1_list.append(rg["rouge1"].fmeasure)
        r2_list.append(rg["rouge2"].fmeasure)
        rl_list.append(rg["rougeL"].fmeasure)

    tokens_arr = np.array(tokens_list)
    words_arr = np.array(words_list)
    orig_words_mean = float(df["n_words_source"].mean())

    rows.append({
        "Konfigurasi": cfg["label"],
        "Oracle Recall Macro (%)": round(float(np.mean(macro_recalls)) * 100, 2),
        "Oracle Recall Micro (%)": round((total_oracle_hit / max(1, total_oracle_cnt)) * 100, 2),
        "100% Oracle Utuh (%)": round(float(np.mean(full_oracle_hits)) * 100, 2),
        "Ext ROUGE-1": round(float(np.mean(r1_list)), 4),
        "Ext ROUGE-2": round(float(np.mean(r2_list)), 4),
        "Ext ROUGE-L": round(float(np.mean(rl_list)), 4),
        "Mean K": round(float(np.mean(k_used_list)), 2),
        "Mean Kata": round(float(words_arr.mean()), 1),
        "Reduksi Kata (%)": round((1.0 - float(words_arr.mean()) / orig_words_mean) * 100, 1),
        "Mean Token mT5": round(float(tokens_arr.mean()), 1),
        "> 512 Token (%)": round(float((tokens_arr > MAX_INPUT_LENGTH).mean()) * 100, 2),
    })

res_df = pd.DataFrame(rows)
pd.set_option("display.max_columns", None)
pd.set_option("display.width", 1000)

print("\n" + "=" * 110)
print(f"HASIL STUDI ABLASI TAHAP EKSTRAKTIF PADA {len(df):,} ARTIKEL ({SPLIT_TO_EVAL.upper()})")
print("=" * 110)
print(res_df.to_string(index=False))

res_df.to_csv("hasil_ablasi_textrank_oracle.csv", index=False)

# ------------------------------------------------------------------------------
# 4. UJI KASUS DASHBOARD (ARTIKEL NON-PIRAMIDA TERBALIK / INTI DI TENGAH & AKHIR)
# ------------------------------------------------------------------------------
print("\n" + "=" * 110)
print("UJI KETAHANAN DASHBOARD: ARTIKEL MODERN NON-PIRAMIDA TERBALIK (INTI BERITA DI KALIMAT #5, #8, #11)")
print("=" * 110)

dashboard_sentences = [
    "Kemajuan zaman di era digital selalu membawa warna tersendiri bagi dinamika kehidupan masyarakat perkotaan setiap harinya.", # #0: Basa-basi pembuka
    "Banyak warga yang memulai aktivitas pagi dengan membaca berbagai informasi ringan di sela-sela perjalanan menuju tempat kerja.", # #1: Basa-basi pembuka
    "Baca juga: Tips Menjaga Kesehatan Tubuh di Tengah Cuaca Ekstrem yang Melanda Sejumlah Wilayah.", # #2: Sisipan iklan/baca juga
    "Suasana gedung pertemuan di kawasan pusat kota pada pagi hari itu tampak mulai dipadati oleh sejumlah tamu undangan.", # #3: Pengantar suasana
    "Berbagai persiapan teknis telah dilakukan oleh panitia penyelenggara sejak beberapa hari sebelumnya agar acara berjalan lancar.", # #4: Pengantar suasana
    "Kementerian Energi secara resmi menetapkan kebijakan subsidi tarif listrik baru bagi pelaku industri kecil menengah mulai bulan depan.", # #5: INTI 1 (Subjek & Keputusan Utama)
    "Para peserta yang hadir tampak antusias menyimak jalannya rangkaian acara pembukaan dari kursi masing-masing.", # #6: Pengisi
    "Sejumlah spanduk dan dekorasi panggung turut dipasang untuk memeriahkan suasana kegiatan tahunan tersebut.", # #7: Pengisi
    "Kebijakan subsidi tarif listrik ini bertujuan menekan biaya produksi UMKM hingga dua puluh persen sekaligus mendorong pemulihan ekonomi daerah.", # #8: INTI 2 (Tujuan & Angka Kunci)
    "Acara kemudian dilanjutkan dengan sesi ramah tamah dan foto bersama di ruang lobi utama gedung.", # #9: Pengisi
    "Cuaca cerah di sekitar lokasi turut mendukung kelancaran arus lalu lintas para tamu yang hadir.", # #10: Pengisi
    "Pelaku usaha mikro dapat mendaftarkan permohonan subsidi tarif listrik tersebut secara daring melalui portal resmi kementerian sebelum akhir bulan.", # #11: INTI 3 (Mekanisme Pelaksanaan)
]
core_indices = {5, 8, 11}

emb_dash = sbert.encode(dashboard_sentences, convert_to_numpy=True)
sim_dash = cosine_similarity(emb_dash)
np.fill_diagonal(sim_dash, 0)
sim_dash = np.maximum(sim_dash, 0)
G_dash = nx.from_numpy_array(sim_dash)
n_d = len(dashboard_sentences)

pr_u_d = np.array([nx.pagerank(G_dash, alpha=DAMPING_FACTOR)[i] for i in range(n_d)])
p075_d = {i: 1.0 / ((i + 1) ** 0.75) for i in range(n_d)}
pr_p075_d = np.array([nx.pagerank(G_dash, alpha=DAMPING_FACTOR, personalization=p075_d)[i] for i in range(n_d)])

g_dash = {"n": n_d, "pr_uniform": pr_u_d, "pr_ppr_05": pr_p075_d, "pr_ppr_075": pr_p075_d}

for test_cfg in [
    {"name": "Lama: Tanpa Bias (30%, max=5)",   "mode": "uniform",     "beta": 0.0,  "ratio": 0.30, "min_k": 2, "max_k": 5},
    {"name": "Baru: Tanpa Bias (60%, max=8)",   "mode": "uniform",     "beta": 0.0,  "ratio": 0.60, "min_k": 3, "max_k": 8},
    {"name": "Baru: Soft PPR-0.75 (60%, max=8)","mode": "ppr_075",     "beta": 0.0,  "ratio": 0.60, "min_k": 3, "max_k": 8},
    {"name": "Baru: Soft 80/20 (60%, max=8)",   "mode": "soft_convex", "beta": 0.20, "ratio": 0.60, "min_k": 3, "max_k": 8},
]:
    k_d = max(test_cfg["min_k"], min(test_cfg["max_k"], round(n_d * test_cfg["ratio"])))
    sc_d = get_scores(g_dash, test_cfg["mode"], test_cfg["beta"])
    sel_d = sorted(sc_d.argsort()[-k_d:][::-1].tolist())
    caught = core_indices & set(sel_d)
    print(f"  {test_cfg['name']:36s} -> Terpilih indeks: {str(sel_d):28s} | Inti {sorted(core_indices)} tertangkap: {sorted(caught)} ({len(caught)}/3)")
