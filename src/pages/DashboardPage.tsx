import {
  AlertTriangle,
  ArrowUpRight,
  BellPlus,
  Bookmark,
  BookmarkCheck,
  Clock,
  History,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {MiniSparkline} from '../components/MiniSparkline';
import {
  formatCurrency,
  formatPct,
  formatShortDate,
  formatTimeStamp,
} from '../lib/format';
import type {RecentListing, StockAnalysis} from '../types';

interface DashboardPageProps {
  stocks: StockAnalysis[];
  threeDayWinners: StockAnalysis[];
  recentListings: RecentListing[];
  loading: boolean;
  error: string | null;
  asOf: string | null;
  watchlist: string[];
  alertJoneSymbols: string[];
  alertJoneRedCount: number;
  activePriceAlertsCount: number;
  onRefresh: () => void;
  onToggleWatchlist: (symbol: string, name?: string) => void;
  onAddToAlertJone: (stock: {symbol: string; name: string; price?: number}) => void;
  onOpenPriceAlertModal: (symbol: string, name: string, price: number) => void;
  onOpenHistory: (symbol: string) => void;
  onNavigateAlertJone: () => void;
}

type StreakFilter = '3d' | 'strong' | '4d' | 'all';

export function DashboardPage({
  stocks,
  threeDayWinners,
  recentListings,
  loading,
  error,
  asOf,
  watchlist,
  alertJoneSymbols,
  alertJoneRedCount,
  activePriceAlertsCount,
  onRefresh,
  onToggleWatchlist,
  onAddToAlertJone,
  onOpenPriceAlertModal,
  onOpenHistory,
  onNavigateAlertJone,
}: DashboardPageProps) {
  const [streakFilter, setStreakFilter] = useState<StreakFilter>('3d');
  const [onlyProfitableIpos, setOnlyProfitableIpos] = useState(true);

  const filteredMomentum = useMemo(() => {
    if (streakFilter === '3d') return threeDayWinners;
    if (streakFilter === '4d') return stocks.filter((s) => s.profitStreak >= 4);
    if (streakFilter === 'strong') {
      return stocks.filter(
        (s) => s.profitStreak >= 3 && s.continuation.level === 'Strong',
      );
    }
    return stocks;
  }, [stocks, threeDayWinners, streakFilter]);

  const strongContinuationCount = useMemo(
    () => threeDayWinners.filter((s) => s.continuation.level === 'Strong').length,
    [threeDayWinners],
  );

  const profitableRecentListings = useMemo(
    () => recentListings.filter((r) => r.isProfitable),
    [recentListings],
  );

  const displayedListings = useMemo(
    () => (onlyProfitableIpos ? profitableRecentListings : recentListings),
    [onlyProfitableIpos, profitableRecentListings, recentListings],
  );

  return (
    <div className="space-y-6">
      {/* Page Head */}
      <div className="flex flex-wrap items-end justify-between gap-4 fade-in">
        <div>
          <h1 className="text-[24px] font-extrabold tracking-tight text-slate-900">
            sharePerfact Dashboard
          </h1>
          <p className="text-[13px] text-slate-500 mt-1">
            3 din se lagatar profit wale shares, continuation outlook, aur last 1 month ke newly listed profitable stocks.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500 bg-white border border-slate-200 px-3.5 py-2 rounded-full whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {asOf ? `As of ${formatTimeStamp(asOf)}` : 'Loading live feed…'}
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-[12px] font-bold hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-[12.5px] font-medium text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-1 rounded-lg bg-red-600 text-white text-[11.5px] font-bold hover:bg-red-700 cursor-pointer whitespace-nowrap"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 Vibrant Gradient KPI Cards matching reference template */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="grad-orange rounded-[24px] p-5 text-white shadow-sm hover:-translate-y-1 hover:shadow-xl transition-all duration-200 fade-in">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-[13px] bg-white/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-white/80">
              {stocks.length} tracked
            </span>
          </div>
          <div className="text-[12px] font-semibold text-white/85 mb-1">
            3-Day Profit Streak
          </div>
          <div className="text-[28px] font-extrabold tracking-tight font-mono tabular-nums mb-1.5">
            {loading && stocks.length === 0 ? '—' : threeDayWinners.length}
          </div>
          <div className="text-[11.5px] font-medium text-white/80">
            Shares green for 3+ sessions
          </div>
        </div>

        <div
          className="grad-teal rounded-[24px] p-5 text-white shadow-sm hover:-translate-y-1 hover:shadow-xl transition-all duration-200 fade-in"
          style={{animationDelay: '40ms'}}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-[13px] bg-white/20 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-white/80">
              Strong trend
            </span>
          </div>
          <div className="text-[12px] font-semibold text-white/85 mb-1">
            Likely to Continue
          </div>
          <div className="text-[28px] font-extrabold tracking-tight font-mono tabular-nums mb-1.5">
            {loading && stocks.length === 0 ? '—' : strongContinuationCount}
          </div>
          <div className="text-[11.5px] font-medium text-white/80">
            DMA + volume + RSI aligned
          </div>
        </div>

        <div
          className="grad-blue rounded-[24px] p-5 text-white shadow-sm hover:-translate-y-1 hover:shadow-xl transition-all duration-200 fade-in"
          style={{animationDelay: '80ms'}}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-[13px] bg-white/20 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-white/80">
              {recentListings.length} total IPOs
            </span>
          </div>
          <div className="text-[12px] font-semibold text-white/85 mb-1">
            New Listings in Profit
          </div>
          <div className="text-[28px] font-extrabold tracking-tight font-mono tabular-nums mb-1.5">
            {loading && recentListings.length === 0
              ? '—'
              : profitableRecentListings.length}
          </div>
          <div className="text-[11.5px] font-medium text-white/80">
            Listed within last 1 month
          </div>
        </div>

        <button
          type="button"
          onClick={onNavigateAlertJone}
          className="grad-navy rounded-[24px] p-5 text-white shadow-sm hover:-translate-y-1 hover:shadow-xl transition-all duration-200 text-left cursor-pointer fade-in"
          style={{animationDelay: '120ms'}}
        >
          <div className="flex items-center justify-between mb-4">
            <div
              className={`w-10 h-10 rounded-[13px] flex items-center justify-center ${
                alertJoneRedCount > 0 ? 'bg-red-500/80' : 'bg-white/20'
              }`}
            >
              <ShieldAlert className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-white/80">
              {activePriceAlertsCount} price alerts
            </span>
          </div>
          <div className="text-[12px] font-semibold text-white/85 mb-1">
            AlertJone High Alert
          </div>
          <div className="text-[28px] font-extrabold tracking-tight font-mono tabular-nums mb-1.5">
            {alertJoneRedCount}
          </div>
          <div className="text-[11.5px] font-medium text-white/80">
            {alertJoneRedCount > 0
              ? 'Tap to review red alert shares'
              : 'All AlertJone shares monitored'}
          </div>
        </button>
      </div>

      {/* PANEL 1: 3-Day Continuous Profit Stocks */}
      <section className="bg-white border border-slate-200 rounded-[24px] p-5 sm:p-6 shadow-xs fade-in">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-[16px] font-extrabold text-slate-900">
              3-Day Continuous Profit Shares &amp; Future Outlook
            </h2>
            <p className="text-[12px] text-slate-500 mt-0.5">
              Shares closing green for 3+ consecutive sessions, with technical continuation signals (5/20-DMA, RSI-14, volume).
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {(
              [
                {id: '3d', label: `3D+ Profit (${threeDayWinners.length})`},
                {id: 'strong', label: `Strong Outlook (${strongContinuationCount})`},
                {
                  id: '4d',
                  label: `4D+ Streak (${stocks.filter((s) => s.profitStreak >= 4).length})`,
                },
                {id: 'all', label: `All Market (${stocks.length})`},
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStreakFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  streakFilter === tab.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading && stocks.length === 0 ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filteredMomentum.length === 0 ? (
          <div className="py-12 text-center">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <TrendingUp className="w-5 h-5" />
            </div>
            <p className="text-[13.5px] font-bold text-slate-900">
              No shares currently match this streak filter
            </p>
            <p className="text-[12px] text-slate-500 mt-1 mb-4">
              Switch to &ldquo;All Market&rdquo; to inspect all tracked NSE shares and their current trend.
            </p>
            <button
              type="button"
              onClick={() => setStreakFilter('all')}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-[12px] font-bold hover:bg-slate-800 cursor-pointer"
            >
              Show All Tracked Shares
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full min-w-[820px] border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Share
                  </th>
                  <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Price
                  </th>
                  <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    1D Change
                  </th>
                  <th className="text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Streak &amp; 5D Trend
                  </th>
                  <th className="text-center text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5 w-28">
                    7D Chart
                  </th>
                  <th className="text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Continue Outlook
                  </th>
                  <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMomentum.map((stock) => {
                  const inWatchlist = watchlist.includes(stock.symbol);
                  const inAlertJone = alertJoneSymbols.includes(stock.symbol);
                  const isPos = stock.dayChangePct >= 0;
                  const last5 = stock.last7Days.slice(-5);

                  return (
                    <tr
                      key={stock.symbol}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-2.5">
                        <button
                          type="button"
                          onClick={() => onOpenHistory(stock.symbol)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13px] font-extrabold text-slate-900 font-mono group-hover:text-blue-600 transition-colors">
                              {stock.displaySymbol}
                            </span>
                            <span className="text-[10.5px] font-medium text-slate-400">
                              {stock.exchange}
                            </span>
                          </div>
                          <div className="text-[11.5px] text-slate-500 max-w-[190px] truncate mt-0.5">
                            {stock.name}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[13px] font-bold text-slate-900">
                        {formatCurrency(stock.currentPrice, stock.currency)}
                      </td>
                      <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[12.5px] font-bold">
                        <span className={isPos ? 'text-emerald-600' : 'text-red-600'}>
                          {formatPct(stock.dayChangePct)}
                        </span>
                      </td>
                      <td className="py-3 px-2.5">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1" title="Last 5 sessions">
                            {last5.map((c) => (
                              <span
                                key={c.date}
                                title={`${c.date}: ${formatPct(c.changePct)}`}
                                className={`w-2.5 h-5 rounded-[4px] ${
                                  c.changePct > 0
                                    ? 'bg-emerald-500'
                                    : c.changePct < 0
                                      ? 'bg-red-400'
                                      : 'bg-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                          <div className="text-[11.5px] leading-tight">
                            {stock.profitStreak > 0 ? (
                              <div className="font-bold text-emerald-700 font-mono tabular-nums">
                                {stock.profitStreak}D Green ({formatPct(stock.streakReturnPct)})
                              </div>
                            ) : stock.lossStreak > 0 ? (
                              <div className="font-bold text-red-600 font-mono tabular-nums">
                                {stock.lossStreak}D Red ({formatPct(stock.streakReturnPct)})
                              </div>
                            ) : (
                              <div className="font-medium text-slate-500">Flat</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-2.5 w-28">
                        <MiniSparkline
                          candles={stock.last7Days}
                          positive={
                            stock.last7Days.length >= 2
                              ? stock.last7Days[stock.last7Days.length - 1].close >=
                                stock.last7Days[0].close
                              : isPos
                          }
                          height={36}
                        />
                      </td>
                      <td className="py-3 px-2.5 max-w-[230px]">
                        <div
                          className={`inline-flex items-center gap-1 text-[11.5px] font-bold ${
                            stock.continuation.level === 'Strong'
                              ? 'text-emerald-700'
                              : stock.continuation.level === 'Moderate'
                                ? 'text-blue-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {stock.continuation.level === 'Strong' ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : stock.continuation.level === 'Caution' ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          )}
                          {stock.continuation.summary}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {stock.continuation.signals.join(' · ') || 'Tracking trend'}
                        </div>
                      </td>
                      <td className="py-3 px-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleWatchlist(stock.symbol, stock.name)}
                            title={inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                              inWatchlist
                                ? 'bg-blue-50 border-blue-200 text-blue-600'
                                : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            {inWatchlist ? (
                              <BookmarkCheck className="w-3.5 h-3.5" />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5" />
                            )}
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
                            title={inAlertJone ? 'In AlertJone' : 'Add to AlertJone'}
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                              inAlertJone
                                ? 'bg-red-50 border-red-200 text-red-600'
                                : 'bg-white border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600'
                            }`}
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
                            className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-orange-50 hover:text-orange-600 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <BellPlus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* PANEL 2: Recently Listed Shares (Last 1 Month) with Profit */}
      <section className="bg-white border border-slate-200 rounded-[24px] p-5 sm:p-6 shadow-xs fade-in">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-[16px] font-extrabold text-slate-900">
              Recently Listed Shares (Last 1 Month)
            </h2>
            <p className="text-[12px] text-slate-500 mt-0.5">
              NSE &amp; BSE stocks listed in the past 30 days with live profit / loss since listing open price.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setOnlyProfitableIpos(true)}
              className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap cursor-pointer transition-all ${
                onlyProfitableIpos
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              In Profit ({profitableRecentListings.length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyProfitableIpos(false)}
              className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap cursor-pointer transition-all ${
                !onlyProfitableIpos
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Listed ({recentListings.length})
            </button>
          </div>
        </div>

        {loading && recentListings.length === 0 ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : displayedListings.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[13px] font-bold text-slate-900">
              No newly listed shares are currently above listing open
            </p>
            <p className="text-[12px] text-slate-500 mt-1 mb-3">
              Toggle &ldquo;All Listed&rdquo; to view every recent listing and its live return.
            </p>
            <button
              type="button"
              onClick={() => setOnlyProfitableIpos(false)}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-[12px] font-bold cursor-pointer"
            >
              Show All Recent Listings
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full min-w-[780px] border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Share &amp; Sector
                  </th>
                  <th className="text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Listed On
                  </th>
                  <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Listing Open
                  </th>
                  <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Current Price
                  </th>
                  <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Profit / Loss
                  </th>
                  <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    1D Change
                  </th>
                  <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2.5">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedListings.map((item) => {
                  const inWatchlist = watchlist.includes(item.symbol);
                  return (
                    <tr
                      key={item.symbol}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-2.5">
                        <button
                          type="button"
                          onClick={() => onOpenHistory(item.symbol)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13px] font-extrabold text-slate-900 font-mono group-hover:text-blue-600">
                              {item.displaySymbol}
                            </span>
                            <span className="text-[10.5px] text-slate-400 font-medium">
                              {item.exchange} · {item.board}
                            </span>
                          </div>
                          <div className="text-[11.5px] text-slate-500 mt-0.5 truncate max-w-[230px]">
                            {item.name} · {item.sector}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-2.5 text-[12px] text-slate-600 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">
                          {formatShortDate(item.listingDate)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {item.daysSinceListing}d ago
                        </div>
                      </td>
                      <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[12.5px] text-slate-600">
                        {formatCurrency(item.listingPrice, item.currency)}
                      </td>
                      <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[13px] font-bold text-slate-900">
                        {formatCurrency(item.currentPrice, item.currency)}
                      </td>
                      <td className="py-3 px-2.5 text-right font-mono tabular-nums">
                        <div
                          className={`inline-flex items-center gap-1 text-[12.5px] font-extrabold ${
                            item.isProfitable ? 'text-emerald-600' : 'text-red-600'
                          }`}
                        >
                          {item.isProfitable ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5" />
                          )}
                          {formatPct(item.profitPct)}
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            item.isProfitable ? 'text-emerald-600/80' : 'text-red-500/80'
                          }`}
                        >
                          {item.profitAmount >= 0 ? '+' : ''}
                          {formatCurrency(item.profitAmount, item.currency)}
                        </div>
                      </td>
                      <td
                        className={`py-3 px-2.5 text-right font-mono tabular-nums text-[12px] font-bold ${
                          item.dayChangePct >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {formatPct(item.dayChangePct)}
                      </td>
                      <td className="py-3 px-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleWatchlist(item.symbol, item.name)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                              inWatchlist
                                ? 'bg-blue-50 border-blue-200 text-blue-600'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {inWatchlist ? 'Saved' : '+ Watch'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenHistory(item.symbol)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                          >
                            History
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
