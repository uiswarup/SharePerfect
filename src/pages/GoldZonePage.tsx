import {
  AlertCircle,
  Bell,
  Bookmark,
  BookmarkCheck,
  Gem,
  Info,
  LineChart,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {MiniSparkline} from '../components/MiniSparkline';
import {formatCurrency, formatPct} from '../lib/format';
import type {GoldZoneStock} from '../types';

type GoldFilter =
  | 'prime'
  | 'deep_discount'
  | 'under_150'
  | 'under_100'
  | 'under_50'
  | 'all';

interface GoldZonePageProps {
  stocks: GoldZoneStock[];
  loading: boolean;
  error: string | null;
  asOf: string | null;
  watchlist: string[];
  onRefresh: () => void;
  onToggleWatchlist: (symbol: string, name?: string) => void;
  onOpenPriceAlertModal: (symbol: string, name: string, price: number) => void;
  onOpenHistory: (symbol: string) => void;
}

const FILTER_OPTIONS: Array<{id: GoldFilter; label: string}> = [
  {id: 'prime', label: 'Top Gold Picks'},
  {id: 'deep_discount', label: 'Deep Discount 25%+'},
  {id: 'under_150', label: 'Under ₹150'},
  {id: 'under_100', label: 'Under ₹100'},
  {id: 'under_50', label: 'Under ₹50'},
  {id: 'all', label: 'All Under ₹200'},
];

export function GoldZonePage({
  stocks,
  loading,
  error,
  asOf,
  watchlist,
  onRefresh,
  onToggleWatchlist,
  onOpenPriceAlertModal,
  onOpenHistory,
}: GoldZonePageProps) {
  const [filter, setFilter] = useState<GoldFilter>('all');

  const summary = useMemo(() => {
    const primeCount = stocks.filter((s) => s.tier === 'Prime Pick').length;
    const avgDiscount =
      stocks.length > 0
        ? stocks.reduce((acc, s) => acc + s.discountFrom52WHighPct, 0) / stocks.length
        : 0;
    const bestUpside = stocks.reduce<GoldZoneStock | null>(
      (best, cur) =>
        !best || cur.upsideTo52WHighPct > best.upsideTo52WHighPct ? cur : best,
      null,
    );
    return {
      total: stocks.length,
      primeCount,
      avgDiscount,
      bestUpside,
    };
  }, [stocks]);

  const filteredStocks = useMemo(() => {
    switch (filter) {
      case 'prime':
        return stocks.filter((s) => s.tier === 'Prime Pick' || s.goldScore >= 68);
      case 'deep_discount':
        return stocks.filter((s) => s.discountFrom52WHighPct >= 25);
      case 'under_150':
        return stocks.filter((s) => s.currentPrice < 150);
      case 'under_100':
        return stocks.filter((s) => s.currentPrice < 100);
      case 'under_50':
        return stocks.filter((s) => s.currentPrice < 50);
      default:
        return stocks;
    }
  }, [stocks, filter]);

  const updatedLabel = useMemo(() => {
    if (!asOf) return 'Live NSE feed';
    const d = new Date(asOf);
    if (Number.isNaN(d.getTime())) return 'Live NSE feed';
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }, [asOf]);

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D97706] to-[#F59E0B] text-white flex items-center justify-center shadow-lg shadow-amber-500/25 shrink-0">
            <Gem className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-[24px] sm:text-[26px] font-extrabold tracking-tight text-slate-900 leading-tight">
              GOLDZone
            </h1>
            <p className="text-[13.5px] text-slate-500 mt-0.5 max-w-2xl">
              Strong &amp; established NSE companies jo abhi{' '}
              <span className="font-semibold text-amber-700">under ₹200</span> me apne
              52-week high se saste mil rahe hain — with upside recovery signals.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-[11.5px] font-semibold text-slate-500 bg-white border border-slate-200 px-3 py-2 rounded-xl whitespace-nowrap">
            Updated {updatedLabel}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white text-[12.5px] font-bold shadow-md shadow-amber-500/20 hover:brightness-105 transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Scan
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-[20px] p-5 text-white bg-gradient-to-br from-[#B45309] via-[#D97706] to-[#F59E0B] shadow-lg shadow-amber-600/15">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-100">
            Strong Picks Under ₹200
          </div>
          <div className="mt-2 text-[30px] font-extrabold tracking-tight tabular-nums leading-none">
            {summary.total}
          </div>
          <div className="mt-2 text-[12px] text-amber-50/90">
            Live NSE price strictly below ₹200
          </div>
        </div>

        <div className="rounded-[20px] p-5 bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Prime Picks
          </div>
          <div className="mt-2 text-[30px] font-extrabold tracking-tight text-slate-900 tabular-nums leading-none">
            {summary.primeCount}
          </div>
          <div className="mt-2 text-[12px] text-emerald-700 font-semibold">
            High quality + strong discount setup
          </div>
        </div>

        <div className="rounded-[20px] p-5 bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Avg Discount vs 52W High
          </div>
          <div className="mt-2 text-[30px] font-extrabold tracking-tight text-amber-700 tabular-nums leading-none">
            -{summary.avgDiscount.toFixed(1)}%
          </div>
          <div className="mt-2 text-[12px] text-slate-500">
            Lower than each stock’s own peak
          </div>
        </div>

        <div className="rounded-[20px] p-5 bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Highest Upside to 52W High
          </div>
          <div className="mt-2 text-[26px] font-extrabold tracking-tight text-emerald-700 tabular-nums leading-none">
            {summary.bestUpside
              ? `+${summary.bestUpside.upsideTo52WHighPct.toFixed(0)}%`
              : '—'}
          </div>
          <div className="mt-2 text-[12px] text-slate-600 font-semibold truncate">
            {summary.bestUpside
              ? `${summary.bestUpside.displaySymbol} · Now ${formatCurrency(summary.bestUpside.currentPrice)}`
              : 'Scanning live NSE prices'}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            const isUnder50 = opt.id === 'under_50';
            const under50Count = isUnder50
              ? stocks.filter((s) => s.currentPrice < 50).length
              : 0;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-bold transition cursor-pointer whitespace-nowrap border ${
                  active
                    ? isUnder50
                      ? 'bg-gradient-to-r from-[#059669] to-[#10B981] text-white border-emerald-600 shadow-sm shadow-emerald-600/20'
                      : 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : isUnder50
                      ? 'bg-emerald-50/80 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200'
                }`}
              >
                <span>{opt.label}</span>
                {isUnder50 && under50Count > 0 && (
                  <span
                    className={`text-[10.5px] font-extrabold px-1.5 py-0.5 rounded-md tabular-nums ${
                      active
                        ? 'bg-white/25 text-white'
                        : 'bg-emerald-200/80 text-emerald-900'
                    }`}
                  >
                    {under50Count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="text-[12px] font-semibold text-slate-500">
          Showing <span className="text-slate-900 font-bold">{filteredStocks.length}</span>{' '}
          of {stocks.length} shares
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-center gap-3 text-red-800 text-[13px] font-medium">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
          <span>{error}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="ml-auto px-3 py-1.5 rounded-lg bg-red-600 text-white text-[12px] font-bold cursor-pointer hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && stocks.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-[24px] bg-white border border-slate-200/80 p-5 h-[300px] animate-pulse"
            >
              <div className="flex justify-between">
                <div className="space-y-2">
                  <div className="h-5 w-28 bg-slate-200 rounded-md" />
                  <div className="h-3.5 w-48 bg-slate-100 rounded-md" />
                </div>
                <div className="h-8 w-20 bg-slate-200 rounded-md" />
              </div>
              <div className="mt-8 h-16 bg-slate-100 rounded-xl" />
              <div className="mt-5 h-24 bg-amber-50/70 rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredStocks.length === 0 && (
        <div className="rounded-[24px] bg-white border border-slate-200/80 p-10 text-center">
          <Gem className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h3 className="text-[16px] font-bold text-slate-900">
            Is filter me abhi koi share match nahi hua
          </h3>
          <p className="text-[13px] text-slate-500 mt-1">
            All Under ₹200 select karein ya Refresh Scan dabayein.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-4 px-4 py-2 rounded-xl bg-amber-600 text-white text-[12.5px] font-bold cursor-pointer hover:bg-amber-700"
          >
            Show All Under ₹200
          </button>
        </div>
      )}

      {/* Cards Grid */}
      {filteredStocks.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {filteredStocks.map((stock) => {
            const isWatched = watchlist.includes(stock.symbol);
            const isPrime = stock.tier === 'Prime Pick';
            const isValue = stock.tier === 'Value Buy';
            const dayPositive = stock.dayChangePct >= 0;

            return (
              <div
                key={stock.symbol}
                onClick={() => onOpenHistory(stock.symbol)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenHistory(stock.symbol);
                  }
                }}
                className={`group rounded-[24px] bg-white border p-5 transition-all cursor-pointer flex flex-col gap-4 hover:shadow-lg ${
                  isPrime
                    ? 'border-amber-300/90 hover:border-amber-400 shadow-sm shadow-amber-500/5'
                    : 'border-slate-200/80 hover:border-amber-300'
                }`}
              >
                {/* Top Row: Identity + Tier + Live Price */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[18px] font-extrabold text-slate-900 tracking-tight">
                        {stock.displaySymbol}
                      </span>
                      <span className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500">
                        {stock.exchange} · {stock.sector}
                      </span>
                      <span
                        className={`text-[10.5px] font-extrabold px-2 py-0.5 rounded-md whitespace-nowrap ${
                          isPrime
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : isValue
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {stock.tier}
                      </span>
                    </div>
                    <div className="text-[12.5px] text-slate-500 truncate mt-0.5">
                      {stock.name}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[22px] font-extrabold text-slate-900 tabular-nums font-mono leading-tight">
                      {formatCurrency(stock.currentPrice, stock.currency)}
                    </div>
                    <div
                      className={`text-[12px] font-bold tabular-nums font-mono mt-0.5 ${
                        dayPositive ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {formatPct(stock.dayChangePct)} today
                    </div>
                  </div>
                </div>

                {/* Middle Metrics + 52W Range Bar + Sparkline */}
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-4 items-center">
                  <div className="space-y-3">
                    {/* Key Numbers Row */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Gold Score
                        </div>
                        <div className="text-[15px] font-extrabold text-amber-700 tabular-nums mt-0.5">
                          {stock.goldScore}/99
                        </div>
                      </div>
                      <div className="rounded-xl bg-amber-50/70 border border-amber-100 px-3 py-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700/80">
                          Vs 52W High
                        </div>
                        <div className="text-[15px] font-extrabold text-amber-800 tabular-nums mt-0.5">
                          -{stock.discountFrom52WHighPct.toFixed(1)}%
                        </div>
                      </div>
                      <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 px-3 py-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/80">
                          Upside Scope
                        </div>
                        <div className="text-[15px] font-extrabold text-emerald-700 tabular-nums mt-0.5">
                          +{stock.upsideTo52WHighPct.toFixed(0)}%
                        </div>
                      </div>
                    </div>

                    {/* 52W Low–High Range Bar */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 tabular-nums font-mono mb-1.5">
                        <span>52W Low {formatCurrency(stock.week52Low, stock.currency)}</span>
                        <span className="text-slate-700 font-sans font-bold">
                          Range position: {Math.round(stock.positionIn52WRangePct)}%
                        </span>
                        <span>High {formatCurrency(stock.week52High, stock.currency)}</span>
                      </div>
                      <div className="relative h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-amber-600"
                          style={{width: `${Math.max(4, Math.min(100, stock.positionIn52WRangePct))}%`}}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 7-Day Trend Sparkline */}
                  <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      7-Day Trend
                    </div>
                    <MiniSparkline
                      candles={stock.last7Days}
                      positive={
                        stock.last7Days.length >= 2
                          ? stock.last7Days[stock.last7Days.length - 1].close >=
                            stock.last7Days[0].close
                          : dayPositive
                      }
                      height={48}
                    />
                  </div>
                </div>

                {/* Bottom Explanation Box: Strong Quality + Low Rate + Upside Reasons */}
                <div className="rounded-2xl bg-gradient-to-br from-amber-50/80 to-emerald-50/50 border border-amber-200/70 p-3.5 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-[12.5px] leading-relaxed text-slate-700">
                      <span className="font-bold text-slate-900">Kyun Strong &amp; Rate Kam: </span>
                      {stock.companyStrength}. {stock.valueSummary}
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div className="text-[12.5px] leading-relaxed text-emerald-900">
                      <span className="font-bold">Aage Badhne Ke Aasar: </span>
                      {stock.upsideReasons.join(' · ')}
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div
                  className="flex flex-wrap items-center gap-2 pt-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onOpenHistory(stock.symbol)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-[12px] font-bold hover:bg-blue-700 transition cursor-pointer whitespace-nowrap"
                  >
                    <LineChart className="w-3.5 h-3.5" />
                    Chart &amp; Levels
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleWatchlist(stock.symbol, stock.name)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-bold border transition cursor-pointer whitespace-nowrap ${
                      isWatched
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {isWatched ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5" />
                        Saved in Watchlist
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        + Watchlist
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenPriceAlertModal(stock.symbol, stock.name, stock.currentPrice)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-slate-700 border border-slate-200 text-[12px] font-bold hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200 transition cursor-pointer whitespace-nowrap"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    Alert
                  </button>

                  {stock.rsi14 !== null && (
                    <span className="ml-auto text-[11px] font-semibold text-slate-500 tabular-nums font-mono whitespace-nowrap">
                      RSI {stock.rsi14.toFixed(0)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl bg-slate-100/80 border border-slate-200/70 px-4 py-3 text-[12px] text-slate-600">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          GOLDZone scores established NSE stocks currently under ₹200 using live price,
          discount from 52-week high, and technical recovery signals. Yeh sirf informational
          analysis hai — investment se pehle apna research zaroor karein.
        </p>
      </div>
    </div>
  );
}
