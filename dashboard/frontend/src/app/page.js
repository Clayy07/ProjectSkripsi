'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import InputSection from '@/components/InputSection';
import MetricsCards from '@/components/MetricsCards';
import StepperPipeline from '@/components/StepperPipeline';
import HistoryPanel from '@/components/HistoryPanel';
import AboutModel from '@/components/AboutModel';
import BoltBackground from '@/components/BoltBackground';
import { AlertCircle } from 'lucide-react';

export default function Home() {
  const [activeTab, setActiveTab] = useState('summarizer');
  const [inputMode, setInputMode] = useState('text');
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [scrapedText, setScrapedText] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [isScraping, setIsScraping] = useState(false);

  const [result, setResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [historyCount, setHistoryCount] = useState(0);

  const [serverStatus, setServerStatus] = useState({
    aiReady: true,
    dbReady: true,
  });

  useEffect(() => {
    const checkFastApiHealth = async () => {
      try {
        const res = await fetch('http://127.0.0.1:8000/api/health', { method: 'GET' });
        if (res.ok) {
          const data = await res.json();
          setServerStatus((prev) => ({ ...prev, aiReady: data.models_loaded ?? true }));
        }
      } catch (err) {
        setServerStatus((prev) => ({ ...prev, aiReady: false }));
      }
    };

    const fetchHistoryCount = async () => {
      try {
        const res = await fetch('/api/history?limit=1');
        if (res.ok) {
          const data = await res.json();
          setHistoryCount(data.total || 0);
        }
      } catch (e) { /* ignore */ }
    };

    checkFastApiHealth();
    fetchHistoryCount();
  }, []);

  const handleScrapeOnly = async () => {
    if (!urlInput.trim()) return;
    setIsScraping(true);
    setErrorMessage('');
    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || err.detail || 'Gagal mengekstrak isi berita dari URL.');
      }
      const data = await res.json();
      setScrapedText(data.text);
    } catch (err) {
      setErrorMessage(err.message === 'Failed to fetch'
        ? 'Gagal terhubung ke backend FastAPI. Pastikan server (port 8000) sudah aktif.'
        : err.message);
    } finally {
      setIsScraping(false);
    }
  };

  const handleSummarize = async () => {
    const isUrlMode = inputMode === 'url';
    const useScraped = isUrlMode && scrapedText && scrapedText.trim();
    const typeToSend = useScraped ? 'text' : inputMode;
    const content = isUrlMode ? (useScraped ? scrapedText : urlInput) : textInput;
    if (!content || !content.trim()) return;

    setIsLoading(true);
    setErrorMessage('');
    setLoadingStep('Tahap Ekstraktif: TextRank + IndoSBERT...');

    try {
      const stepTimer = setTimeout(() => {
        setLoadingStep('Tahap Abstraktif: mT5-base (LoRA)...');
      }, 3500);

      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input_type: typeToSend, content: content.trim() }),
      });

      clearTimeout(stepTimer);

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || `Server error: ${response.status}`);
      }

      const data = await response.json();
      setResult(data);
      setHistoryCount((prev) => prev + 1);

      setTimeout(() => {
        const el = document.getElementById('pipeline-results');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      setErrorMessage(err.message === 'Failed to fetch'
        ? 'Gagal terhubung ke backend FastAPI. Pastikan server (port 8000) sudah aktif.'
        : err.message);
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const handleSelectHistoryItem = async (item) => {
    let fullItem = item;
    // Jika data dari list riwayat belum memiliki kolom ekstraktif (misal data parsial), ambil data lengkap
    if (item.id && (fullItem.extractedText === undefined || fullItem.extractedIndices === undefined)) {
      try {
        const res = await fetch(`/api/history/${item.id}`);
        if (res.ok) {
          fullItem = await res.json();
        }
      } catch (err) {
        console.error('Gagal mengambil data lengkap riwayat:', err);
      }
    }

    setResult({
      original_text: fullItem.originalText,
      original_word_count: fullItem.originalWordCount,
      cleaned_text: fullItem.cleanedText || fullItem.originalText,
      n_sentences: fullItem.nSentences || (fullItem.sentences?.length || 1),
      sentences: fullItem.sentences || [],
      extracted_text: fullItem.extractedText || fullItem.originalText,
      extracted_word_count: fullItem.extractedWordCount ?? fullItem.originalWordCount,
      extracted_indices: fullItem.extractedIndices || [],
      extracted_scores: fullItem.extractedScores || [],
      extraction_time: fullItem.extractionTime || 0,
      summary: fullItem.summary,
      summary_word_count: fullItem.summaryWordCount,
      abstraction_time: fullItem.abstractionTime || 0,
      compression_ratio: fullItem.compressionRatio,
      total_time: fullItem.totalTime,
    });

    // Sinkronkan kembali form input agar pengguna melihat artikel yang sedang diinspeksi
    if (fullItem.inputType === 'url' && fullItem.sourceUrl) {
      setInputMode('url');
      setUrlInput(fullItem.sourceUrl);
      setScrapedText(fullItem.originalText || '');
      setTextInput('');
    } else {
      setInputMode('text');
      setTextInput(fullItem.originalText || '');
      setUrlInput('');
      setScrapedText('');
    }

    setActiveTab('summarizer');

    setTimeout(() => {
      const el = document.getElementById('pipeline-results');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden bg-bg-deep">
      <BoltBackground />

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        historyCount={historyCount}
      />

      <main className="flex-1 w-full relative z-10">

        {/* Error Banner */}
        {errorMessage && (
          <div className="max-w-page mx-auto px-4 sm:px-6 lg:px-8 pt-4">
            <div className="p-4 rounded-card-sm bg-bg-card border border-danger/40 text-text-secondary text-sm flex items-start space-x-3 animate-fade-in">
              <AlertCircle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-semibold text-text-primary block mb-0.5">Terjadi Kendala:</span>
                <span>{errorMessage}</span>
              </div>
              <button onClick={() => setErrorMessage('')} className="text-xs text-text-tertiary hover:text-text-secondary">Tutup</button>
            </div>
          </div>
        )}

        {/* Tab: Summarizer */}
        {activeTab === 'summarizer' && (
          <div>
            {/* ═══ HERO SECTION — bolt.new style indigo glow ═══ */}
            <div className="bolt-hero-gradient">
              <div className="relative z-10 flex flex-col items-center justify-center pt-16 sm:pt-24 pb-10 sm:pb-14 px-4">
                <h1
                  className="text-[40px] sm:text-[48px] lg:text-[56px] font-bold text-white text-center select-none"
                  style={{ letterSpacing: '-1.2px', lineHeight: 1.15, fontFamily: 'var(--font-inter), Inter, sans-serif' }}
                >
                  Ada{' '}
                  <span
                    className="italic inline-block"
                    style={{
                      background: 'linear-gradient(135deg, #7fbcf6 0%, #ffffff 50%, #7fbcf6 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      paddingRight: '0.14em',
                      paddingLeft: '0.02em',
                      paddingBottom: '0.04em',
                      marginRight: '-0.06em',
                      overflow: 'visible',
                    }}
                  >
                    berita
                  </span>{' '}
                  apa hari ini?
                </h1>
              </div>

              {/* Input Card — centered below hero, bolt.new chat style */}
              <div className="relative z-10 px-4 sm:px-6 pb-12 sm:pb-16">
                <InputSection
                  inputMode={inputMode}
                  setInputMode={setInputMode}
                  textInput={textInput}
                  setTextInput={setTextInput}
                  urlInput={urlInput}
                  setUrlInput={setUrlInput}
                  scrapedText={scrapedText}
                  setScrapedText={setScrapedText}
                  onSummarize={handleSummarize}
                  isLoading={isLoading}
                  loadingStep={loadingStep}
                  onScrapeOnly={handleScrapeOnly}
                  isScraping={isScraping}
                />
              </div>
            </div>

            {/* Pipeline Results */}
            {result && (
              <div id="pipeline-results" className="max-w-page mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-6">
                <MetricsCards data={result} />
                <StepperPipeline result={result} />
              </div>
            )}
          </div>
        )}

        {/* Tab: History */}
        {activeTab === 'history' && (
          <div className="max-w-page mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <HistoryPanel onSelectHistoryItem={handleSelectHistoryItem} />
          </div>
        )}

        {/* Tab: About */}
        {activeTab === 'about' && (
          <div className="max-w-page mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <AboutModel />
          </div>
        )}

      </main>
    </div>
  );
}
