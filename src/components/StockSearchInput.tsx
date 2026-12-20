import {BookmarkPlus, Loader2, Plus, Search} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {SearchResultItem} from '../types';

interface StockSearchInputProps {
  placeholder?: string;
  onSelect: (item: SearchResultItem) => void;
  actionLabel?: string;
  secondaryLabel?: string;
  onSecondaryAction?: (item: SearchResultItem) => void;
  shortcutHint?: string;
  className?: string;
  compact?: boolean;
  allowDirectAdd?: boolean;
}

export function StockSearchInput({
  placeholder = 'Search NSE/BSE shares (e.g. TCS, Reliance, SBIN)…',
  onSelect,
  actionLabel,
  secondaryLabel,
  onSecondaryAction,
  shortcutHint,
  className = '',
  compact = false,
  allowDirectAdd = false,
}: StockSearchInputProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (shortcutHint && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [shortcutHint]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        const data = (await res.json()) as {results?: SearchResultItem[]};
        if (!cancelled) {
          setResults(data.results ?? []);
          setOpen(true);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const handleChoose = (item: SearchResultItem) => {
    onSelect(item);
    setQuery('');
    setOpen(false);
  };

  const handleDirectTicker = () => {
    const clean = query.trim().toUpperCase().replace(/[^A-Z0-9.\-&]/g, '');
    if (clean.length < 2) return;
    const symbol = clean.includes('.') ? clean : `${clean}.NS`;
    handleChoose({
      symbol,
      displaySymbol: symbol.replace(/\.(NS|BO)$/i, ''),
      name: symbol,
      exchange: symbol.endsWith('.BO') ? 'BSE' : 'NSE',
      type: 'EQUITY',
    });
  };

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <div
        className={`flex items-center gap-2.5 bg-white border border-slate-200 rounded-xl transition-all focus-within:border-blue-600 focus-within:ring-3 focus-within:ring-blue-600/10 ${
          compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
        }`}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
        ) : (
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
        )}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => {
            if (results.length > 0 || query.trim().length >= 2) setOpen(true);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (results.length > 0) {
                handleChoose(results[0]);
              } else if (allowDirectAdd) {
                handleDirectTicker();
              }
            }
          }}
          placeholder={placeholder}
          className="w-full bg-transparent outline-none text-[13px] font-medium text-slate-900 placeholder:text-slate-400"
        />
        {shortcutHint && !query && (
          <kbd className="hidden sm:inline-block text-[10px] font-semibold text-slate-400 bg-slate-50 border border-slate-200 rounded-md px-1.5 py-0.5 whitespace-nowrap shrink-0">
            {shortcutHint}
          </kbd>
        )}
      </div>

      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/10 overflow-hidden">
          {loading && results.length === 0 ? (
            <div className="px-4 py-4 text-xs text-slate-500 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
              Searching live markets…
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                No match found for &ldquo;{query.trim()}&rdquo;.
              </span>
              {allowDirectAdd && (
                <button
                  type="button"
                  onClick={handleDirectTicker}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-700 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Try {query.trim().toUpperCase()}.NS
                </button>
              )}
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto py-1.5">
              {results.map((item) => (
                <div
                  key={item.symbol}
                  className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handleChoose(item)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-bold text-slate-900 font-mono">
                        {item.displaySymbol}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {item.exchange}
                      </span>
                    </div>
                    <div className="text-[11.5px] text-slate-500 truncate mt-0.5">
                      {item.name}
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onSecondaryAction && secondaryLabel && (
                      <button
                        type="button"
                        onClick={() => {
                          onSecondaryAction(item);
                          setQuery('');
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-[11px] font-bold hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        {secondaryLabel}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleChoose(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      {actionLabel ? (
                        <>
                          <Plus className="w-3 h-3" />
                          {actionLabel}
                        </>
                      ) : (
                        'View'
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
