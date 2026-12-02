'use client';

import React from 'react';
import { Cpu, History, BookOpen } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, historyCount = 0 }) {
  const tabs = [
    { id: 'summarizer', label: 'Dashboard', icon: Cpu },
    { id: 'history', label: 'Riwayat', icon: History, badge: historyCount },
    { id: 'about', label: 'Arsitektur Model', icon: BookOpen },
  ];

  return (
    <header className="sticky top-0 z-40 bg-bg-deep/60 backdrop-blur-md">
      <div className="max-w-page mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center h-[50px]">

          {/* Center Nav — clean text and icons without enclosing box */}
          <nav className="flex items-center gap-5 sm:gap-7 select-none">
            {tabs.map(({ id, label, icon: Icon, badge }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`py-1.5 text-[13px] font-medium transition-all duration-150 flex items-center space-x-1.5 ${
                    isActive
                      ? 'text-white'
                      : 'text-text-tertiary hover:text-text-secondary'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-brand' : ''}`} />
                  <span>{label}</span>
                  {badge > 0 && (
                    <span className="font-mono text-[10px] h-4 min-w-[16px] px-1.5 rounded-full bg-brand/15 text-brand border border-brand/25 flex items-center justify-center">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

        </div>
      </div>
    </header>
  );
}
