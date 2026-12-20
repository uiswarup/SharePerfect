import {Briefcase, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {StockSearchInput} from './StockSearchInput';
import type {MyShareItem} from '../types';

interface AddMyShareModalProps {
  open: boolean;
  editing: MyShareItem | null;
  initialSymbol?: string;
  initialName?: string;
  initialPrice?: number;
  onClose: () => void;
  onSave: (input: {
    id?: string;
    symbol: string;
    name: string;
    buyPrice: number;
    quantity: number;
    buyDate?: string;
    notes?: string;
  }) => void;
}

export function AddMyShareModal({
  open,
  editing,
  initialSymbol,
  initialName,
  initialPrice,
  onClose,
  onSave,
}: AddMyShareModalProps) {
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [buyDate, setBuyDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setSymbol(editing.symbol);
      setName(editing.name);
      setBuyPrice(String(editing.buyPrice));
      setQuantity(String(editing.quantity));
      setBuyDate(editing.buyDate || '');
      setNotes(editing.notes || '');
    } else {
      setSymbol(initialSymbol || '');
      setName(initialName || '');
      setBuyPrice(initialPrice && initialPrice > 0 ? String(initialPrice) : '');
      setQuantity('1');
      setBuyDate(new Date().toISOString().slice(0, 10));
      setNotes('');
    }
  }, [open, editing, initialSymbol, initialName, initialPrice]);

  if (!open) return null;

  const investedPreview = (() => {
    const p = Number(buyPrice);
    const q = Number(quantity);
    if (Number.isFinite(p) && p > 0 && Number.isFinite(q) && q > 0) {
      return p * q;
    }
    return 0;
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSym = symbol.trim().toUpperCase();
    const priceNum = Number(buyPrice);
    const qtyNum = Number(quantity);

    if (!cleanSym) {
      setError('Pehle share search karke select karein.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError('Valid Buy Rate (₹) daalein.');
      return;
    }
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setError('Valid Quantity daalein.');
      return;
    }

    onSave({
      id: editing?.id,
      symbol: cleanSym,
      name: name.trim() || cleanSym.replace(/\.(NS|BO)$/i, ''),
      buyPrice: Math.round(priceNum * 100) / 100,
      quantity: Math.round(qtyNum * 100) / 100,
      buyDate: buyDate || undefined,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-sm fade-in">
      <div className="w-full max-w-md rounded-[24px] bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0F172A] to-[#1E293B] text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-extrabold leading-tight">
                {editing ? 'Edit My Share' : 'Add Share to My Shares'}
              </h2>
              <p className="text-[11px] text-slate-300">
                Buy rate &amp; quantity ke sath live P&amp;L track karein
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!editing ? (
            <div>
              <label className="block text-[11.5px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Share Name / NSE Symbol
              </label>
              <StockSearchInput
                placeholder="Search share (e.g. TATASTEEL, RVNL, SUZLON)…"
                allowDirectAdd
                actionLabel="Pick"
                onSelect={(item) => {
                  setSymbol(item.symbol);
                  setName(item.name);
                  setError(null);
                }}
              />
              {symbol && (
                <div className="mt-2 flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[12px]">
                  <span className="font-bold text-emerald-900">
                    {symbol.replace(/\.(NS|BO)$/i, '')}
                  </span>
                  <span className="text-emerald-700 truncate ml-2 max-w-[200px]">
                    {name}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Editing Holding
              </div>
              <div className="text-[14px] font-extrabold text-slate-900 mt-0.5">
                {editing.symbol.replace(/\.(NS|BO)$/i, '')}{' '}
                <span className="font-medium text-slate-500">· {editing.name}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Buy Rate (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={buyPrice}
                onChange={(e) => setBuyPrice(e.target.value)}
                placeholder="e.g. 142.50"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13.5px] font-bold font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Quantity
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 10"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13.5px] font-bold font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Buy Date
              </label>
              <input
                type="date"
                value={buyDate}
                onChange={(e) => setBuyDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-[12.5px] font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Invested
              </span>
              <span className="text-[14px] font-extrabold font-mono text-slate-900 tabular-nums mt-0.5">
                ₹{investedPreview.toLocaleString('en-IN', {maximumFractionDigits: 2})}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={180}
              placeholder="e.g. Long term hold, target ₹220"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-[12.5px] font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-[12.5px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#3B7BFF] text-white text-[12.5px] font-bold shadow-md shadow-blue-600/25 hover:brightness-105 cursor-pointer"
            >
              {editing ? 'Update Holding' : 'Save Share'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
