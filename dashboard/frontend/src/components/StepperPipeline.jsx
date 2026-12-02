'use client';

import React, { useState } from 'react';
import { Sparkles, FileText, Copy, Check, Layers, Clock } from 'lucide-react';

export default function StepperPipeline({ result }) {
  const [activeStage, setActiveStage] = useState('final');
  const [copied, setCopied] = useState(false);

  if (!result) return null;

  const handleCopy = () => {
    if (!result?.summary) return;
    navigator.clipboard.writeText(result.summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bolt-card p-5 sm:p-6 space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-border-primary pb-4 select-none">
        <div>
          <div className="flex items-center space-x-2">
            <Layers className="h-4 w-4 text-text-secondary" />
            <h2 className="text-sm sm:text-base font-semibold text-text-primary">
              Hasil Pipeline
            </h2>
          </div>
          <p className="text-[11px] text-text-tertiary mt-0.5">
            Inspeksi tahap ekstraktif dan ringkasan abstraktif akhir
          </p>
        </div>

        {/* Stage toggle */}
        <div className="flex p-0.5 rounded-lg bg-bg-elevated border border-border-subtle text-xs font-medium select-none">
          <button
            onClick={() => setActiveStage('final')}
            className={`px-3 py-1.5 rounded-md transition-all flex items-center space-x-1.5 ${activeStage === 'final'
                ? 'bg-bg-input text-text-primary border border-border-primary shadow-sm'
                : 'text-text-tertiary hover:text-text-secondary'
              }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-violet"></span>
            <span>Ringkasan Akhir</span>
          </button>
          <button
            onClick={() => setActiveStage('extractive')}
            className={`px-3 py-1.5 rounded-md transition-all flex items-center space-x-1.5 ${activeStage === 'extractive'
                ? 'bg-bg-input text-text-primary border border-border-primary shadow-sm'
                : 'text-text-tertiary hover:text-text-secondary'
              }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-teal"></span>
            <span>Tahap Ekstraktif</span>
          </button>
        </div>
      </div>

      {/* Final summary */}
      {activeStage === 'final' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bolt-card-elevated p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div className="flex items-center space-x-2 font-mono text-[11px]">
                <span className="h-2 w-2 rounded-full bg-violet"></span>
                <span className="text-text-secondary font-medium uppercase tracking-wider">
                  mT5-base + LoRA
                </span>
              </div>
              <div className="flex items-center space-x-3">
                {result.total_time && (
                  <div className="hidden sm:flex items-center space-x-1 font-mono text-[11px] text-text-tertiary">
                    <Clock className="h-3 w-3" />
                    <span>{result.total_time}s</span>
                  </div>
                )}
                <button onClick={handleCopy} className="btn-secondary text-xs py-1 px-2.5">
                  {copied ? (
                    <><Check className="h-3.5 w-3.5 text-success" /><span className="text-success">Tersalin</span></>
                  ) : (
                    <><Copy className="h-3.5 w-3.5" /><span>Salin</span></>
                  )}
                </button>
              </div>
            </div>

            <p className="text-[15px] text-text-primary leading-relaxed font-sans">
              {result.summary}
            </p>
          </div>
        </div>
      )}

      {/* Extractive stage */}
      {activeStage === 'extractive' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bolt-card-elevated p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div className="flex items-center space-x-2 font-mono text-[11px]">
                <span className="h-2 w-2 rounded-full bg-teal"></span>
                <span className="text-text-secondary font-medium uppercase tracking-wider">
                  TextRank + IndoSBERT
                </span>
              </div>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-bg-deep text-text-secondary border border-border-primary">
                {result.extracted_indices?.length || 0} dari {result.n_sentences} kalimat ({result.extracted_word_count} kata)
              </span>
            </div>

            <p className="text-sm text-text-secondary leading-relaxed font-sans p-3 rounded-lg bg-bg-deep border border-border-subtle">
              {result.extracted_text}
            </p>
          </div>

          {/* Sentence scores */}
          {result.extracted_scores && result.extracted_scores.length > 0 && (
            <div className="space-y-2">
              <span className="text-[11px] font-medium text-text-tertiary uppercase tracking-wider block">
                Skor PageRank per Kalimat:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {result.extracted_indices?.map((idx, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-bg-elevated border border-border-subtle text-xs font-mono">
                    <span className="text-text-secondary">Kalimat #{idx + 1}</span>
                    <span className="text-text-tertiary">
                      Score: <strong className="text-success">{result.extracted_scores[i]}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
