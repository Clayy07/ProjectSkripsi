'use client';

import React from 'react';
import { Cpu, Database, Network, CheckCircle2 } from 'lucide-react';

export default function AboutModel() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in select-none">

      {/* Header */}
      <div className="bolt-card p-6 sm:p-8 space-y-3">
        <div className="flex items-center space-x-2 text-[11px] text-brand font-medium uppercase tracking-widest">
          <span className="h-1.5 w-1.5 rounded-full bg-brand shadow-[0_0_6px_#148cfc]"></span>
          <span>Spesifikasi Model</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary leading-tight" style={{ letterSpacing: '-1.2px' }}>
          Model Hybrid Text Summarization
        </h1>
        <p className="text-sm text-text-tertiary leading-relaxed">
          Integrasi TextRank + IndoSBERT untuk seleksi kalimat dan mT5-base + LoRA untuk generasi ringkasan abstraktif berita Bahasa Indonesia.
        </p>
      </div>

      {/* 2-Stage Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {/* Stage 1 */}
        <div className="bolt-card p-5 sm:p-6 space-y-3.5 border-t-2 border-t-teal">
          <div className="flex items-center space-x-2.5">
            <div className="h-8 w-8 rounded-lg bg-teal/10 border border-teal/20 flex items-center justify-center">
              <Network className="h-4 w-4 text-teal" />
            </div>
            <div>
              <span className="font-mono text-[10px] text-teal uppercase tracking-wider block">Tahap 1</span>
              <h2 className="text-sm sm:text-base font-semibold text-text-primary">Ekstraktif (TextRank + IndoSBERT)</h2>
            </div>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            Mengekstrak kalimat paling representatif menggunakan vektor semantik <strong className="text-text-primary font-mono text-[11px]">firqaaa/indo-sentence-bert-base</strong> dan PageRank.
          </p>
          <ul className="text-xs text-text-tertiary space-y-2 pt-2 border-t border-border-subtle">
            {['Soft Personalized PageRank (γ = 0.75), d = 0.85', 'Top-k Adaptif 60% (min = 3, maks = 10 kalimat)', 'Cosine similarity semantik mereduksi token masukan'].map((t, i) => (
              <li key={i} className="flex items-start space-x-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal shrink-0 mt-0.5" />
                <span className="font-mono">{t}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Stage 2 */}
        <div className="bolt-card p-5 sm:p-6 space-y-3.5 border-t-2 border-t-violet">
          <div className="flex items-center space-x-2.5">
            <div className="h-8 w-8 rounded-lg bg-violet/10 border border-violet/20 flex items-center justify-center">
              <Cpu className="h-4 w-4 text-violet" />
            </div>
            <div>
              <span className="font-mono text-[10px] text-violet uppercase tracking-wider block">Tahap 2</span>
              <h2 className="text-sm sm:text-base font-semibold text-text-primary">Abstraktif (mT5-base + LoRA)</h2>
            </div>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            Menghasilkan ringkasan baru yang kohesif menggunakan <strong className="text-text-primary font-mono text-[11px]">google/mt5-base</strong> dengan Low-Rank Adaptation.
          </p>
          <ul className="text-xs text-text-tertiary space-y-2 pt-2 border-t border-border-subtle">
            {['LoRA Rank (r) = 16, Alpha (α) = 32 — Epoch 5 (1.77M params)', 'Beam Search = 4, Max Length = 128 token', 'Dataset: Liputan6 Corpus (23.994 artikel berita)'].map((t, i) => (
              <li key={i} className="flex items-start space-x-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-violet shrink-0 mt-0.5" />
                <span className="font-mono">{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Tech Stack */}
      <div className="bolt-card p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-semibold text-text-primary flex items-center space-x-2">
          <Database className="h-4 w-4 text-text-secondary" />
          <span>Arsitektur Sistem</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { title: 'Frontend', stack: 'Next.js App Router (React 19)', detail: 'Tailwind CSS + Lucide Icons' },
            { title: 'AI Inference', stack: 'FastAPI (Python 3.10)', detail: 'PyTorch, Transformers, PEFT' },
            { title: 'Database', stack: 'PostgreSQL (Neon Cloud)', detail: 'Prisma ORM Client v6' },
          ].map(({ title, stack, detail }) => (
            <div key={title} className="p-3.5 rounded-card-sm bg-bg-deep border border-border-subtle space-y-1">
              <div className="font-semibold text-text-primary text-sm">{title}</div>
              <div className="text-text-secondary text-xs">{stack}</div>
              <div className="text-text-tertiary font-mono text-[11px]">{detail}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
