# ==============================================================================
# PYDANTIC SCHEMAS
# ==============================================================================

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


# ---------- Request ----------

class SummarizeRequest(BaseModel):
    """Request body untuk endpoint /api/summarize."""
    input_type: str = Field(
        ...,
        description="Tipe input: 'text' atau 'url'",
        pattern="^(text|url)$",
    )
    content: str = Field(
        ...,
        description="Konten teks berita atau URL berita",
        min_length=1,
    )


# ---------- Response ----------

class SummarizeResponse(BaseModel):
    """Response dari endpoint /api/summarize."""
    id: str
    input_type: str
    source_url: Optional[str] = None
    original_text: str
    original_word_count: int
    cleaned_text: str
    n_sentences: int
    sentences: List[str]
    extracted_text: str
    extracted_word_count: int
    extracted_indices: List[int]
    extracted_scores: List[float]
    extraction_time: float
    summary: str
    summary_word_count: int
    abstraction_time: float
    compression_ratio: float
    total_time: float
    timestamp: datetime


class HistoryItem(BaseModel):
    """Item ringkasan dalam daftar history."""
    id: str
    input_type: str
    source_url: Optional[str] = None
    input_preview: str
    summary_preview: str
    original_word_count: int
    summary_word_count: int
    compression_ratio: float
    total_time: float
    timestamp: datetime


class HistoryListResponse(BaseModel):
    """Response dari endpoint GET /api/history."""
    items: List[HistoryItem]
    total: int


class HistoryDetailResponse(SummarizeResponse):
    """Response dari endpoint GET /api/history/{id} — detail lengkap."""
    pass


class HealthResponse(BaseModel):
    """Response dari endpoint GET /api/health."""
    status: str
    models_loaded: bool
    device: str
    lora_model_path: str
    lora_model_exists: bool


class ErrorResponse(BaseModel):
    """Standard error response."""
    detail: str
