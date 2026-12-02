# ==============================================================================
# PREPROCESSING SERVICE
# Ported dari app_hybrid.py — Notebook 1
# ==============================================================================

import re
from typing import List

# ---------- Regex patterns ----------
_RE_URL       = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
_RE_HTML      = re.compile(r"<[^>]+>")
_RE_EMAIL     = re.compile(r"\S+@\S+\.\S+")
_RE_NON_ALPHA = re.compile(r"[^a-zA-Z0-9\s.,;:!?'\"()\-–—]")
_RE_MULTI_SP  = re.compile(r"\s{2,}")
_RE_MULTI_DOT = re.compile(r"\.{4,}")

_RE_DATELINE = re.compile(
    r'^[A-Za-z0-9\s,./()]+?\s*(?:[-–—]{1,2}|:)\s*',
    re.IGNORECASE
)

_RE_SENT_SPLIT = re.compile(
    r'(?<=[.!?])\s+(?=[A-Z"])|'
    r'(?<=[.!?])\s*$'
)

_ABBREVIATIONS = {
    "dr.", "prof.", "ir.", "drs.", "st.", "mt.", "sn.",
    "m.si.", "m.pd.", "s.h.", "s.e.", "m.m.",
    "no.", "jl.", "kab.", "kel.", "kec.",
    "jan.", "feb.", "mar.", "apr.", "jun.", "jul.",
    "agt.", "sep.", "okt.", "nov.", "des.",
    "com.", "co.id.", "id.", "org.", "net."
}


def clean_text(text: str) -> str:
    """Membersihkan teks dari noise: URL, HTML, email, karakter berlebihan, dateline."""
    if not isinstance(text, str):
        return ""
    text = _RE_URL.sub("", text)
    text = _RE_HTML.sub("", text)
    text = _RE_EMAIL.sub("", text)
    text = _RE_DATELINE.sub("", text, count=1)
    text = _RE_NON_ALPHA.sub(" ", text)
    text = _RE_MULTI_DOT.sub("...", text)
    text = _RE_MULTI_SP.sub(" ", text)
    return text.strip()


def normalize_text(text: str) -> str:
    """Normalisasi teks: lowercasing dan hapus spasi berlebih."""
    if not isinstance(text, str):
        return ""
    text = text.lower()
    text = _RE_MULTI_SP.sub(" ", text)
    return text.strip()


def format_eyd(text: str) -> str:
    """
    Format teks hasil ringkasan agar rapi sesuai kaidah EYD Bahasa Indonesia.
    """
    if not isinstance(text, str) or not text.strip():
        return ""

    text = re.sub(r"\s+([.,!?:;%\]\)])", r"\1", text)
    text = re.sub(r"([\[\(\{\"'])\s+", r"\1", text)
    text = re.sub(r"([,;:])\s*[,;:]+", r"\1", text)
    text = re.sub(r"([!?:;])([A-Za-z0-9])", r"\1 \2", text)
    text = re.sub(r"([.,])([A-Za-z])", r"\1 \2", text)
    text = re.sub(r"(?<![0-9])([.,])([0-9])", r"\1 \2", text)
    text = re.sub(r"([0-9])([.,])\s+([0-9])", r"\1\2\3", text)
    text = re.sub(r"\s{2,}", " ", text).strip()

    if text and text[0].islower():
        text = text[0].upper() + text[1:]
    text = re.sub(r"([.!?]\s+)([a-z])", lambda m: m.group(1) + m.group(2).upper(), text)

    if text and text[-1].isalnum():
        text += "."

    return text


def split_sentences_id(text: str) -> List[str]:
    """
    Pecah teks menjadi kalimat-kalimat individual (Bahasa Indonesia).
    Menangani singkatan umum agar tidak salah memisah.
    """
    if not isinstance(text, str) or not text.strip():
        return []

    raw_sentences = _RE_SENT_SPLIT.split(text)

    merged = []
    buffer = ""
    for sent in raw_sentences:
        sent = sent.strip()
        if not sent:
            continue
        if buffer:
            sent = buffer + " " + sent
            buffer = ""

        lower = sent.lower()
        is_abbr = any(lower.endswith(abbr) for abbr in _ABBREVIATIONS)
        if is_abbr:
            buffer = sent
        else:
            merged.append(sent)

    if buffer:
        merged.append(buffer)

    return [s for s in merged if len(s.split()) >= 2]
