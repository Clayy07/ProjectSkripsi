'use client';

import React, { useState, useEffect } from 'react';
import { History, Trash2, ArrowUpRight, FileText, RefreshCw } from 'lucide-react';

export default function HistoryPanel({ onSelectHistoryItem }) {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dbConnected, setDbConnected] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/history?limit=30');
      const data = await res.json();
      setItems(data.items || []);
      setDbConnected(data.dbConnected !== false);
    } catch (err) {
      console.error('Fetch history error:', err);
      setDbConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchHistory();
  }, []);

  const handleDeleteItem = async (e, id) => {
    e.stopPropagation();
    if (!confirm('Yakin ingin menghapus item riwayat ini?')) return;
    try {
      await fetch(`/api/history/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (selectedItem?.id === id) setSelectedItem(null);
    } catch (err) {
      alert('Gagal menghapus item: ' + err.message);
    }
  };

  const handleClearAll = async () => {
    if (!confirm('Yakin ingin menghapus seluruh riwayat ringkasan?')) return;
    try {
      await fetch('/api/history', { method: 'DELETE' });
      setItems([]);
      setSelectedItem(null);
    } catch (err) {
      alert('Gagal menghapus riwayat: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Left: History List */}
        <div className="lg:col-span-1 bolt-card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border-primary pb-3">
            <div className="flex items-center space-x-2">
              <History className="h-4 w-4 text-text-secondary" />
              <span className="text-sm font-semibold text-text-primary">Riwayat ({items.length})</span>
            </div>
            <div className="flex items-center space-x-2">
              <button onClick={fetchHistory} className="p-1.5 rounded-lg bg-bg-elevated hover:bg-bg-input text-text-tertiary hover:text-text-secondary border border-border-subtle transition-colors" title="Segarkan">
                <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
              {items.length > 0 && (
                <button onClick={handleClearAll} className="text-[11px] text-text-tertiary hover:text-danger transition-colors flex items-center space-x-1">
                  <Trash2 className="h-3 w-3" /><span>Hapus</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {isLoading ? (
              <div className="py-12 text-center text-xs font-mono text-text-tertiary">Memuat riwayat...</div>
            ) : items.length === 0 ? (
              <div className="py-12 text-center text-xs text-text-tertiary space-y-2">
                <FileText className="h-7 w-7 mx-auto opacity-20" />
                <p>Belum ada riwayat tersimpan.</p>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className={`p-3 rounded-card-sm border text-left cursor-pointer transition-all ${selectedItem?.id === item.id
                      ? 'bg-bg-elevated border-brand/30 shadow-sm'
                      : 'bg-bg-deep/50 border-border-subtle hover:border-border-primary hover:bg-bg-elevated/50'
                    }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-text-tertiary mb-1.5">
                    <span className="px-1.5 py-0.5 rounded-md bg-bg-card border border-border-subtle text-text-secondary text-[10px]">
                      {item.inputType === 'url' ? 'URL' : 'TEKS'}
                    </span>
                    <span>{new Date(item.createdAt).toLocaleDateString('id-ID', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-xs text-text-primary line-clamp-2 leading-relaxed mb-2">{item.summaryPreview}</p>
                  <div className="flex items-center justify-between text-[11px] font-mono text-text-tertiary pt-1.5 border-t border-border-subtle">
                    <span>{item.originalWordCount} → {item.summaryWordCount} kata</span>
                    <button onClick={(e) => handleDeleteItem(e, item.id)} className="text-text-tertiary hover:text-danger p-1 rounded transition-colors" title="Hapus">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Detail */}
        <div className="lg:col-span-2 bolt-card p-5 sm:p-6">
          {selectedItem ? (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center justify-between border-b border-border-primary pb-4">
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-text-primary">
                    Detail Inferensi
                  </h3>
                  <p className="font-mono text-[11px] text-text-tertiary mt-0.5">
                    {new Date(selectedItem.createdAt).toLocaleString('id-ID')}
                  </p>
                </div>
                {onSelectHistoryItem && (
                  <button onClick={() => onSelectHistoryItem(selectedItem)} className="btn-primary text-xs py-1.5 px-4">
                    <span>Buka Pipeline</span><ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Summary */}
              <div className="bolt-card-elevated p-4 sm:p-5 space-y-2">
                <div className="flex items-center space-x-2 text-[11px] text-violet font-medium uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-violet"></span>
                  <span>Ringkasan Model</span>
                </div>
                <p className="text-sm sm:text-[15px] text-text-primary leading-relaxed">{selectedItem.summary}</p>
              </div>

              {/* Source */}
              <div className="p-4 rounded-card-sm bg-bg-deep border border-border-subtle space-y-2">
                <span className="text-[11px] text-text-tertiary uppercase tracking-wider block font-medium">
                  Teks Sumber ({selectedItem.originalWordCount} kata)
                </span>
                <p className="text-xs text-text-secondary leading-relaxed max-h-56 overflow-y-auto">{selectedItem.originalText}</p>
              </div>

              {/* Meta */}
              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  { label: 'Kompresi', value: `${selectedItem.compressionRatio}%`, color: 'text-brand' },
                  { label: 'Waktu', value: `${selectedItem.totalTime}s`, color: 'text-text-primary' },
                  { label: 'Ringkasan', value: `${selectedItem.summaryWordCount} kata`, color: 'text-text-primary' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="p-3 rounded-card-sm bg-bg-deep border border-border-subtle">
                    <span className="font-mono text-[10px] text-text-tertiary uppercase block">{label}</span>
                    <span className={`font-mono text-sm font-semibold ${color} mt-1 block`}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-24 text-center text-text-tertiary space-y-3">
              <FileText className="h-10 w-10 mx-auto opacity-15" />
              <p className="text-sm font-medium text-text-secondary">Pilih item di panel kiri</p>
              <p className="text-xs font-mono text-text-tertiary max-w-sm mx-auto">
                Inspeksi artikel asli, ringkasan, dan metrik kompresi.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
