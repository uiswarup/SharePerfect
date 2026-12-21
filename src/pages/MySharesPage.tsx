import {
  Briefcase,
  LineChart,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {GoogleSignInButton} from '../components/GoogleSignInButton';
import {MiniSparkline} from '../components/MiniSparkline';
import {formatCurrency, formatPct} from '../lib/format';
import type {AuthUser, MyShareItem, StockAnalysis} from '../types';

interface MySharesPageProps {
  shares: MyShareItem[];
  quotes: StockAnalysis[];
  loading: boolean;
  user: AuthUser | null;
  googleClientId: string | null;
  onRefresh: () => void;
  onOpenAddModal: () => void;
  onEditShare: (item: MyShareItem) => void;
  onDeleteShare: (id: string) => void;
  onOpenHistory: (symbol: string) => void;
  onOpenLogin: () => void;
  onAuthenticated: (token: string, user: AuthUser, isNewSignup: boolean) => void;
  onLogout: () => void;
}

export function MySharesPage({
  shares,
  quotes,
  loading,
  user,
  googleClientId,
  onRefresh,
  onOpenAddModal,
  onEditShare,
  onDeleteShare,
  onOpenHistory,
  onOpenLogin,
  onAuthenticated,
  onLogout,
}: MySharesPageProps) {
  const [googleErr, setGoogleErr] = useState<string | null>(null);

  const effectiveGoogleClientId = (
    googleClientId ||
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ||
    ''
  ).trim();

  const quoteMap = useMemo(() => {
    const map = new Map<string, StockAnalysis>();
    for (const q of quotes) map.set(q.symbol, q);
    return map;
  }, [quotes]);

  const enriched = useMemo(() => {
    if (!user) return [];
    return shares.map((item) => {
      const stock = quoteMap.get(item.symbol);
      const currentPrice = stock?.currentPrice ?? item.buyPrice;
      const invested = item.buyPrice * item.quantity;
      const currentValue = currentPrice * item.quantity;
      const pnl = currentValue - invested;
      const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0;
      const dayHigh = stock?.dayHigh ?? currentPrice;
      const dayLow = stock?.dayLow ?? currentPrice;
      const high52 = stock?.week52High ?? Math.max(currentPrice, item.buyPrice);
      const low52 = stock?.week52Low ?? Math.min(currentPrice, item.buyPrice);
      const rangeSpan = high52 - low52;
      const rangePos =
        rangeSpan > 0
          ? Math.max(0, Math.min(100, ((currentPrice - low52) / rangeSpan) * 100))
          : 50;

      return {
        item,
        stock,
        currentPrice,
        invested,
        currentValue,
        pnl,
        pnlPct,
        dayHigh,
        dayLow,
        high52,
        low52,
        rangePos,
      };
    });
  }, [user, shares, quoteMap]);

  const totals = useMemo(() => {
    const totalInvested = enriched.reduce((acc, e) => acc + e.invested, 0);
    const totalCurrent = enriched.reduce((acc, e) => acc + e.currentValue, 0);
    const totalPnl = totalCurrent - totalInvested;
    const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;
    const topGainer = enriched.reduce<(typeof enriched)[number] | null>(
      (best, cur) => (!best || cur.pnlPct > best.pnlPct ? cur : best),
      null,
    );
    return {totalInvested, totalCurrent, totalPnl, totalPnlPct, topGainer};
  }, [enriched]);

  // Strict Login Gate: when logged out, My Shares is blank and asks for Google/Account Login first
  if (!user) {
    return (
      <div className="fade-in max-w-xl mx-auto py-8 sm:py-14">
        <div className="rounded-[28px] bg-white border border-slate-200/90 shadow-xl shadow-slate-900/5 overflow-hidden">
          <div className="bg-gradient-to-br from-[#0F172A] via-[#111827] to-[#1E293B] px-8 py-8 text-center text-white">
            <div className="w-14 h-14 rounded-2xl bg-white/12 border border-white/15 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-7 h-7 text-amber-300" />
            </div>
            <h1 className="text-[24px] font-extrabold tracking-tight">My Shares</h1>
            <p className="text-[13.5px] text-slate-300 mt-1.5 max-w-md mx-auto leading-relaxed">
              Apne kharide hue shares dekhne aur save karne ke liye pehle Login karein. Har
              user ke shares alag-alag aur private save hote hain.
            </p>
          </div>

          <div className="p-8 space-y-5">
            {effectiveGoogleClientId ? (
              <div className="space-y-3">
                <GoogleSignInButton
                  clientId={effectiveGoogleClientId}
                  width={320}
                  onSuccess={(token, authUser) => onAuthenticated(token, authUser, false)}
                  onError={(msg) => setGoogleErr(msg)}
                />
                {googleErr && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-[12px] font-semibold text-red-700 text-center">
                    {googleErr}
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-[1px] bg-slate-200" />
                  <span className="text-[10.5px] font-bold text-slate-400 uppercase">OR</span>
                  <div className="flex-1 h-[1px] bg-slate-200" />
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-[12.5px] text-amber-900 leading-relaxed">
                <strong>Google Login ready karne ke liye:</strong> Google Cloud Console se mila
                hua <code>GOOGLE_CLIENT_ID</code> AI Studio ke <strong>Secrets</strong> panel me
                daal dein — Google button turant yahin live aa jayega.
              </div>
            )}

            <button
              type="button"
              onClick={onOpenLogin}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#3B7BFF] text-white text-[13.5px] font-bold shadow-md shadow-blue-600/25 hover:brightness-105 cursor-pointer transition"
            >
              Login / Create Free Account (Email)
            </button>

            <div className="flex items-center justify-center gap-2 text-[12px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Logout karte hi aapka My Shares view turant blank ho jayega.</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isOverallProfit = totals.totalPnl >= 0;

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0F172A] to-[#334155] text-white flex items-center justify-center shadow-lg shadow-slate-900/20 shrink-0">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-[24px] sm:text-[26px] font-extrabold tracking-tight text-slate-900 leading-tight">
              My Shares
            </h1>
            <p className="text-[13.5px] text-slate-500 mt-0.5">
              {user.name} ke personal shares — buy rate, avi ka live rate, high/low aur total
              profit/loss.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-[12.5px] font-bold hover:bg-slate-50 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#3B7BFF] text-white text-[12.5px] font-bold shadow-md shadow-blue-600/25 hover:brightness-105 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Share
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12.5px] font-bold hover:bg-red-100 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Portfolio KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-[20px] p-5 text-white bg-gradient-to-br from-[#0F172A] to-[#1E293B] shadow-lg shadow-slate-900/15">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            Total Invested
          </div>
          <div className="mt-2 text-[28px] font-extrabold font-mono tabular-nums leading-none">
            {formatCurrency(totals.totalInvested, 'INR')}
          </div>
          <div className="mt-2 text-[12px] text-slate-400">
            {shares.length} holding{shares.length === 1 ? '' : 's'} saved for {user.name}
          </div>
        </div>

        <div className="rounded-[20px] p-5 bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Current Value
          </div>
          <div className="mt-2 text-[28px] font-extrabold font-mono tabular-nums text-slate-900 leading-none">
            {formatCurrency(totals.totalCurrent, 'INR')}
          </div>
          <div className="mt-2 text-[12px] text-slate-500">
            Live NSE/BSE market valuation
          </div>
        </div>

        <div
          className={`rounded-[20px] p-5 text-white shadow-lg ${
            isOverallProfit
              ? 'bg-gradient-to-br from-[#059669] to-[#10B981] shadow-emerald-600/20'
              : 'bg-gradient-to-br from-[#DC2626] to-[#EF4444] shadow-red-600/20'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/80">
            Total Profit / Loss
          </div>
          <div className="mt-2 text-[28px] font-extrabold font-mono tabular-nums leading-none">
            {totals.totalPnl >= 0 ? '+' : ''}
            {formatCurrency(totals.totalPnl, 'INR')}
          </div>
          <div className="mt-2 text-[12.5px] font-bold font-mono text-white/95 flex items-center gap-1">
            {isOverallProfit ? (
              <TrendingUp className="w-3.5 h-3.5" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5" />
            )}
            {formatPct(totals.totalPnlPct)} overall return
          </div>
        </div>

        <div className="rounded-[20px] p-5 bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Top Performer
          </div>
          <div className="mt-2 text-[22px] font-extrabold text-slate-900 truncate leading-tight">
            {totals.topGainer
              ? totals.topGainer.item.symbol.replace(/\.(NS|BO)$/i, '')
              : '—'}
          </div>
          <div
            className={`mt-2 text-[12.5px] font-bold font-mono ${
              totals.topGainer && totals.topGainer.pnlPct >= 0
                ? 'text-emerald-600'
                : 'text-red-600'
            }`}
          >
            {totals.topGainer
              ? `${formatPct(totals.topGainer.pnlPct)} (${totals.topGainer.pnl >= 0 ? '+' : ''}${formatCurrency(totals.topGainer.pnl, 'INR')})`
              : 'Add your first share'}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {enriched.length === 0 && (
        <div className="rounded-[24px] bg-white border border-dashed border-slate-300 p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto mb-3.5">
            <Briefcase className="w-7 h-7" />
          </div>
          <h2 className="text-[18px] font-extrabold text-slate-900">
            Abhi koi share add nahi kiya hai
          </h2>
          <p className="text-[13.5px] text-slate-500 mt-1 max-w-md mx-auto">
            “Add Share” par click karke apna kharida hua share Buy Rate ke sath add karein — live
            rate, profit/loss, aur kitna high/low hai sab turant dikhega.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#3B7BFF] text-white text-[13px] font-bold shadow-md shadow-blue-600/25 hover:brightness-105 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Your First Share
          </button>
        </div>
      )}

      {/* Holdings Grid */}
      {enriched.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {enriched.map(
            ({
              item,
              stock,
              currentPrice,
              invested,
              currentValue,
              pnl,
              pnlPct,
              dayHigh,
              dayLow,
              high52,
              low52,
              rangePos,
            }) => {
              const displaySym = item.symbol.replace(/\.(NS|BO)$/i, '');
              const isProfit = pnl >= 0;
              const dayUp = (stock?.dayChangePct ?? 0) >= 0;

              return (
                <div
                  key={item.id}
                  onClick={() => onOpenHistory(item.symbol)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenHistory(item.symbol);
                    }
                  }}
                  className={`rounded-[24px] bg-white border p-5 transition-all cursor-pointer hover:shadow-lg flex flex-col gap-4 ${
                    isProfit
                      ? 'border-emerald-200/90 hover:border-emerald-300'
                      : 'border-red-200/90 hover:border-red-300'
                  }`}
                >
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[19px] font-extrabold text-slate-900 tracking-tight">
                          {displaySym}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                          {item.quantity} Qty
                        </span>
                        {stock && (
                          <span className="text-[10.5px] font-bold text-slate-400">
                            {stock.exchange}
                          </span>
                        )}
                      </div>
                      <div className="text-[12.5px] text-slate-500 truncate mt-0.5">
                        {stock?.name || item.name}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[22px] font-extrabold font-mono tabular-nums text-slate-900 leading-tight">
                        {formatCurrency(currentPrice, stock?.currency || 'INR')}
                      </div>
                      <div
                        className={`text-[12px] font-bold font-mono mt-0.5 ${
                          dayUp ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {stock ? `${formatPct(stock.dayChangePct)} today` : 'Fetching live…'}
                      </div>
                    </div>
                  </div>

                  {/* Buy vs Current vs P&L Strip */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Buy Rate
                      </div>
                      <div className="text-[14.5px] font-extrabold font-mono text-slate-900 tabular-nums mt-0.5">
                        {formatCurrency(item.buyPrice, 'INR')}
                      </div>
                    </div>

                    <div className="rounded-xl bg-blue-50/70 border border-blue-100 px-3 py-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-blue-700/80">
                        Avi Ka Rate
                      </div>
                      <div className="text-[14.5px] font-extrabold font-mono text-blue-900 tabular-nums mt-0.5">
                        {formatCurrency(currentPrice, 'INR')}
                      </div>
                    </div>

                    <div
                      className={`rounded-xl border px-3 py-2.5 ${
                        isProfit
                          ? 'bg-emerald-50 border-emerald-200'
                          : 'bg-red-50 border-red-200'
                      }`}
                    >
                      <div
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          isProfit ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        P&amp;L ({formatPct(pnlPct)})
                      </div>
                      <div
                        className={`text-[14.5px] font-extrabold font-mono tabular-nums mt-0.5 ${
                          isProfit ? 'text-emerald-800' : 'text-red-800'
                        }`}
                      >
                        {pnl >= 0 ? '+' : ''}
                        {formatCurrency(pnl, 'INR')}
                      </div>
                    </div>
                  </div>

                  {/* High / Low Details + Sparkline */}
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_132px] gap-3.5 items-center">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11.5px] font-mono tabular-nums">
                        <span className="text-slate-500">
                          Today Low:{' '}
                          <strong className="text-red-600">
                            {formatCurrency(dayLow, 'INR')}
                          </strong>
                        </span>
                        <span className="text-slate-500">
                          Today High:{' '}
                          <strong className="text-emerald-600">
                            {formatCurrency(dayHigh, 'INR')}
                          </strong>
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 mb-1">
                          <span>52W Low {formatCurrency(low52, 'INR')}</span>
                          <span className="font-sans font-bold text-slate-700">
                            Pos: {Math.round(rangePos)}%
                          </span>
                          <span>52W High {formatCurrency(high52, 'INR')}</span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isProfit
                                ? 'bg-gradient-to-r from-emerald-400 to-emerald-600'
                                : 'bg-gradient-to-r from-orange-400 to-red-500'
                            }`}
                            style={{width: `${Math.max(4, Math.min(100, rangePos))}%`}}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11.5px] text-slate-500 font-mono tabular-nums">
                        <span>Invested: {formatCurrency(invested, 'INR')}</span>
                        <span>Value: {formatCurrency(currentValue, 'INR')}</span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-2">
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                        7-Day Chart
                      </div>
                      <MiniSparkline
                        candles={stock?.last7Days ?? []}
                        positive={isProfit}
                        height={44}
                      />
                    </div>
                  </div>

                  {item.notes && (
                    <div className="text-[12px] text-slate-600 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
                      <span className="font-bold text-slate-800">Note: </span>
                      {item.notes}
                    </div>
                  )}

                  {/* Actions */}
                  <div
                    className="flex flex-wrap items-center gap-2 pt-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenHistory(item.symbol)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-[12px] font-bold hover:bg-blue-700 cursor-pointer"
                    >
                      <LineChart className="w-3.5 h-3.5" />
                      Open Chart
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditShare(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-[12px] font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteShare(item.id)}
                      className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-red-200 text-red-600 text-[12px] font-bold hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            },
          )}
        </div>
      )}
    </div>
  );
}
