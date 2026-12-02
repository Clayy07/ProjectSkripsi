'use client';

import React from 'react';
import { FileText, Globe, Sparkles, Trash2, ArrowRight, Loader2 } from 'lucide-react';

export default function InputSection({
  inputMode,
  setInputMode,
  textInput,
  setTextInput,
  urlInput,
  setUrlInput,
  scrapedText = '',
  setScrapedText = () => { },
  onSummarize,
  isLoading,
  loadingStep,
  onScrapeOnly,
  isScraping,
}) {
  const wordCount = textInput.trim() ? textInput.trim().split(/\s+/).length : 0;
  const charCount = textInput.length;
  const scrapedWordCount = scrapedText?.trim() ? scrapedText.trim().split(/\s+/).length : 0;

  return (
    <div className="bolt-card p-0 overflow-hidden max-w-content mx-auto w-full">
      {/* Textarea / URL Input */}
      <div className="p-4 sm:p-5">
        {inputMode === 'text' ? (
          <div className="relative">
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Tempel atau ketik artikel berita Bahasa Indonesia di sini..."
              rows={4}
              style={{ fontSize: '15px', lineHeight: '24px', minHeight: '96px' }}
              className="w-full bg-transparent border-none text-[15px] text-text-primary placeholder-text-tertiary focus:outline-none font-sans resize-none caret-[#148cfc] block p-0"
            />
            {textInput && (
              <button
                onClick={() => setTextInput('')}
                className="absolute top-1 right-1 p-1.5 rounded-lg text-text-tertiary hover:text-danger hover:bg-danger/10 transition-colors"
                title="Hapus Teks"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-tertiary">
                <Globe className="h-4 w-4" />
              </div>
              <input
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (!e.target.value) setScrapedText('');
                }}
                placeholder="https://www.liputan6.com/... atau portal berita lainnya"
                className="w-full bg-bg-input border border-border-primary rounded-input pl-10 pr-9 py-2.5 text-sm text-text-primary placeholder-text-tertiary focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand/25 transition-all caret-[#148cfc]"
              />
              {urlInput && (
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput('');
                    setScrapedText('');
                  }}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-tertiary hover:text-danger transition-colors"
                  title="Hapus URL"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Scrape button */}
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onScrapeOnly}
                disabled={isScraping || !urlInput.trim()}
                className="btn-secondary text-xs"
              >
                {isScraping ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
                    <span>Mengekstrak...</span>
                  </>
                ) : (
                  <span>Pratinjau Isi Artikel</span>
                )}
              </button>
              {scrapedText && (
                <button
                  type="button"
                  onClick={() => setScrapedText('')}
                  className="p-1.5 rounded-lg text-text-tertiary hover:text-danger hover:bg-danger/10 transition-colors"
                  title="Hapus Pratinjau Scraper"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Scraped preview */}
            {scrapedText && (
              <div className="pt-3 border-t border-border-primary space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-text-tertiary">
                  <span className="text-text-secondary font-sans font-medium">Hasil Scraper:</span>
                  <span>{scrapedWordCount} kata</span>
                </div>
                <textarea
                  value={scrapedText}
                  onChange={(e) => setScrapedText(e.target.value)}
                  rows={3}
                  style={{ fontSize: '13px', lineHeight: '20px' }}
                  className="w-full bg-bg-input border border-border-primary rounded-input p-3 text-xs text-text-primary placeholder-text-tertiary font-mono resize-y focus:outline-none focus:border-brand caret-[#148cfc] block"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom toolbar */}
      <div className="px-4 sm:px-5 py-3 border-t border-border-primary flex items-center justify-between gap-3 bg-bg-deep/50">
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          {/* Mode switcher pills */}
          <div className="flex p-0.5 rounded-lg bg-bg-elevated border border-border-subtle text-[11px] select-none shrink-0">
            <button
              onClick={() => setInputMode('text')}
              className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md transition-all font-medium ${inputMode === 'text'
                ? 'bg-bg-input text-text-primary border border-border-primary shadow-sm'
                : 'text-text-tertiary hover:text-text-secondary'
                }`}
            >
              <FileText className="h-3 w-3" />
              <span>Teks</span>
            </button>
            <button
              onClick={() => setInputMode('url')}
              className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md transition-all font-medium ${inputMode === 'url'
                ? 'bg-bg-input text-text-primary border border-border-primary shadow-sm'
                : 'text-text-tertiary hover:text-text-secondary'
                }`}
            >
              <Globe className="h-3 w-3" />
              <span>URL</span>
            </button>
          </div>

          {/* Word counter */}
          {inputMode === 'text' && (
            <span className="text-[11px] font-mono text-text-tertiary hidden sm:inline whitespace-nowrap shrink-0">
              {wordCount} kata · {charCount} karakter
            </span>
          )}
        </div>

        {/* CTA Button */}
        <button
          type="button"
          onClick={onSummarize}
          disabled={
            isLoading ||
            (inputMode === 'text' ? !textInput.trim() : (!urlInput.trim() && !scrapedText?.trim()))
          }
          className={`btn-primary text-sm shrink-0 transition-all duration-200 ${isLoading
              ? 'w-20 py-2 px-0 !opacity-100 !cursor-wait !shadow-[0_0_20px_rgba(20,140,252,0.35)]'
              : 'py-2 px-5'
            }`}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-white" />
          ) : (
            <>
              <span>Ringkas Berita</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
