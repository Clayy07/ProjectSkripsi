'use client';

import React from 'react';

/**
 * BoltBackground replicates the signature Bolt.new planetary horizon / mountain dome aesthetic:
 * 1. Deep solid black space base (#0a0a0f).
 * 2. High, steep curvature ("lebih cembung dan menukik tajam di sisi kiri dan kanan").
 * 3. A bold, solid white horizon line (2.5px solid #ffffff) distinctly separating the dark planet from the glow.
 * 4. Multi-layered glow (Lapis 1: bright white/cyan near rim, Lapis 2 & 3: deep blue with large blur spreading upwards).
 * 5. Ultra-smooth fade out to pure black at the top with zero clipping or harsh cutoff.
 * 
 * All elements are pointer-events-none and positioned behind content (z-0).
 */
export default function BoltBackground() {
  return (
    <div
      className="absolute top-0 left-0 right-0 h-[900px] pointer-events-none overflow-hidden select-none z-0"
      aria-hidden="true"
    >
      {/* ── Layer A: Broad Atmospheric Soft Diffusion (Fade out smoothly to #0a0a0f at the top) ── */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1800px] h-[800px] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 48% at 50% 40%, rgba(20, 140, 252, 0.38) 0%, rgba(20, 68, 140, 0.22) 42%, rgba(20, 68, 140, 0.06) 68%, transparent 85%)',
        }}
      />
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[700px] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 50% 38% at 50% 44%, rgba(127, 188, 246, 0.32) 0%, rgba(20, 140, 252, 0.16) 45%, transparent 75%)',
        }}
      />

      {/* ── Layer B: Precision Steep Planetary Curve & Multi-Layered Glow ── */}
      <svg
        viewBox="0 0 1920 900"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1920px] h-[900px] max-w-none overflow-visible"
        preserveAspectRatio="none"
      >
        <defs>
          {/* Semicircle mountain aurora gradient rising upwards from the curve */}
          <linearGradient id="horizon-aurora-rise" x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor="#148cfc" stopOpacity="0.85" />
            <stop offset="25%" stopColor="#148cfc" stopOpacity="0.5" />
            <stop offset="55%" stopColor="#14448c" stopOpacity="0.25" />
            <stop offset="85%" stopColor="#14448c" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#0a0a0f" stopOpacity="0" />
          </linearGradient>

          {/* Core mountain peak halo directly above the apex */}
          <radialGradient id="horizon-peak-glow" cx="50%" cy="56%" r="50%">
            <stop offset="0%" stopColor="#7fbcf6" stopOpacity="0.6" />
            <stop offset="30%" stopColor="#148cfc" stopOpacity="0.4" />
            <stop offset="65%" stopColor="#14448c" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0a0a0f" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ── 1. High Mountain Dome Aurora: Semicircle arching UPWARDS from the curve ── */}
        <path
          d="M -400 850 Q 960 -290 2320 850 Q 960 -600 -400 850 Z"
          fill="url(#horizon-aurora-rise)"
          style={{ filter: 'blur(55px)' }}
        />

        {/* ── 2. Peak Semicircle Atmosphere: Concentrated upward dome glow at the crest ── */}
        <path
          d="M -200 850 Q 960 -290 2120 850 Q 960 -420 -200 850 Z"
          fill="url(#horizon-peak-glow)"
          style={{ filter: 'blur(38px)' }}
        />

        {/* ── 3. Multi-Layered Ridge Glow Strokes (Following the steep curve) ── */}
        {/* Lapis 3: Deep blue atmosphere dengan blur dan spread sangat besar */}
        <path
          d="M -400 850 Q 960 -290 2320 850"
          stroke="#14448c"
          strokeWidth="240"
          strokeLinecap="round"
          opacity="0.55"
          style={{ filter: 'blur(80px)' }}
        />
        <path
          d="M -400 850 Q 960 -290 2320 850"
          stroke="#14448c"
          strokeWidth="140"
          strokeLinecap="round"
          opacity="0.7"
          style={{ filter: 'blur(50px)' }}
        />

        {/* Lapis 2: Electric brand blue glow */}
        <path
          d="M -400 850 Q 960 -290 2320 850"
          stroke="#148cfc"
          strokeWidth="70"
          strokeLinecap="round"
          opacity="0.85"
          style={{ filter: 'blur(25px)' }}
        />
        <path
          d="M -400 850 Q 960 -290 2320 850"
          stroke="#148cfc"
          strokeWidth="36"
          strokeLinecap="round"
          opacity="0.9"
          style={{ filter: 'blur(12px)' }}
        />

        {/* Lapis 1: Biru sangat terang dan putih dekat garis horizon dengan blur kecil */}
        <path
          d="M -400 850 Q 960 -290 2320 850"
          stroke="#7fbcf6"
          strokeWidth="18"
          strokeLinecap="round"
          opacity="0.95"
          style={{ filter: 'blur(6px)' }}
        />
        <path
          d="M -400 850 Q 960 -290 2320 850"
          stroke="#bfe3ff"
          strokeWidth="8"
          strokeLinecap="round"
          opacity="0.9"
          style={{ filter: 'blur(2.5px)' }}
        />

        {/* ── 4. Solid Black Planet Dome Ground: Blocks all glow beneath the curve ── */}
        <path
          d="M -400 850 Q 960 -290 2320 850 L 2320 1200 L -400 1200 Z"
          fill="#0a0a0f"
        />

        {/* ── 5. Garis Horizon Putih Solid yang Tegas (2.5px solid #ffffff) ── */}
        <path
          d="M -400 850 Q 960 -290 2320 850"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="1"
        />
      </svg>
    </div>
  );
}
