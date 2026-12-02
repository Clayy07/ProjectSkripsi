'use client';

import React, { useState } from 'react';

export default function RobotMascot({ className = '' }) {
  const [isHovered, setIsHovered] = useState(false);
  const [showSpeech, setShowSpeech] = useState(false);

  return (
    <div
      className={`relative select-none pointer-events-auto cursor-pointer group ${className}`}
      onMouseEnter={() => {
        setIsHovered(true);
        setShowSpeech(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        setShowSpeech(false);
      }}
      onClick={() => setShowSpeech((prev) => !prev)}
      title="Scanner Bot — Asisten Pemindai & Peringkas Berita 🤖📄"
    >
      {/* Speech Bubble on Hover / Click */}
      {showSpeech && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-paper-white text-graphite-ink px-3 py-1.5 rounded-nav text-[11px] font-semibold whitespace-nowrap shadow-card border border-cloud-mist animate-fade-in z-30">
          <span>Memindai berita... 📄🔍</span>
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-paper-white border-r border-b border-cloud-mist rotate-45"></div>
        </div>
      )}

      {/* Scanner Bot Standing Clearly Behind the Card */}
      <div
        className="transition-transform duration-300 ease-out"
        style={{
          transform: isHovered ? 'translateY(-6px)' : 'translateY(0px)',
          animation: 'robotIdleFloat 4s ease-in-out infinite',
        }}
      >
        <img
          src="/scanner_bot.png"
          alt="Scanner Bot Mascot"
          className="w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-[0_6px_14px_rgba(255,94,36,0.22)] [image-rendering:pixelated]"
        />
      </div>
    </div>
  );
}
