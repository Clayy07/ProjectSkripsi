# ==============================================================================
# ROUTER: SUMMARIZE & SCRAPE
# Endpoint untuk menjalankan pipeline TextRank + IndoSBERT -> mT5 + LoRA
# ==============================================================================

import uuid
from datetime import datetime, timezone
import logging

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from services.pipeline import run_pipeline, model_manager
from services.scraper import scrape_article_from_url
from models.schemas import SummarizeRequest, SummarizeResponse, ErrorResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["Summarization"])


@router.post(
    "/summarize",
    response_model=SummarizeResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Bad Request / Teks tidak valid"},
        500: {"model": ErrorResponse, "description": "Internal Server Error"},
        503: {"model": ErrorResponse, "description": "Model belum siap"},
    },
    summary="Ringkas berita online Bahasa Indonesia",
    description="Menerima teks langsung atau URL berita, lalu memprosesnya melalui TextRank (IndoSBERT) dan mT5 (LoRA).",
)
async def summarize(request: SummarizeRequest):
    if not model_manager.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model AI sedang dimuat atau belum siap. Harap tunggu sebentar.",
        )

    text_to_process = ""
    source_url = None

    if request.input_type == "url":
        url = request.content.strip()
        source_url = url
        try:
            scraped = scrape_article_from_url(url)
            if not scraped:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Gagal mengekstrak teks berita dari URL tersebut.",
                )
            text_to_process = scraped
        except ConnectionError as ce:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=str(ce),
            )
        except ValueError as ve:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(ve),
            )
    else:
        text_to_process = request.content.strip()

    if len(text_to_process.split()) < 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Teks terlalu pendek. Minimal diperlukan setidaknya 5 kata.",
        )

    try:
        pipeline_output = run_pipeline(text_to_process)
    except Exception as e:
        logger.error(f"Error during pipeline execution: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Terjadi kesalahan saat memproses model: {str(e)}",
        )

    if "error" in pipeline_output:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=pipeline_output["error"],
        )

    response_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)

    return SummarizeResponse(
        id=response_id,
        input_type=request.input_type,
        source_url=source_url,
        original_text=pipeline_output["original_text"],
        original_word_count=pipeline_output["original_word_count"],
        cleaned_text=pipeline_output["cleaned_text"],
        n_sentences=pipeline_output["n_sentences"],
        sentences=pipeline_output["sentences"],
        extracted_text=pipeline_output["extracted_text"],
        extracted_word_count=pipeline_output["extracted_word_count"],
        extracted_indices=pipeline_output["extracted_indices"],
        extracted_scores=pipeline_output["extracted_scores"],
        extraction_time=pipeline_output["extraction_time"],
        summary=pipeline_output["summary"],
        summary_word_count=pipeline_output["summary_word_count"],
        abstraction_time=pipeline_output["abstraction_time"],
        compression_ratio=pipeline_output["compression_ratio"],
        total_time=pipeline_output["total_time"],
        timestamp=now,
    )


class ScrapeRequest(BaseModel):
    url: str = Field(..., description="URL artikel berita")


class ScrapeResponse(BaseModel):
    url: str
    text: str
    word_count: int


@router.post(
    "/scrape",
    response_model=ScrapeResponse,
    summary="Scrape artikel berita dari URL",
)
async def scrape_only(request: ScrapeRequest):
    try:
        text = scrape_article_from_url(request.url.strip())
        if not text:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Tidak dapat mengekstrak isi artikel dari URL tersebut.",
            )
        return ScrapeResponse(
            url=request.url.strip(),
            text=text,
            word_count=len(text.split()),
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
