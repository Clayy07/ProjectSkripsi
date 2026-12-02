# ==============================================================================
# FASTAPI BACKEND - HYBRID TEXT SUMMARIZATION SERVICE
# Skripsi: Model Hybrid Text Summarization Integrasi TextRank dengan mT5
#          untuk Berita Online Bahasa Indonesia
# ==============================================================================

import os
import sys
import logging
from contextlib import asynccontextmanager
from pathlib import Path

import torch
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Pastikan path modul terdeteksi
sys.path.insert(0, str(Path(__file__).resolve().parent))

from services.pipeline import model_manager, LORA_MODEL_DIR
from models.schemas import HealthResponse
from routers import summarize

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("hybrid-summarizer-api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle event: Memuat model AI saat server start."""
    logger.info("Initializing Hybrid Summarization AI Backend...")
    try:
        # Load embedder & mT5 LoRA
        model_manager.load_all()
        logger.info("Hybrid models loaded successfully.")
    except Exception as e:
        logger.error(f"Failed to load models at startup: {e}", exc_info=True)
    yield
    logger.info("Shutting down Hybrid Summarization API service.")


app = FastAPI(
    title="Hybrid Text Summarization API",
    description=(
        "API Service untuk Peringkasan Berita Otomatis menggunakan "
        "kombinasi TextRank + IndoSBERT (Ekstraktif) dan mT5-base + LoRA (Abstraktif)."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# CORS Middleware agar Next.js di frontend dapat mengakses endpoint
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Izinkan frontend Next.js (port 3000 dll)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrasi Router
app.include_router(summarize.router)


@app.get("/api/health", response_model=HealthResponse, tags=["Health"])
async def health_check():
    """Health check endpoint untuk mengecek kesiapan server dan model."""
    device_name = "cuda" if torch.cuda.is_available() else "cpu"
    return HealthResponse(
        status="healthy" if model_manager.is_loaded else "loading_or_uninitialized",
        models_loaded=model_manager.is_loaded,
        device=device_name,
        lora_model_path=str(LORA_MODEL_DIR),
        lora_model_exists=LORA_MODEL_DIR.exists(),
    )


@app.get("/", tags=["Root"])
async def root():
    return {
        "service": "Hybrid Text Summarization API",
        "author": "Clay Justin Wowor (222 101 62)",
        "docs_url": "/docs",
        "health_url": "/api/health",
        "models_ready": model_manager.is_loaded,
    }


if __name__ == "__main__":
    import uvicorn
    # Jalankan server FastAPI pada port 8000
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=False)
