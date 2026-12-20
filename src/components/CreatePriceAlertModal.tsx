import {BellPlus, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {formatCurrency} from '../lib/format';
import type {PriceAlertCondition} from '../types';

interface CreatePriceAlertModalProps {
  stock: {symbol: string; name: string; price: number} | null;
  onClose: () => void;
  onSave: (rule: {
    symbol: string;
    name: string;
    condition: PriceAlertCondition;
    targetValue: number;
    referencePrice?: number;
  }) => void;
}

export function CreatePriceAlertModal({
  stock,
  onClose,
  onSave,
}: CreatePriceAlertModalProps) {
  const [condition, setCondition] = useState<PriceAlertCondition>('above');
  const [targetValue, setTargetValue] = useState('');

  useEffect(() => {
    if (stock) {
      setCondition('above');
      setTargetValue(String(Math.round(stock.price * 1.03 * 100) / 100));
    }
  }, [stock]);

  if (!stock) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md bg-white rounded-[24px] shadow-2xl border border-slate-200 p-6 fade-in">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <BellPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-extrabold text-slate-900">
                Set Price Alert · {stock.symbol.replace(/\.(NS|BO)$/i, '')}
              </h3>
              <p className="text-[11.5px] text-slate-500">
                Current price: <strong className="font-mono">{formatCurrency(stock.price)}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = Number(targetValue);
            if (!Number.isFinite(val) || val <= 0) return;
            onSave({
              symbol: stock.symbol,
              name: stock.name,
              condition,
              targetValue: val,
              referencePrice: stock.price,
            });
            onClose();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Trigger Condition
            </label>
            <select
              value={condition}
              onChange={(e) => {
                const c = e.target.value as PriceAlertCondition;
                setCondition(c);
                if (c === 'drop_pct') setTargetValue('5');
                else if (c === 'below')
                  setTargetValue(String(Math.round(stock.price * 0.95 * 100) / 100));
                else setTargetValue(String(Math.round(stock.price * 1.03 * 100) / 100));
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-medium outline-none focus:border-blue-600 focus:bg-white cursor-pointer"
            >
              <option value="above">Price rises ABOVE (₹)</option>
              <option value="below">Price falls BELOW (₹)</option>
              <option value="drop_pct">Drops more than (%)</option>
            </select>
          </div>

          <div>
            <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              {condition === 'drop_pct' ? 'Drop Percentage (%)' : 'Target Price (₹)'}
            </label>
            <input
              type="number"
              step={condition === 'drop_pct' ? '0.5' : '0.05'}
              min="0.1"
              required
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-mono outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-[12.5px] font-bold hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-[12.5px] font-bold hover:bg-blue-700 cursor-pointer"
            >
              Create Alert
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
