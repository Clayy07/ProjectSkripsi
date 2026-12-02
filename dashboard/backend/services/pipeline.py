# ==============================================================================
# HYBRID SUMMARIZATION PIPELINE SERVICE
# Ported dari app_hybrid.py — TextRank + IndoSBERT → mT5 + LoRA
# ==============================================================================

import time
import logging
from pathlib import Path
from typing import List, Tuple, Optional

import numpy as np
import networkx as nx
import torch

# Fix bug kompatibilitas PEFT 0.21+ pada PyTorch CPU / Windows
try:
    import torch.distributed.tensor
except (ImportError, AttributeError):
    pass

import peft.tuners.tuners_utils
peft.tuners.tuners_utils._torch_supports_distributed = False

from sentence_transformers import SentenceTransformer
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
from peft import PeftModel

from .preprocessing import clean_text, format_eyd, split_sentences_id

logger = logging.getLogger(__name__)

# ==============================================================================
# KONFIGURASI
# ==============================================================================

# Path model — otomatis mendeteksi lokasi model B5 Epoch 5 (checkpoint-3125)
_DASHBOARD_DIR = Path(__file__).resolve().parent.parent.parent
_PROJECT_ROOT = _DASHBOARD_DIR.parent
_MODEL_CANDIDATES = [
    _DASHBOARD_DIR / "model_mt5_lora_b5_epoch5",
    _PROJECT_ROOT / "FINAL_PROJECT" / "mt5_lora_b5_output" / "checkpoints_b5" / "checkpoint-3125",
    _DASHBOARD_DIR / "model_mt5_lora",
    _PROJECT_ROOT / "model_mt5_lora",
]
LORA_MODEL_DIR = next((p for p in _MODEL_CANDIDATES if p.exists()), _MODEL_CANDIDATES[0])
BASE_MODEL_NAME = "google/mt5-base"

# IndoSBERT
EMBEDDING_MODEL_NAME = "firqaaa/indo-sentence-bert-base"
EMBEDDING_BATCH_SIZE = 32

# TextRank — Konfigurasi B5 (Soft PPR-0.75, 60%, min=3, maks=10)
TEXTRANK_MIN_SENTENCE_WORDS = 4
TEXTRANK_MAX_INPUT_SENTENCES = 80
TEXTRANK_K_RATIO = 0.60
TEXTRANK_K_MIN = 3
TEXTRANK_K_MAX = 10
TEXTRANK_DAMPING_FACTOR = 0.85
TEXTRANK_USE_SOFT_PPR = True
TEXTRANK_PPR_GAMMA = 0.75

# Generation — Selaras Evaluasi B5 Epoch 5 (Beam Search = 4, Max Length = 128)
NUM_BEAMS = 4
MAX_GEN_LENGTH = 128
NO_REPEAT_NGRAM_SIZE = 3
REPETITION_PENALTY = 1.15
LENGTH_PENALTY = 1.0


# ==============================================================================
# SINGLETON MODEL MANAGER
# ==============================================================================

class ModelManager:
    """
    Mengelola lifecycle model ML. Model dimuat sekali saat startup
    dan di-reuse untuk setiap request.
    """

    def __init__(self):
        self._embedder: Optional[SentenceTransformer] = None
        self._tokenizer = None
        self._model = None
        self._loaded = False

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    def load_all(self):
        """Load semua model saat server startup."""
        logger.info("Loading IndoSBERT embedder...")
        self._load_embedder()
        logger.info("IndoSBERT loaded successfully.")

        logger.info("Loading mT5-base + LoRA adapter...")
        self._load_mt5()
        logger.info("mT5 + LoRA loaded successfully.")

        self._loaded = True
        logger.info("All models loaded and ready for inference.")

    def _load_embedder(self):
        device = "cuda" if torch.cuda.is_available() else "cpu"
        self._embedder = SentenceTransformer(EMBEDDING_MODEL_NAME, device=device)

    def _load_mt5(self):
        device_map = "auto" if torch.cuda.is_available() else "cpu"
        dtype = torch.float16 if torch.cuda.is_available() else torch.float32

        logger.info(f"Loading LoRA adapter from: {LORA_MODEL_DIR}")
        self._tokenizer = AutoTokenizer.from_pretrained(str(LORA_MODEL_DIR), legacy=True)

        base_model = AutoModelForSeq2SeqLM.from_pretrained(
            BASE_MODEL_NAME,
            torch_dtype=dtype,
            device_map=device_map,
        )

        self._model = PeftModel.from_pretrained(base_model, str(LORA_MODEL_DIR))
        self._model.eval()

    @property
    def embedder(self) -> SentenceTransformer:
        if self._embedder is None:
            raise RuntimeError("Embedder belum dimuat. Panggil load_all() terlebih dahulu.")
        return self._embedder

    @property
    def tokenizer(self):
        if self._tokenizer is None:
            raise RuntimeError("Tokenizer belum dimuat. Panggil load_all() terlebih dahulu.")
        return self._tokenizer

    @property
    def model(self):
        if self._model is None:
            raise RuntimeError("Model belum dimuat. Panggil load_all() terlebih dahulu.")
        return self._model


# Singleton instance — diakses oleh main.py dan router
model_manager = ModelManager()


# ==============================================================================
# TEXTRANK
# ==============================================================================

def adaptive_top_k(n_sentences: int) -> int:
    """Hitung k berdasarkan panjang artikel (Konfigurasi B5): k = clamp(round(0.60 * n), 3, 10)."""
    k = round(TEXTRANK_K_RATIO * n_sentences)
    return max(TEXTRANK_K_MIN, min(TEXTRANK_K_MAX, k))


def is_good_textrank_sentence(sent: str) -> bool:
    """Filter kalimat yang terlalu pendek atau tidak informatif."""
    sent = str(sent).strip()
    words = sent.split()
    if len(words) < TEXTRANK_MIN_SENTENCE_WORDS:
        return False
    alpha_count = sum(1 for w in words if any(c.isalpha() for c in w))
    if alpha_count < 2:
        return False
    return True


def textrank_summarize(
    sentences: List[str],
    embedder: SentenceTransformer,
    top_k: int = 5,
) -> Tuple[str, List[int], List[float]]:
    """
    Implementasi TextRank dengan IndoSBERT.

    Returns:
        (string gabungan kalimat terpilih, selected_indices, selected_scores)
    """
    if len(sentences) > TEXTRANK_MAX_INPUT_SENTENCES:
        sentences = sentences[:TEXTRANK_MAX_INPUT_SENTENCES]

    candidates = [(i, sent) for i, sent in enumerate(sentences)
                  if is_good_textrank_sentence(sent)]

    if not candidates:
        fallback = " ".join(sentences[:top_k])
        return fallback, [], []

    original_indices = [idx for idx, _ in candidates]
    candidate_texts = [sent for _, sent in candidates]

    if len(candidate_texts) <= top_k:
        output = " ".join(candidate_texts)
        return output, original_indices, [1.0] * len(candidate_texts)

    embeddings = embedder.encode(
        candidate_texts,
        batch_size=EMBEDDING_BATCH_SIZE,
        show_progress_bar=False,
        convert_to_numpy=True,
        normalize_embeddings=True,
    )

    sim_matrix = np.dot(embeddings, embeddings.T)
    np.fill_diagonal(sim_matrix, 0)
    sim_matrix = np.maximum(sim_matrix, 0)

    G = nx.from_numpy_array(sim_matrix)
    personalization = (
        {i: 1.0 / ((i + 1) ** TEXTRANK_PPR_GAMMA) for i in range(len(candidate_texts))}
        if TEXTRANK_USE_SOFT_PPR
        else None
    )
    try:
        scores = nx.pagerank(
            G,
            alpha=TEXTRANK_DAMPING_FACTOR,
            personalization=personalization,
            max_iter=200,
            tol=1e-6,
        )
    except nx.PowerIterationFailedConvergence:
        scores = {i: 1.0 / len(candidate_texts) for i in range(len(candidate_texts))}

    top_indices = sorted(scores, key=scores.get, reverse=True)[:top_k]
    top_indices_ordered = sorted(top_indices)

    selected_texts = [candidate_texts[i] for i in top_indices_ordered]
    selected_orig = [original_indices[i] for i in top_indices_ordered]
    selected_scores = [scores[i] for i in top_indices_ordered]

    output = " ".join(selected_texts)
    return output, selected_orig, selected_scores


# ==============================================================================
# HYBRID PIPELINE
# ==============================================================================

def run_pipeline(text: str) -> dict:
    """
    Jalankan pipeline hybrid summarization lengkap.

    Returns:
        dict dengan semua info hasil pipeline.
    """
    result = {}
    total_start = time.time()

    # --- Tahap 0: Preprocessing ---
    cleaned = clean_text(text)
    sentences = split_sentences_id(cleaned)
    result["original_text"] = text
    result["original_word_count"] = len(text.split())
    result["cleaned_text"] = cleaned
    result["sentences"] = sentences
    result["n_sentences"] = len(sentences)

    if len(sentences) < 2:
        result["error"] = "Teks terlalu pendek. Minimal 2 kalimat diperlukan."
        return result

    # --- Tahap 1: Ekstraktif (TextRank + IndoSBERT) ---
    t1_start = time.time()
    embedder = model_manager.embedder
    top_k = adaptive_top_k(len(sentences))

    extracted_text, indices, scores = textrank_summarize(
        sentences, embedder, top_k=top_k
    )
    t1_end = time.time()

    extracted_text = format_eyd(extracted_text)
    result["extracted_text"] = extracted_text
    result["extracted_indices"] = indices
    result["extracted_scores"] = [round(s, 6) for s in scores]
    result["extracted_word_count"] = len(extracted_text.split())
    result["extraction_time"] = round(t1_end - t1_start, 3)

    # --- Tahap 2: Abstraktif (mT5 + LoRA) ---
    t2_start = time.time()
    tokenizer = model_manager.tokenizer
    model = model_manager.model

    inputs = tokenizer(
        extracted_text,
        return_tensors="pt",
        max_length=512,
        truncation=True,
        padding="longest",
    )

    device = next(model.parameters()).device
    inputs = {k: v.to(device) for k, v in inputs.items()}

    with torch.no_grad():
        summary_ids = model.generate(
            input_ids=inputs["input_ids"],
            attention_mask=inputs["attention_mask"],
            num_beams=NUM_BEAMS,
            max_length=MAX_GEN_LENGTH,
            no_repeat_ngram_size=NO_REPEAT_NGRAM_SIZE,
            repetition_penalty=REPETITION_PENALTY,
            length_penalty=LENGTH_PENALTY,
            early_stopping=True,
        )

    raw_summary = tokenizer.decode(summary_ids[0], skip_special_tokens=True)
    summary = format_eyd(raw_summary)
    t2_end = time.time()

    result["summary"] = summary
    result["summary_word_count"] = len(summary.split())
    result["abstraction_time"] = round(t2_end - t2_start, 3)

    # --- Statistik ---
    total_end = time.time()
    result["compression_ratio"] = round(
        result["summary_word_count"] / result["original_word_count"] * 100
        if result["original_word_count"] > 0 else 0,
        2,
    )
    result["total_time"] = round(total_end - total_start, 3)

    return result
