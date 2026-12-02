'use client';

import React from 'react';
import { FileText, Zap, TrendingDown } from 'lucide-react';

export default function MetricsCards({ data }) {
  if (!data) return null;

  const {
    original_word_count = 0,
    extracted_word_count = 0,
    summary_word_count = 0,
    compression_ratio = 0,
    n_sentences = 0,
    extracted_indices = [],
  } = data;

  const reductionPercent = Math.max(0, 100 - (compression_ratio || 0)).toFixed(1);

  const cards = [
    {
      label: 'Rasio Kompresi',
      icon: TrendingDown,
      iconColor: 'text-brand',
      value: `${compression_ratio}%`,
      sub: `-${reductionPercent}%`,
      subColor: 'text-success',
      desc: 'Panjang ringkasan vs teks asli',
    },
    {
      label: 'Transformasi Kata',
      icon: FileText,
      iconColor: 'text-teal',
      value: summary_word_count,
      valueSuffix: 'kata',
      sub: `dari ${original_word_count}`,
      subColor: 'text-text-tertiary',
      desc: `Tahap ekstraktif: ${extracted_word_count} kata`,
    },
    {
      label: 'Seleksi Kalimat',
      icon: Zap,
      iconColor: 'text-violet',
      value: extracted_indices.length,
      valueSuffix: `/ ${n_sentences}`,
      sub: 'Top-k 60%',
      subColor: 'text-text-tertiary',
      desc: 'Sentralitas graf semantik PageRank',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 animate-fade-in select-none">
      {cards.map(({ label, icon: Icon, iconColor, value, valueSuffix, sub, subColor, desc }) => (
        <div key={label} className="bolt-card p-4 sm:p-5 flex flex-col justify-between group">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-medium text-text-tertiary uppercase tracking-wider">
                {label}
              </span>
              <div className="h-7 w-7 rounded-lg bg-bg-elevated border border-border-subtle flex items-center justify-center group-hover:border-border-primary transition-colors">
                <Icon className={`h-3.5 w-3.5 ${iconColor}`} />
              </div>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="font-mono text-2xl sm:text-3xl font-semibold text-text-primary tracking-tight">
                {value}
              </span>
              {valueSuffix && (
                <span className="font-mono text-xs text-text-tertiary">{valueSuffix}</span>
              )}
              {sub && (
                <span className={`font-mono text-xs ${subColor}`}>{sub}</span>
              )}
            </div>
          </div>
          <p className="text-[11px] text-text-tertiary mt-3 pt-3 border-t border-border-subtle">
            {desc}
          </p>
        </div>
      ))}
    </div>
  );
}
