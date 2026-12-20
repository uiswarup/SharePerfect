import {
  Activity,
  BellPlus,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  LineChart,
  Pause,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {MiniSparkline} from '../components/MiniSparkline';
import {StockSearchInput} from '../components/StockSearchInput';
import {
  formatCurrency,
  formatDayLabel,
  formatPct,
  formatVolume,
} from '../lib/format';
import type {StockAnalysis} from '../types';

const POPULAR_SHARES: Array<{symbol: string; label: string; name: string}> = [
  {symbol: 'SBIN.NS', label: 'SBIN', name: 'State Bank of India'},
  {symbol: 'ICICIBANK.NS', label: 'ICICIBANK', name: 'ICICI Bank Limited'},
  {symbol: 'ITC.NS', label: 'ITC', name: 'ITC Limited'},
  {symbol: 'LT.NS', label: 'LT', name: 'Larsen & Toubro Limited'},
  {symbol: 'WIPRO.NS', label: 'WIPRO', name: 'Wipro Limited'},
  {symbol: 'SUNPHARMA.NS', label: 'SUNPHARMA', name: 'Sun Pharmaceutical'},
  {symbol: 'BAJFINANCE.NS', label: 'BAJFINANCE', name: 'Bajaj Finance Limited'},
  {symbol: 'MARUTI.NS', label: 'MARUTI', name: 'Maruti Suzuki India'},
  {symbol: 'AXISBANK.NS', label: 'AXISBANK', name: 'Axis Bank Limited'},
  {symbol: 'KOTAKBANK.NS', label: 'KOTAKBANK', name: 'Kotak Mahindra Bank'},
];

interface WatchlistPageProps {
  watchlist: string[];
  quotes: StockAnalysis[];
  loading: boolean;
  liveEnabled: boolean;
  refreshIntervalSec: number;
  secondsToNextSync: number;
  lastSyncedAt: string | null;
  onToggleLive: () => void;
  onChangeInterval: (sec: number) => void;
  onAddSymbol: (symbol: string, name?: string) => void;
  onRemoveSymbol: (symbol: string) => void;
  onRefresh: () => void;
  onAddToAlertJone: (stock: {symbol: string; name: string; price?: number}) => void;
  onOpenPriceAlertModal: (symbol: string, name: string, price: number) => void;
  onOpenHistory: (symbol: string) => void;
}

export function WatchlistPage({
  watchlist,
  quotes,
  loading,
  liveEnabled,
  refreshIntervalSec,
  secondsToNextSync,
  lastSyncedAt,
  onToggleLive,
  onChangeInterval,
  onAddSymbol,
  onRemoveSymbol,
  onRefresh,
  onAddToAlertJone,
  onOpenPriceAlertModal,
  onOpenHistory,
}: WatchlistPageProps) {
  const [expanded, setExpanded] = useState<string | null>(watchlist[0] ?? null);
  const [flashMap, setFlashMap] = useState<Record<string, 'up' | 'down'>>({});
  const prevPricesRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (!expanded && watchlist.length > 0) {
      setExpanded(watchlist[0]);
    }
  }, [watchlist, expanded]);

  // Detect live price ticks and briefly flash green/red
  useEffect(() => {
    const nextFlashes: Record<string, 'up' | 'down'> = {};
    for (const q of quotes) {
      const prev = prevPricesRef.current[q.symbol];
      if (prev !== undefined && prev !== q.currentPrice) {
        nextFlashes[q.symbol] = q.currentPrice > prev ? 'up' : 'down';
      }
      prevPricesRef.current[q.symbol] = q.currentPrice;
    }

    if (Object.keys(nextFlashes).length > 0) {
      setFlashMap((curr) => ({...curr, ...nextFlashes}));
      const timer = window.setTimeout(() => {
        setFlashMap({});
      }, 1100);
      return () => window.clearTimeout(timer);
    }
  }, [quotes]);

  const syncedClock = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '—';

  return (
    <div className="space-y-6">
      {/* Header with Live Feed Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 fade-in">
        <div>
          <h1 className="text-[24px] font-extrabold tracking-tight text-slate-900">
            Live Watchlist (Last 7 Days)
          </h1>
          <p className="text-[13px] text-slate-500 mt-1">
            Apne shares add karein — live price auto-refresh hota rahega, aur pichle 7 trading din ka pura breakdown milega.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleLive}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
              liveEnabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {liveEnabled ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            {liveEnabled ? `Live · ${secondsToNextSync}s` : 'Live Paused'}
          </button>

          <select
            aria-label="Live refresh interval"
            value={refreshIntervalSec}
            onChange={(e) => onChangeInterval(Number(e.target.value))}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-[12px] font-bold text-slate-700 outline-none focus:border-blue-600 cursor-pointer"
          >
            <option value={10}>Every 10s</option>
            <option value={15}>Every 15s</option>
            <option value={30}>Every 30s</option>
            <option value={60}>Every 60s</option>
          </select>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-[12px] font-bold hover:bg-blue-700 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Now
          </button>
        </div>
      </div>

      {/* Add Share Panel + Quick Add Popular Shares */}
      <div className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-xs fade-in space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <StockSearchInput
              placeholder="Share name ya ticker type karein (e.g. SBIN, IRCTC, TCS, RELIANCE)…"
              actionLabel="Add Live"
              allowDirectAdd
              onSelect={(item) => {
                onAddSymbol(item.symbol, item.name);
                setExpanded(item.symbol);
              }}
            />
          </div>
          <div className="flex items-center gap-2 text-[12px] font-semibold text-slate-500 whitespace-nowrap px-1">
            <Activity
              className={`w-3.5 h-3.5 ${liveEnabled ? 'text-emerald-600' : 'text-slate-400'}`}
            />
            <span>{watchlist.length} shares</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11.5px] text-slate-400">
              Updated {syncedClock}
            </span>
          </div>
        </div>

        {/* One-Click Quick Add Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 mr-1 whitespace-nowrap">
            Quick Add:
          </span>
          {POPULAR_SHARES.map((share) => {
            const added = watchlist.includes(share.symbol);
            return (
              <button
                key={share.symbol}
                type="button"
                onClick={() => {
                  if (!added) {
                    onAddSymbol(share.symbol, share.name);
                    setExpanded(share.symbol);
                  } else {
                    setExpanded(share.symbol);
                  }
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold font-mono transition-colors cursor-pointer whitespace-nowrap ${
                  added
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700'
                }`}
              >
                {added ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Plus className="w-3 h-3" />
                )}
                {share.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Watchlist Items with Live Prices & 7-Day Details */}
      {watchlist.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-[24px] py-16 px-6 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Bookmark className="w-5 h-5" />
          </div>
          <h3 className="text-[15px] font-bold text-slate-900">
            Your watchlist is empty
          </h3>
          <p className="text-[12.5px] text-slate-500 mt-1 max-w-md mx-auto">
            Search any share above or click a Quick Add share to monitor live prices and its full last 7 trading days performance.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {watchlist.map((symbol) => {
            const stock = quotes.find((q) => q.symbol === symbol);
            const isOpen = expanded === symbol;
            const flash = flashMap[symbol];

            if (!stock) {
              return (
                <div
                  key={symbol}
                  className="bg-white border border-slate-200 rounded-[24px] p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-[14px] font-bold text-slate-900 font-mono">
                      {symbol.replace(/\.(NS|BO)$/i, '')}
                    </div>
                    <div className="text-[12px] text-slate-400">
                      {loading
                        ? 'Fetching live price & last 7 days data…'
                        : 'Unable to fetch quote right now.'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onRefresh}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Retry
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSymbol(symbol)}
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            }

            const first7 = stock.last7Days[0];
            const last7 = stock.last7Days[stock.last7Days.length - 1];
            const net7Pct =
              first7 && first7.open > 0
                ? ((last7.close - first7.open) / first7.open) * 100
                : stock.dayChangePct;
            const positive7 = net7Pct >= 0;

            return (
              <div
                key={stock.symbol}
                className="bg-white border border-slate-200 rounded-[24px] shadow-xs overflow-hidden fade-in"
              >
                <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : stock.symbol)}
                    className="flex items-center gap-4 text-left flex-1 min-w-[220px] cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[15px] font-extrabold text-slate-900 font-mono">
                          {stock.displaySymbol}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">
                          {stock.exchange}
                        </span>
                        {stock.profitStreak >= 3 && (
                          <span className="text-[11px] font-bold text-emerald-700">
                            · {stock.profitStreak}D Green
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] text-slate-500 mt-0.5 truncate max-w-[260px]">
                        {stock.name}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                        H {formatCurrency(stock.dayHigh, stock.currency)} · L{' '}
                        {formatCurrency(stock.dayLow, stock.currency)} · Vol{' '}
                        {formatVolume(stock.volume)}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenHistory(stock.symbol)}
                    title="Open Chart & Key Levels"
                    className="w-28 hidden sm:block rounded-xl px-1.5 py-1 hover:bg-blue-50/70 transition-colors cursor-pointer"
                  >
                    <MiniSparkline
                      candles={stock.last7Days}
                      positive={positive7}
                      height={38}
                    />
                  </button>

                  <div className="flex items-center gap-5 sm:gap-6 font-mono tabular-nums">
                    <div
                      className={`text-right px-2.5 py-1 rounded-xl transition-colors duration-300 ${
                        flash === 'up'
                          ? 'bg-emerald-100 text-emerald-900'
                          : flash === 'down'
                            ? 'bg-red-100 text-red-900'
                            : 'bg-transparent'
                      }`}
                    >
                      <div className="text-[10.5px] font-sans font-semibold text-slate-400 uppercase tracking-wide">
                        Live Price
                      </div>
                      <div className="text-[15.5px] font-extrabold text-slate-900">
                        {formatCurrency(stock.currentPrice, stock.currency)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10.5px] font-sans font-semibold text-slate-400 uppercase tracking-wide">
                        1D Change
                      </div>
                      <div
                        className={`text-[13px] font-bold ${
                          stock.dayChangePct >= 0
                            ? 'text-emerald-600'
                            : 'text-red-600'
                        }`}
                      >
                        {formatPct(stock.dayChangePct)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10.5px] font-sans font-semibold text-slate-400 uppercase tracking-wide">
                        7D Net
                      </div>
                      <div
                        className={`inline-flex items-center gap-1 text-[13px] font-bold ${
                          positive7 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {positive7 ? (
                          <TrendingUp className="w-3.5 h-3.5" />
                        ) : (
                          <TrendingDown className="w-3.5 h-3.5" />
                        )}
                        {formatPct(net7Pct)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenHistory(stock.symbol)}
                      title="Open Chart & Key Levels"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <LineChart className="w-3.5 h-3.5" />
                      Chart
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAddToAlertJone({
                          symbol: stock.symbol,
                          name: stock.name,
                          price: stock.currentPrice,
                        })
                      }
                      title="Add to AlertJone"
                      className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-red-50 hover:text-red-600 flex items-center justify-center cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPriceAlertModal(
                          stock.symbol,
                          stock.name,
                          stock.currentPrice,
                        )
                      }
                      title="Set Price Alert"
                      className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-orange-50 hover:text-orange-600 flex items-center justify-center cursor-pointer"
                    >
                      <BellPlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSymbol(stock.symbol)}
                      title="Remove from Watchlist"
                      className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-400 hover:bg-red-50 hover:text-red-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : stock.symbol)}
                      aria-label={
                        isOpen ? 'Collapse 7-day details' : 'Expand 7-day details'
                      }
                      className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded 7-day OHLCV breakdown */}
                {isOpen && (
                  <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="text-[12px] font-bold text-slate-800">
                        Last 7 Trading Days Breakdown
                      </span>
                      <span className="text-[11.5px] text-slate-500">
                        RSI-14:{' '}
                        <strong className="font-mono text-slate-700">
                          {stock.rsi14 ?? '—'}
                        </strong>
                        {' · '}
                        20-DMA:{' '}
                        <strong className="font-mono text-slate-700">
                          {stock.sma20
                            ? formatCurrency(stock.sma20, stock.currency)
                            : '—'}
                        </strong>
                        {' · '}
                        Outlook:{' '}
                        <strong className="text-slate-700">
                          {stock.continuation.summary}
                        </strong>
                      </span>
                    </div>

                    <div className="overflow-x-auto bg-white border border-slate-200 rounded-2xl">
                      <table className="w-full min-w-[600px] border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100">
                            <th className="text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-4">
                              Date
                            </th>
                            <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-3">
                              Open
                            </th>
                            <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-3">
                              High
                            </th>
                            <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-3">
                              Low
                            </th>
                            <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-3">
                              Close
                            </th>
                            <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-3">
                              Change
                            </th>
                            <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-4">
                              Volume
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-[12.5px]">
                          {[...stock.last7Days].reverse().map((day) => (
                            <tr key={day.date} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-4 font-sans font-semibold text-slate-800">
                                {formatDayLabel(day.date)}
                                <span className="text-[11px] font-normal text-slate-400 ml-1.5">
                                  {day.date}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right text-slate-600">
                                {formatCurrency(day.open, stock.currency)}
                              </td>
                              <td className="py-2.5 px-3 text-right text-emerald-700">
                                {formatCurrency(day.high, stock.currency)}
                              </td>
                              <td className="py-2.5 px-3 text-right text-red-600">
                                {formatCurrency(day.low, stock.currency)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                                {formatCurrency(day.close, stock.currency)}
                              </td>
                              <td
                                className={`py-2.5 px-3 text-right font-bold ${
                                  day.changePct >= 0
                                    ? 'text-emerald-600'
                                    : 'text-red-600'
                                }`}
                              >
                                {formatPct(day.changePct)}
                              </td>
                              <td className="py-2.5 px-4 text-right text-slate-500">
                                {formatVolume(day.volume)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
