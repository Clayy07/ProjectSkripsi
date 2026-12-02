# ==============================================================================
# WEB SCRAPER SERVICE
# Ported dari app_hybrid.py — Mengambil konten berita dari URL
# ==============================================================================

import re
from typing import List, Optional

import requests
from bs4 import BeautifulSoup

from .preprocessing import format_eyd

_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    )
}

# Selector CSS spesifik untuk portal berita populer Indonesia
_SITE_SELECTORS = {
    "liputan6.com":       ["article .article-content-body__item-content p", ".article-content-body p"],
    "kompas.com":         ["div.read__content p", ".read__content p"],
    "detik.com":          ["div.detail__body-text p", ".itp_bodycontent p"],
    "cnnindonesia.com":   ["div.detail-text p", ".detail__body-text p"],
    "tribunnews.com":     ["div.side-article p", ".txt-article p"],
    "tempo.co":           ["div.detail-konten p", ".detail-in p"],
    "antaranews.com":     ["div.post-content p", ".post-content p"],
    "kumparan.com":       ["div[data-qa-id='paragraphs'] p"],
    "suara.com":          [".content-article p"],
    "okezone.com":        ["#contentx p"],
    "republika.co.id":    [".article-content p"],
    "sindonews.com":      [".detail-desc p"],
    "merdeka.com":        [".mdk-body-paragraph p"],
    "viva.co.id":         [".main-content-detail p"],
    "idntimes.com":       [".article-body p"],
    "tirto.id":           [".content-text-editor p"],
    "jpnn.com":           [".page-content p"],
    "bisnis.com":         [".detailsContent p"],
    "kontan.co.id":       [".detail-text p"],
    "mediaindonesia.com": [".article-content p"],
}

_NOISE_TAGS = ["nav", "header", "footer", "aside", "script", "style",
               "noscript", "iframe", "form"]

_BOILERPLATE_KEYWORDS = [
    "ikuti saluran whatsapp", "saluran whatsapp", "google news",
    "baca juga:", "baca juga :", "simak juga:", "simak video",
    "pilihan editor:", "artikel ini telah tayang", "download aplikasi",
    "hak cipta", "all rights reserved", "ikuti kami di"
]


def _extract_with_selectors(soup, selectors: list) -> List[str]:
    """Coba setiap CSS selector sampai salah satu menghasilkan paragraf."""
    for selector in selectors:
        elements = soup.select(selector)
        if elements:
            return [el.get_text(strip=True) for el in elements
                    if len(el.get_text(strip=True).split()) >= 3]
    return []


def _generic_extract(soup) -> List[str]:
    """
    Strategi generik multi-tahap untuk mengekstrak teks artikel
    dari halaman web apapun.
    """
    for tag_name in _NOISE_TAGS:
        for tag in soup.find_all(tag_name):
            tag.decompose()

    # Strategi 1: Cari tag <article>
    article_tag = soup.find("article")
    if article_tag:
        paragraphs = [
            p.get_text(strip=True) for p in article_tag.find_all("p")
            if len(p.get_text(strip=True).split()) >= 5
        ]
        if len(paragraphs) >= 2:
            return paragraphs

    # Strategi 2: Cari div dengan class/id yang mengandung kata kunci konten
    content_keywords = [
        "article", "content", "body", "text", "detail", "post",
        "entry", "story", "news", "berita", "isi", "konten",
    ]
    for keyword in content_keywords:
        for container in soup.find_all(
            ["div", "section", "main"],
            attrs={"class": lambda c: c and keyword in str(c).lower()}
        ):
            paragraphs = [
                p.get_text(strip=True) for p in container.find_all("p")
                if len(p.get_text(strip=True).split()) >= 5
            ]
            if len(paragraphs) >= 2:
                return paragraphs

        for container in soup.find_all(
            ["div", "section", "main"],
            attrs={"id": lambda i: i and keyword in str(i).lower()}
        ):
            paragraphs = [
                p.get_text(strip=True) for p in container.find_all("p")
                if len(p.get_text(strip=True).split()) >= 5
            ]
            if len(paragraphs) >= 2:
                return paragraphs

    # Strategi 3: Cari <main> tag
    main_tag = soup.find("main")
    if main_tag:
        paragraphs = [
            p.get_text(strip=True) for p in main_tag.find_all("p")
            if len(p.get_text(strip=True).split()) >= 5
        ]
        if len(paragraphs) >= 2:
            return paragraphs

    # Strategi 4: Fallback
    body = soup.find("body")
    if body:
        paragraphs = [
            p.get_text(strip=True) for p in body.find_all("p")
            if len(p.get_text(strip=True).split()) >= 5
        ]
        if paragraphs:
            return paragraphs

    return []


def scrape_article_from_url(url: str) -> Optional[str]:
    """
    Mengambil konten teks berita dari URL apapun.
    Mendukung 20+ portal berita Indonesia + fallback generik.
    
    Returns:
        Cleaned article text or None if extraction failed.
    
    Raises:
        ValueError: If URL is invalid or content cannot be extracted.
        ConnectionError: If network request fails.
    """
    try:
        response = requests.get(url, headers=_HEADERS, timeout=15)
        response.raise_for_status()
        response.encoding = response.apparent_encoding or "utf-8"
        soup = BeautifulSoup(response.text, "html.parser")

        # Coba selector spesifik berdasarkan domain
        paragraphs = []
        for domain, selectors in _SITE_SELECTORS.items():
            if domain in url.lower():
                paragraphs = _extract_with_selectors(soup, selectors)
                break

        # Fallback generik
        if not paragraphs:
            paragraphs = _generic_extract(soup)

        if not paragraphs:
            raise ValueError("Tidak dapat mengekstrak konten dari URL tersebut.")

        # Filter boilerplate
        clean_paragraphs = []
        for p in paragraphs:
            p_lower = p.lower()
            if any(b in p_lower for b in _BOILERPLATE_KEYWORDS):
                continue
            if p not in clean_paragraphs:
                clean_paragraphs.append(p)

        if not clean_paragraphs:
            clean_paragraphs = paragraphs

        full_text = " ".join(clean_paragraphs)
        return full_text.strip() if full_text.strip() else None

    except requests.exceptions.Timeout:
        raise ConnectionError("Koneksi ke URL timeout. Coba lagi atau gunakan URL lain.")
    except requests.exceptions.ConnectionError:
        raise ConnectionError("Tidak dapat terhubung ke URL. Periksa koneksi internet.")
    except requests.exceptions.HTTPError as e:
        raise ConnectionError(f"Server mengembalikan error: {e.response.status_code}")
    except ValueError:
        raise
    except Exception as e:
        raise ValueError(f"Gagal mengambil konten dari URL: {e}")
