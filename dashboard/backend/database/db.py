# ==============================================================================
# DATABASE — SQLite untuk menyimpan history ringkasan
# ==============================================================================

import json
import sqlite3
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

logger = logging.getLogger(__name__)

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "history.db"


def _get_conn() -> sqlite3.Connection:
    """Buat koneksi SQLite dengan row_factory."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Buat tabel jika belum ada."""
    conn = _get_conn()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS summaries (
            id TEXT PRIMARY KEY,
            input_type TEXT NOT NULL,
            source_url TEXT,
            original_text TEXT NOT NULL,
            original_word_count INTEGER NOT NULL,
            cleaned_text TEXT NOT NULL,
            n_sentences INTEGER NOT NULL,
            sentences TEXT NOT NULL,
            extracted_text TEXT NOT NULL,
            extracted_word_count INTEGER NOT NULL,
            extracted_indices TEXT NOT NULL,
            extracted_scores TEXT NOT NULL,
            extraction_time REAL NOT NULL,
            summary TEXT NOT NULL,
            summary_word_count INTEGER NOT NULL,
            abstraction_time REAL NOT NULL,
            compression_ratio REAL NOT NULL,
            total_time REAL NOT NULL,
            timestamp TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()
    logger.info(f"Database initialized at {DB_PATH}")


def save_summary(data: dict):
    """Simpan hasil ringkasan ke database."""
    conn = _get_conn()
    conn.execute("""
        INSERT INTO summaries (
            id, input_type, source_url,
            original_text, original_word_count,
            cleaned_text, n_sentences, sentences,
            extracted_text, extracted_word_count,
            extracted_indices, extracted_scores, extraction_time,
            summary, summary_word_count,
            abstraction_time, compression_ratio, total_time,
            timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        data["id"],
        data["input_type"],
        data.get("source_url"),
        data["original_text"],
        data["original_word_count"],
        data["cleaned_text"],
        data["n_sentences"],
        json.dumps(data["sentences"]),
        data["extracted_text"],
        data["extracted_word_count"],
        json.dumps(data["extracted_indices"]),
        json.dumps(data["extracted_scores"]),
        data["extraction_time"],
        data["summary"],
        data["summary_word_count"],
        data["abstraction_time"],
        data["compression_ratio"],
        data["total_time"],
        data["timestamp"],
    ))
    conn.commit()
    conn.close()


def get_history(limit: int = 50, offset: int = 0) -> tuple:
    """
    Ambil daftar ringkasan dari database.
    Returns: (list of rows, total count)
    """
    conn = _get_conn()

    total = conn.execute("SELECT COUNT(*) FROM summaries").fetchone()[0]

    rows = conn.execute("""
        SELECT id, input_type, source_url,
               original_text, summary,
               original_word_count, summary_word_count,
               compression_ratio, total_time, timestamp
        FROM summaries
        ORDER BY timestamp DESC
        LIMIT ? OFFSET ?
    """, (limit, offset)).fetchall()

    conn.close()

    items = []
    for row in rows:
        original_text = row["original_text"]
        summary = row["summary"]
        items.append({
            "id": row["id"],
            "input_type": row["input_type"],
            "source_url": row["source_url"],
            "input_preview": original_text[:150] + "..." if len(original_text) > 150 else original_text,
            "summary_preview": summary[:150] + "..." if len(summary) > 150 else summary,
            "original_word_count": row["original_word_count"],
            "summary_word_count": row["summary_word_count"],
            "compression_ratio": row["compression_ratio"],
            "total_time": row["total_time"],
            "timestamp": row["timestamp"],
        })

    return items, total


def get_summary_by_id(summary_id: str) -> Optional[dict]:
    """Ambil detail ringkasan berdasarkan ID."""
    conn = _get_conn()
    row = conn.execute(
        "SELECT * FROM summaries WHERE id = ?", (summary_id,)
    ).fetchone()
    conn.close()

    if not row:
        return None

    return {
        "id": row["id"],
        "input_type": row["input_type"],
        "source_url": row["source_url"],
        "original_text": row["original_text"],
        "original_word_count": row["original_word_count"],
        "cleaned_text": row["cleaned_text"],
        "n_sentences": row["n_sentences"],
        "sentences": json.loads(row["sentences"]),
        "extracted_text": row["extracted_text"],
        "extracted_word_count": row["extracted_word_count"],
        "extracted_indices": json.loads(row["extracted_indices"]),
        "extracted_scores": json.loads(row["extracted_scores"]),
        "extraction_time": row["extraction_time"],
        "summary": row["summary"],
        "summary_word_count": row["summary_word_count"],
        "abstraction_time": row["abstraction_time"],
        "compression_ratio": row["compression_ratio"],
        "total_time": row["total_time"],
        "timestamp": row["timestamp"],
    }


def delete_summary(summary_id: str) -> bool:
    """Hapus ringkasan berdasarkan ID. Returns True jika berhasil."""
    conn = _get_conn()
    cursor = conn.execute("DELETE FROM summaries WHERE id = ?", (summary_id,))
    conn.commit()
    deleted = cursor.rowcount > 0
    conn.close()
    return deleted


def delete_all_summaries() -> int:
    """Hapus semua history. Returns jumlah yang dihapus."""
    conn = _get_conn()
    cursor = conn.execute("DELETE FROM summaries")
    conn.commit()
    count = cursor.rowcount
    conn.close()
    return count
