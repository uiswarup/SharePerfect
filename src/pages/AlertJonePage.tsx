import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  BellRing,
  Bookmark,
  CheckCircle2,
  History,
  RefreshCw,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {useState} from 'react';
import {MiniSparkline} from '../components/MiniSparkline';
import {formatCurrency, formatPct} from '../lib/format';
import type {AlertJoneItem, StockAnalysis} from '../types';

interface AlertJonePageProps {
  items: AlertJoneItem[];
  quotes: StockAnalysis[];
  loading: boolean;
  onUpdateRule: (symbol: string, name: string, patch: Partial<AlertJoneItem>) => void;
  onRemoveFromWatchlist: (symbol: string) => void;
  onOpenWatchlist: () => void;
  onCheckNow: () => void;
  onOpenHistory: (symbol: string) => void;
}

type OutlookTone = 'high_red' | 'drop_orange' | 'bullish_green' | 'neutral';

function buildFallReasons(stock: StockAnalysis, dropReason: string, breached: boolean): string[] {
  const reasons: string[] = [];
  if (breached) reasons.push(dropReason);
  for (const sig of stock.downsideRisk.signals) {
    if (!reasons.includes(sig)) reasons.push(sig);
  }
  if (stock.sma20 !== null && stock.currentPrice < stock.sma20) {
    const gap = (((stock.sma20 - stock.currentPrice) / stock.sma20) * 100).toFixed(1);
    const txt = `Price 20-DMA (${formatCurrency(stock.sma20, stock.currency)}) se ${gap}% neeche hai`;
    if (!reasons.some((r) => r.includes('20-DMA'))) reasons.push(txt);
  }
  if (reasons.length === 0) {
    reasons.push('Short-term selling pressure — support level par nazar rakhein.');
  }
  return reasons;
}

function buildRiseReasons(stock: StockAnalysis): string[] {
  const reasons: string[] = [];
  for (const sig of stock.continuation.signals) {
    if (!reasons.includes(sig)) reasons.push(sig);
  }
  if (stock.sma20 !== null && stock.currentPrice > stock.sma20) {
    const gap = (((stock.currentPrice - stock.sma20) / stock.sma20) * 100).toFixed(1);
    const txt = `Price 20-DMA (${formatCurrency(stock.sma20, stock.currency)}) se ${gap}% upar strong hai`;
    if (!reasons.some((r) => r.includes('20-DMA'))) reasons.push(txt);
  }
  if (stock.profitStreak >= 2 && !reasons.some((r) => r.toLowerCase().includes('streak'))) {
    reasons.push(`Lagatar ${stock.profitStreak} sessions se green close (${formatPct(stock.streakReturnPct)})`);
  }
  if (stock.dayChangePct > 0 && stock.volumeRatio >= 1.1 && !reasons.some((r) => r.toLowerCase().includes('volume'))) {
    reasons.push(`Buying volume average se ${Math.round((stock.volumeRatio - 1) * 100)}% zyada hai`);
  }
  if (reasons.length === 0) {
    reasons.push('Trend positive hai aur RSI healthy zone me support kar raha hai.');
  }
  return reasons;
}

export function AlertJonePage({
  items,
  quotes,
  loading,
  onUpdateRule,
  onRemoveFromWatchlist,
  onOpenWatchlist,
  onCheckNow,
  onOpenHistory,
}: AlertJonePageProps) {
  const [editingSymbol, setEditingSymbol] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editThreshold, setEditThreshold] = useState('5');

  const evaluated = items.map((item) => {
    const stock = quotes.find((q) => q.symbol === item.symbol);
    const hasBuyPrice = Boolean(item.buyPrice > 0 && stock);
    const dropVsBuyPct = hasBuyPrice && stock
      ? ((stock.currentPrice - item.buyPrice) / item.buyPrice) * 100
      : null;
    const dropVs5DPct = stock ? stock.dropFrom5DHighPct : 0;
    const dayDropPct = stock ? stock.dayChangePct : 0;

    const worstDropPct = Math.min(
      dropVsBuyPct ?? 0,
      dropVs5DPct,
      dayDropPct,
    );
    const threshold = item.dropThresholdPct || 5;
    const breached5Pct = Boolean(stock && worstDropPct <= -threshold);
    const isHighAlertRed = Boolean(
      stock &&
        (stock.downsideRisk.level === 'High' ||
          (breached5Pct && stock.downsideRisk.score >= 45)),
    );

    const isBullishGreen = Boolean(
      stock &&
        !isHighAlertRed &&
        !breached5Pct &&
        (stock.continuation.level === 'Strong' ||
          (stock.continuation.score >= 54 &&
            stock.downsideRisk.level === 'Low' &&
            stock.dayChangePct >= 0) ||
          stock.profitStreak >= 3),
    );

    const tone: OutlookTone = isHighAlertRed
      ? 'high_red'
      : breached5Pct
        ? 'drop_orange'
        : isBullishGreen
          ? 'bullish_green'
          : 'neutral';

    const dropReason =
      dropVsBuyPct !== null && dropVsBuyPct <= -threshold
        ? `Aapke buy price se ${Math.abs(dropVsBuyPct).toFixed(2)}% neeche aa chuka hai`
        : dayDropPct <= -threshold
          ? `Aaj ${Math.abs(dayDropPct).toFixed(2)}% gira hai`
          : dropVs5DPct <= -threshold
            ? `5-din ke high se ${Math.abs(dropVs5DPct).toFixed(2)}% neeche hai`
            : `${threshold}% drop limit ke andar safe hai`;

    const fallReasons = stock ? buildFallReasons(stock, dropReason, breached5Pct) : [];
    const riseReasons = stock ? buildRiseReasons(stock) : [];

    return {
      item,
      stock,
      dropVsBuyPct,
      worstDropPct,
      threshold,
      breached5Pct,
      isHighAlertRed,
      isBullishGreen,
      tone,
      dropReason,
      fallReasons,
      riseReasons,
    };
  });

  const highAlertCount = evaluated.filter((e) => e.isHighAlertRed).length;
  const breachedCount = evaluated.filter((e) => e.breached5Pct).length;
  const bullishCount = evaluated.filter((e) => e.isBullishGreen).length;

  const sortPriority: Record<OutlookTone, number> = {
    high_red: 0,
    drop_orange: 1,
    bullish_green: 2,
    neutral: 3,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 fade-in">
        <div>
          <h1 className="text-[24px] font-extrabold tracking-tight text-slate-900">
            AlertJone
          </h1>
          <p className="text-[13px] text-slate-500 mt-1">
            Yahan sirf wahi shares dikhte hain jo aapke <strong>Watchlist</strong> me hain — <strong className="text-red-600">Red</strong> matlab girne ke aasar, aur <strong className="text-emerald-700">Green</strong> matlab badhne ke aasar, saath me pura reason.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenWatchlist}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-[12px] font-bold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Bookmark className="w-3.5 h-3.5 text-blue-600" />
            Manage Watchlist
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onCheckNow}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 text-white text-[12px] font-bold hover:bg-red-700 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Check Alerts Now
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-[20px] p-5">
          <div className="text-[11.5px] font-semibold text-slate-500">
            Watchlist Shares Synced
          </div>
          <div className="text-[26px] font-extrabold text-slate-900 font-mono tabular-nums mt-1">
            {items.length}
          </div>
          <div className="text-[11.5px] text-slate-400 mt-0.5">
            Sirf Watchlist wale stocks
          </div>
        </div>

        <div
          className={`rounded-[20px] p-5 border ${
            bullishCount > 0
              ? 'bg-emerald-50 border-emerald-300'
              : 'bg-white border-slate-200'
          }`}
        >
          <div
            className={`text-[11.5px] font-semibold ${
              bullishCount > 0 ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            Green · Badhne Ke Aasar
          </div>
          <div
            className={`text-[26px] font-extrabold font-mono tabular-nums mt-1 ${
              bullishCount > 0 ? 'text-emerald-700' : 'text-slate-900'
            }`}
          >
            {bullishCount}
          </div>
          <div
            className={`text-[11.5px] mt-0.5 ${
              bullishCount > 0 ? 'text-emerald-600' : 'text-slate-400'
            }`}
          >
            Strong bullish signals
          </div>
        </div>

        <div
          className={`rounded-[20px] p-5 border ${
            breachedCount > 0
              ? 'bg-orange-50 border-orange-300'
              : 'bg-white border-slate-200'
          }`}
        >
          <div
            className={`text-[11.5px] font-semibold ${
              breachedCount > 0 ? 'text-orange-700' : 'text-slate-500'
            }`}
          >
            Dropped 5%+ (Notified)
          </div>
          <div
            className={`text-[26px] font-extrabold font-mono tabular-nums mt-1 ${
              breachedCount > 0 ? 'text-orange-700' : 'text-slate-900'
            }`}
          >
            {breachedCount}
          </div>
          <div
            className={`text-[11.5px] mt-0.5 ${
              breachedCount > 0 ? 'text-orange-600' : 'text-slate-400'
            }`}
          >
            Drop threshold crossed
          </div>
        </div>

        <div
          className={`rounded-[20px] p-5 border ${
            highAlertCount > 0
              ? 'bg-red-600 border-red-700 text-white alert-red-pulse'
              : 'bg-white border-slate-200'
          }`}
        >
          <div
            className={`text-[11.5px] font-semibold ${
              highAlertCount > 0 ? 'text-red-100' : 'text-slate-500'
            }`}
          >
            RED High Alert · Girne Ka Risk
          </div>
          <div
            className={`text-[26px] font-extrabold font-mono tabular-nums mt-1 ${
              highAlertCount > 0 ? 'text-white' : 'text-slate-900'
            }`}
          >
            {highAlertCount}
          </div>
          <div
            className={`text-[11.5px] mt-0.5 ${
              highAlertCount > 0 ? 'text-red-100' : 'text-slate-400'
            }`}
          >
            {highAlertCount > 0
              ? 'Future me aur girne ka khatra'
              : 'Abhi koi red high alert nahi'}
          </div>
        </div>
      </div>

      {/* Sync Info Strip */}
      <div className="bg-blue-50/70 border border-blue-200 rounded-[18px] px-4 py-3 text-[12px] text-blue-900 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Watchlist Auto-Sync Active:</strong> AlertJone me naya share add ya hatane ke liye Watchlist me add/remove karein — woh turant yahan live update ho jayega.
        </span>
        <button
          type="button"
          onClick={onOpenWatchlist}
          className="font-bold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
        >
          + Add Share in Watchlist →
        </button>
      </div>

      {/* AlertJone Share Cards */}
      {evaluated.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-[24px] py-16 px-6 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Bookmark className="w-5 h-5" />
          </div>
          <h3 className="text-[15px] font-bold text-slate-900">
            Watchlist me abhi koi share nahi hai
          </h3>
          <p className="text-[12.5px] text-slate-500 mt-1 max-w-md mx-auto mb-5">
            AlertJone sirf Watchlist ke shares dikhata hai. Pehle Watchlist me apne shares add karein — phir unka 5% drop alert, Red High Alert aur Green Rising details yahan live dikhengi.
          </p>
          <button
            type="button"
            onClick={onOpenWatchlist}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-[12.5px] font-bold hover:bg-blue-700 cursor-pointer"
          >
            Go to Watchlist
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {evaluated
            .sort((a, b) => sortPriority[a.tone] - sortPriority[b.tone])
            .map(
              ({
                item,
                stock,
                dropVsBuyPct,
                threshold,
                tone,
                isHighAlertRed,
                isBullishGreen,
                fallReasons,
                riseReasons,
              }) => {
                const isEditing = editingSymbol === item.symbol;
                const containerCls =
                  tone === 'high_red'
                    ? 'bg-red-50 border-red-400 shadow-md shadow-red-500/10 alert-red-pulse'
                    : tone === 'drop_orange'
                      ? 'bg-orange-50/85 border-orange-300 shadow-xs'
                      : tone === 'bullish_green'
                        ? 'bg-emerald-50/80 border-emerald-300 shadow-xs'
                        : 'bg-white border-slate-200 shadow-xs';

                return (
                  <div
                    key={item.symbol}
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenHistory(item.symbol)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenHistory(item.symbol);
                      }
                    }}
                    className={`rounded-[24px] border p-5 transition-all fade-in cursor-pointer hover:shadow-md ${containerCls}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-[230px] flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[16px] font-extrabold font-mono ${
                              tone === 'high_red'
                                ? 'text-red-900'
                                : tone === 'bullish_green'
                                  ? 'text-emerald-950'
                                  : 'text-slate-900'
                            }`}
                          >
                            {item.symbol.replace(/\.(NS|BO)$/i, '')}
                          </span>

                          {tone === 'high_red' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-red-600 text-white px-2.5 py-0.5 rounded-full">
                              <AlertOctagon className="w-3.5 h-3.5" />
                              HIGH ALERT · Girne Ke Aasar
                            </span>
                          ) : tone === 'drop_orange' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-orange-500 text-white px-2.5 py-0.5 rounded-full">
                              <BellRing className="w-3.5 h-3.5" />
                              {threshold}%+ DROP ALERT
                            </span>
                          ) : tone === 'bullish_green' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
                              <TrendingUp className="w-3.5 h-3.5" />
                              BULLISH · Badhne Ke Aasar
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600">
                              <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                              Neutral · Monitoring {threshold}% drop
                            </span>
                          )}
                        </div>
                        <div
                          className={`text-[12px] mt-0.5 ${
                            tone === 'high_red'
                              ? 'text-red-800/80'
                              : tone === 'bullish_green'
                                ? 'text-emerald-800/80'
                                : 'text-slate-500'
                          }`}
                        >
                          {stock?.name || item.name}
                        </div>
                      </div>

                      {stock && (
                        <div className="w-28 hidden lg:block">
                          <MiniSparkline
                            candles={stock.last7Days}
                            positive={tone === 'bullish_green' || (tone === 'neutral' && stock.dayChangePct >= 0)}
                            height={44}
                          />
                        </div>
                      )}

                      {/* Numeric metrics */}
                      {stock && (
                        <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums">
                          <div className="text-right">
                            <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-500">
                              Live Price
                            </div>
                            <div
                              className={`text-[15px] font-extrabold ${
                                tone === 'high_red'
                                  ? 'text-red-900'
                                  : tone === 'bullish_green'
                                    ? 'text-emerald-950'
                                    : 'text-slate-900'
                              }`}
                            >
                              {formatCurrency(stock.currentPrice, stock.currency)}
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-500">
                              1D Move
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
                            <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-500">
                              vs 5D High
                            </div>
                            <div
                              className={`text-[13px] font-bold ${
                                stock.dropFrom5DHighPct <= -threshold
                                  ? 'text-red-700'
                                  : 'text-slate-700'
                              }`}
                            >
                              {formatPct(stock.dropFrom5DHighPct)}
                            </div>
                          </div>

                          {dropVsBuyPct !== null && (
                            <div className="text-right">
                              <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-500">
                                vs Buy ({formatCurrency(item.buyPrice, stock.currency)})
                              </div>
                              <div
                                className={`text-[13px] font-bold ${
                                  dropVsBuyPct >= 0 ? 'text-emerald-600' : 'text-red-700'
                                }`}
                              >
                                {formatPct(dropVsBuyPct)}
                              </div>
                            </div>
                          )}

                          <div className="text-right">
                            <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-500">
                              RSI / Trend
                            </div>
                            <div
                              className={`text-[12.5px] font-extrabold ${
                                isHighAlertRed
                                  ? 'text-red-700'
                                  : isBullishGreen
                                    ? 'text-emerald-700'
                                    : 'text-slate-700'
                              }`}
                            >
                              {stock.rsi14 ?? '—'} ·{' '}
                              <span className="font-sans">
                                {isHighAlertRed
                                  ? 'Weak'
                                  : isBullishGreen
                                    ? 'Strong'
                                    : 'Mixed'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Action buttons */}
                      <div
                        className="flex items-center gap-1.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingSymbol(null);
                            } else {
                              setEditingSymbol(item.symbol);
                              setEditPrice(item.buyPrice > 0 ? String(item.buyPrice) : '');
                              setEditThreshold(String(item.dropThresholdPct || 5));
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          {isEditing ? 'Cancel' : 'Edit Rule'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenHistory(item.symbol)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <History className="w-3.5 h-3.5" />
                          Chart
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFromWatchlist(item.symbol)}
                          title="Watchlist se hatayein"
                          className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Clear Bottom Details Box explaining WHY it may fall OR rise */}
                    {stock && (
                      <div
                        className={`mt-4 rounded-2xl px-4 py-3 text-[12px] leading-relaxed border ${
                          tone === 'high_red'
                            ? 'bg-red-100/80 border-red-300 text-red-950'
                            : tone === 'drop_orange'
                              ? 'bg-orange-100/75 border-orange-300 text-orange-950'
                              : tone === 'bullish_green'
                                ? 'bg-emerald-100/75 border-emerald-300 text-emerald-950'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        {tone === 'high_red' || tone === 'drop_orange' ? (
                          <div>
                            <div className="font-extrabold inline-flex items-center gap-1.5 mb-1">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {tone === 'high_red'
                                ? 'Kyun aur girne ka khatra hai (High Alert Details):'
                                : 'AlertJone me kyun aaya (Drop Details):'}
                            </div>
                            <p className="font-medium">
                              {fallReasons.join(' · ')}
                            </p>
                          </div>
                        ) : tone === 'bullish_green' ? (
                          <div>
                            <div className="font-extrabold inline-flex items-center gap-1.5 mb-1 text-emerald-800">
                              <TrendingUp className="w-3.5 h-3.5" />
                              Kyun badhne ke aasar hain (Bullish Details):
                            </div>
                            <p className="font-medium text-emerald-900">
                              {riseReasons.join(' · ')}
                            </p>
                          </div>
                        ) : (
                          <div>
                            <div className="font-bold text-slate-800 mb-1">
                              Abhi trend neutral hai — kya dekhein:
                            </div>
                            <p className="text-slate-600">
                              Upar jaane ke liye: {stock.sma20 ? `${formatCurrency(stock.sma20, stock.currency)} (20-DMA)` : '5D high'} ke upar close zaroori hai · Neeche {formatCurrency(stock.low10D, stock.currency)} (10D support) tootne par risk badh sakta hai.
                              {stock.continuation.signals[0] ? ` · Positive: ${stock.continuation.signals[0]}` : ''}
                              {stock.downsideRisk.signals[0] ? ` · Caution: ${stock.downsideRisk.signals[0]}` : ''}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {!stock && (
                      <div className="mt-3 text-[12px] text-slate-400">
                        {loading ? 'Loading live analysis…' : 'Live data unavailable right now.'}
                      </div>
                    )}

                    {isEditing && (
                      <div
                        className="mt-4 pt-4 border-t border-slate-200/80 flex flex-wrap items-end gap-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Buy Price ₹ (0 = use 5D High)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.05"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="w-44 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-[12.5px] font-mono outline-none focus:border-blue-600"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Drop Alert Threshold (%)
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="50"
                            step="0.5"
                            value={editThreshold}
                            onChange={(e) => setEditThreshold(e.target.value)}
                            className="w-36 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-[12.5px] font-mono outline-none focus:border-blue-600"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateRule(item.symbol, stock?.name || item.name, {
                              buyPrice: Math.max(0, Number(editPrice) || 0),
                              dropThresholdPct: Math.max(1, Number(editThreshold) || 5),
                            });
                            setEditingSymbol(null);
                          }}
                          className="px-4 py-1.5 rounded-lg bg-slate-900 text-white text-[12px] font-bold hover:bg-slate-800 cursor-pointer"
                        >
                          Save Rule
                        </button>
                      </div>
                    )}
                  </div>
                );
              },
            )}
        </div>
      )}
    </div>
  );
}
