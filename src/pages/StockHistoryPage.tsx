import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Download,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {StockSearchInput} from '../components/StockSearchInput';
import {
  exportCandlesToCSV,
  formatCurrency,
  formatPct,
  formatShortDate,
  formatVolume,
} from '../lib/format';
import type {HistoryRange, StockHistoryResponse} from '../types';

interface StockHistoryPageProps {
  selectedSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  watchlist: string[];
  onToggleWatchlist: (symbol: string, name?: string) => void;
  onAddToAlertJone: (stock: {symbol: string; name: string; price?: number}) => void;
}

const RANGES: Array<{id: HistoryRange; label: string}> = [
  {id: '1mo', label: '1M'},
  {id: '3mo', label: '3M'},
  {id: '6mo', label: '6M'},
  {id: '1y', label: '1Y'},
  {id: '3y', label: '3Y'},
  {id: '5y', label: '5Y'},
  {id: 'max', label: 'MAX'},
];

export function StockHistoryPage({
  selectedSymbol,
  onSelectSymbol,
  watchlist,
  onToggleWatchlist,
  onAddToAlertJone,
}: StockHistoryPageProps) {
  const [range, setRange] = useState<HistoryRange>('1y');
  const [data, setData] = useState<StockHistoryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tableLimit, setTableLimit] = useState(30);
  const [dateFilter, setDateFilter] = useState('');
  const [lineMode, setLineMode] = useState<'targets' | 'all' | 'off'>('targets');

  const fetchHistory = useCallback(async (sym: string, rng: HistoryRange) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/history?symbol=${encodeURIComponent(sym)}&range=${encodeURIComponent(rng)}`,
      );
      const json = (await res.json()) as StockHistoryResponse & {error?: string};
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load stock history');
      }
      setData(json);
      setTableLimit(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch history');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory(selectedSymbol, range);
  }, [selectedSymbol, range, fetchHistory]);

  const filteredCandles = useMemo(() => {
    if (!data) return [];
    const reversed = [...data.candles].reverse();
    if (!dateFilter.trim()) return reversed;
    const f = dateFilter.trim().toLowerCase();
    return reversed.filter((c) => c.date.toLowerCase().includes(f));
  }, [data, dateFilter]);

  const keyLevels = useMemo(() => {
    if (!data || data.candles.length < 3) return null;
    const recent = data.candles.slice(-25);
    const curr = data.currentPrice;
    const swingHigh = Math.max(...recent.map((c) => c.high));
    const swingLow = Math.min(...recent.map((c) => c.low));
    const lastClose = data.candles[data.candles.length - 1].close;
    const spread = Math.max(swingHigh - swingLow, curr * 0.04);
    const pivot = (swingHigh + swingLow + lastClose) / 3;

    const round2 = (n: number) => Math.round(n * 100) / 100;

    // Next upside resistance (R1) strictly above current price
    const rawR1 = swingHigh > curr * 1.008 ? swingHigh : 2 * pivot - swingLow;
    const r1 = round2(Math.max(rawR1, curr * 1.025));

    // Stretch upside target (R2) strictly above R1
    const rawR2 =
      data.periodHigh > r1 * 1.015 ? data.periodHigh : pivot + spread;
    const r2 = round2(Math.max(rawR2, r1 + spread * 0.35));

    // Next downside support (S1) strictly below current price
    const rawS1 = swingLow < curr * 0.992 ? swingLow : 2 * pivot - swingHigh;
    const s1 = round2(Math.max(0.05, Math.min(rawS1, curr * 0.975)));

    // Critical downside support (S2) strictly below S1
    const rawS2 =
      data.periodLow < s1 * 0.985 ? data.periodLow : pivot - spread;
    const s2 = round2(Math.max(0.05, Math.min(rawS2, s1 - spread * 0.35)));

    return {
      r1,
      r2,
      s1,
      s2,
      r1Pct: ((r1 - curr) / curr) * 100,
      r2Pct: ((r2 - curr) / curr) * 100,
      s1Pct: ((s1 - curr) / curr) * 100,
      s2Pct: ((s2 - curr) / curr) * 100,
    };
  }, [data]);

  const yDomain = useMemo<[number | 'auto', number | 'auto']>(() => {
    if (!data || data.candles.length === 0) return ['auto', 'auto'];
    let minVal = Math.min(...data.candles.map((c) => c.low));
    let maxVal = Math.max(...data.candles.map((c) => c.high));

    if (keyLevels && lineMode !== 'off') {
      minVal = Math.min(minVal, keyLevels.s1);
      maxVal = Math.max(maxVal, keyLevels.r1);
      if (lineMode === 'all') {
        minVal = Math.min(minVal, keyLevels.s2);
        maxVal = Math.max(maxVal, keyLevels.r2);
      }
    }
    const pad = (maxVal - minVal) * 0.06 || data.currentPrice * 0.02;
    return [Math.max(0, Math.floor(minVal - pad)), Math.ceil(maxVal + pad)];
  }, [data, keyLevels, lineMode]);

  const inWatchlist = data ? watchlist.includes(data.symbol) : false;
  const isPositive = data ? data.periodReturnPct >= 0 : true;
  const chartColor = isPositive ? '#16A34A' : '#DC2626';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 fade-in">
        <div>
          <h1 className="text-[24px] font-extrabold tracking-tight text-slate-900">
            Stock Full History
          </h1>
          <p className="text-[13px] text-slate-500 mt-1">
            Kisi bhi NSE/BSE share ka pura historical chart, volume, moving averages, aur CSV ledger dekhein.
          </p>
        </div>
        <div className="w-full sm:w-80">
          <StockSearchInput
            placeholder="Switch share (e.g. HDFCBANK, INFY)…"
            actionLabel="Open"
            compact
            onSelect={(item) => onSelectSymbol(item.symbol)}
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-[12.5px] font-medium text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchHistory(selectedSymbol, range)}
            className="px-3 py-1 rounded-lg bg-red-600 text-white text-[11.5px] font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-4">
          <div className="h-32 rounded-[24px] bg-white border border-slate-200 animate-pulse" />
          <div className="h-80 rounded-[24px] bg-white border border-slate-200 animate-pulse" />
        </div>
      ) : data ? (
        <>
          {/* Header Card */}
          <div className="bg-white border border-slate-200 rounded-[24px] p-5 sm:p-6 shadow-xs fade-in">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[22px] font-extrabold text-slate-900 font-mono">
                    {data.displaySymbol}
                  </span>
                  <span className="text-[12px] font-semibold text-slate-400">
                    {data.exchange} · Listed {formatShortDate(data.listingDate)}
                  </span>
                </div>
                <div className="text-[13px] text-slate-500 mt-0.5">{data.name}</div>
                <div className="flex flex-wrap items-baseline gap-3 mt-3 font-mono tabular-nums">
                  <span className="text-[28px] font-extrabold text-slate-900">
                    {formatCurrency(data.currentPrice, data.currency)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[14px] font-bold ${
                      isPositive ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {isPositive ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                    {formatPct(data.periodReturnPct)} ({range.toUpperCase()})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleWatchlist(data.symbol, data.name)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-[12px] font-bold cursor-pointer whitespace-nowrap ${
                    inWatchlist
                      ? 'bg-blue-50 border-blue-200 text-blue-600'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {inWatchlist ? (
                    <BookmarkCheck className="w-4 h-4" />
                  ) : (
                    <Bookmark className="w-4 h-4" />
                  )}
                  {inWatchlist ? 'In Watchlist' : 'Add Watchlist'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAddToAlertJone({
                      symbol: data.symbol,
                      name: data.name,
                      price: data.currentPrice,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-[12px] font-bold hover:bg-red-100 cursor-pointer whitespace-nowrap"
                >
                  <ShieldAlert className="w-4 h-4" />
                  AlertJone
                </button>
                <button
                  type="button"
                  onClick={() => exportCandlesToCSV(data.symbol, data.candles)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-[12px] font-bold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Key Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-5 font-mono tabular-nums">
              <div>
                <div className="text-[10.5px] font-sans font-semibold text-slate-400 uppercase tracking-wide">
                  Period High
                </div>
                <div className="text-[14px] font-bold text-emerald-700 mt-0.5">
                  {formatCurrency(data.periodHigh, data.currency)}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] font-sans font-semibold text-slate-400 uppercase tracking-wide">
                  Period Low
                </div>
                <div className="text-[14px] font-bold text-red-600 mt-0.5">
                  {formatCurrency(data.periodLow, data.currency)}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] font-sans font-semibold text-slate-400 uppercase tracking-wide">
                  52W Range
                </div>
                <div className="text-[12.5px] font-bold text-slate-800 mt-0.5">
                  {formatCurrency(data.week52Low, data.currency)} – {formatCurrency(data.week52High, data.currency)}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] font-sans font-semibold text-slate-400 uppercase tracking-wide">
                  20 / 50 DMA
                </div>
                <div className="text-[12.5px] font-bold text-slate-800 mt-0.5">
                  {data.sma20 ? formatCurrency(data.sma20, data.currency) : '—'} ·{' '}
                  {data.sma50 ? formatCurrency(data.sma50, data.currency) : '—'}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] font-sans font-semibold text-slate-400 uppercase tracking-wide">
                  RSI (14)
                </div>
                <div className="text-[14px] font-bold text-slate-900 mt-0.5">
                  {data.rsi14 ?? '—'}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] font-sans font-semibold text-slate-400 uppercase tracking-wide">
                  Downside Risk
                </div>
                <div
                  className={`inline-flex items-center gap-1 text-[13px] font-sans font-extrabold mt-0.5 ${
                    data.downsideRisk.level === 'High'
                      ? 'text-red-600'
                      : data.downsideRisk.level === 'Medium'
                        ? 'text-orange-600'
                        : 'text-emerald-700'
                  }`}
                >
                  {data.downsideRisk.level === 'High' && (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  {data.downsideRisk.level}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Chart Panel */}
          <div className="bg-white border border-slate-200 rounded-[24px] p-5 sm:p-6 shadow-xs fade-in">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-[15px] font-extrabold text-slate-900">
                  Price &amp; Key Levels Chart
                </h2>
                {loading && <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />}
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                  {(
                    [
                      {id: 'targets', label: 'Key Levels'},
                      {id: 'all', label: 'All Lines'},
                      {id: 'off', label: 'Hide Lines'},
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setLineMode(m.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                        lineMode === m.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
                {RANGES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRange(r.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold cursor-pointer whitespace-nowrap transition-all ${
                      range === r.id
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Key Price Levels Summary Strip */}
            {keyLevels && lineMode !== 'off' && (
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 mb-4 font-mono tabular-nums">
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2">
                  <div className="text-[10px] font-sans font-bold text-red-700 uppercase tracking-wide">
                    Max Fall Risk (S2)
                  </div>
                  <div className="text-[13px] font-extrabold text-red-800 mt-0.5">
                    {formatCurrency(keyLevels.s2, data.currency)}{' '}
                    <span className="text-[11px] font-bold text-red-600">
                      ({formatPct(keyLevels.s2Pct)})
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-orange-50 border border-orange-200 px-3 py-2">
                  <div className="text-[10px] font-sans font-bold text-orange-700 uppercase tracking-wide">
                    Next Support (S1)
                  </div>
                  <div className="text-[13px] font-extrabold text-orange-800 mt-0.5">
                    {formatCurrency(keyLevels.s1, data.currency)}{' '}
                    <span className="text-[11px] font-bold text-orange-600">
                      ({formatPct(keyLevels.s1Pct)})
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2">
                  <div className="text-[10px] font-sans font-bold text-blue-700 uppercase tracking-wide">
                    Current Price
                  </div>
                  <div className="text-[13px] font-extrabold text-blue-900 mt-0.5">
                    {formatCurrency(data.currentPrice, data.currency)}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2">
                  <div className="text-[10px] font-sans font-bold text-emerald-700 uppercase tracking-wide">
                    Next Target (R1)
                  </div>
                  <div className="text-[13px] font-extrabold text-emerald-800 mt-0.5">
                    {formatCurrency(keyLevels.r1, data.currency)}{' '}
                    <span className="text-[11px] font-bold text-emerald-600">
                      ({formatPct(keyLevels.r1Pct)})
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-100/70 border border-emerald-300 px-3 py-2 col-span-2 lg:col-span-1">
                  <div className="text-[10px] font-sans font-bold text-emerald-800 uppercase tracking-wide">
                    High Target (R2)
                  </div>
                  <div className="text-[13px] font-extrabold text-emerald-900 mt-0.5">
                    {formatCurrency(keyLevels.r2, data.currency)}{' '}
                    <span className="text-[11px] font-bold text-emerald-700">
                      ({formatPct(keyLevels.r2Pct)})
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.candles}
                  margin={{top: 14, right: 86, left: 0, bottom: 4}}
                >
                  <defs>
                    <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartColor} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{fontSize: 11, fill: '#64748B'}}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={34}
                  />
                  <YAxis
                    domain={yDomain}
                    tick={{fontSize: 11, fill: '#64748B'}}
                    tickLine={false}
                    axisLine={false}
                    width={64}
                    tickFormatter={(v) => `₹${Math.round(Number(v))}`}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 10px 25px -5px rgba(15,23,42,0.12)',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown) => [
                      formatCurrency(Number(value), data.currency),
                      'Close',
                    ]}
                  />
                  {keyLevels && lineMode !== 'off' && (
                    <>
                      <ReferenceLine
                        y={keyLevels.r1}
                        stroke="#16A34A"
                        strokeWidth={1.6}
                        strokeDasharray="6 4"
                        label={{
                          value: `R1 ₹${Math.round(keyLevels.r1)}`,
                          position: 'right',
                          fill: '#15803D',
                          fontSize: 10.5,
                          fontWeight: 700,
                        }}
                      />
                      <ReferenceLine
                        y={keyLevels.s1}
                        stroke="#EA580C"
                        strokeWidth={1.6}
                        strokeDasharray="6 4"
                        label={{
                          value: `S1 ₹${Math.round(keyLevels.s1)}`,
                          position: 'right',
                          fill: '#C2410C',
                          fontSize: 10.5,
                          fontWeight: 700,
                        }}
                      />
                      <ReferenceLine
                        y={data.currentPrice}
                        stroke="#2563EB"
                        strokeWidth={1.2}
                        strokeDasharray="3 3"
                        label={{
                          value: `LTP ₹${Math.round(data.currentPrice)}`,
                          position: 'right',
                          fill: '#1D4ED8',
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      />
                    </>
                  )}
                  {keyLevels && lineMode === 'all' && (
                    <>
                      <ReferenceLine
                        y={keyLevels.r2}
                        stroke="#15803D"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                        label={{
                          value: `R2 ₹${Math.round(keyLevels.r2)}`,
                          position: 'right',
                          fill: '#14532D',
                          fontSize: 10.5,
                          fontWeight: 700,
                        }}
                      />
                      <ReferenceLine
                        y={keyLevels.s2}
                        stroke="#DC2626"
                        strokeWidth={1.6}
                        strokeDasharray="4 4"
                        label={{
                          value: `S2 ₹${Math.round(keyLevels.s2)}`,
                          position: 'right',
                          fill: '#991B1B',
                          fontSize: 10.5,
                          fontWeight: 700,
                        }}
                      />
                      {data.sma20 && (
                        <ReferenceLine
                          y={data.sma20}
                          stroke="#6366F1"
                          strokeWidth={1.2}
                          strokeDasharray="5 5"
                          label={{
                            value: `20DMA ₹${Math.round(data.sma20)}`,
                            position: 'insideTopLeft',
                            fill: '#4338CA',
                            fontSize: 10,
                            fontWeight: 700,
                          }}
                        />
                      )}
                    </>
                  )}
                  <Area
                    type="monotone"
                    dataKey="close"
                    stroke={chartColor}
                    strokeWidth={2.2}
                    fill="url(#histGrad)"
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="h-[110px] w-full mt-3 pt-3 border-t border-slate-100">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.candles}
                  margin={{top: 4, right: 86, left: 0, bottom: 0}}
                >
                  <XAxis dataKey="date" hide />
                  <YAxis
                    tick={{fontSize: 10, fill: '#94A3B8'}}
                    tickLine={false}
                    axisLine={false}
                    width={64}
                    tickFormatter={(v) => formatVolume(Number(v))}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '11.5px',
                    }}
                    formatter={(value: unknown) => [formatVolume(Number(value)), 'Volume']}
                  />
                  <Bar dataKey="volume" fill="#CBD5E1" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Historical Ledger Table */}
          <div className="bg-white border border-slate-200 rounded-[24px] p-5 sm:p-6 shadow-xs fade-in">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[15px] font-extrabold text-slate-900">
                  Full Historical Ledger ({filteredCandles.length} records)
                </h2>
                <p className="text-[12px] text-slate-500">
                  Showing newest sessions first · {range.toUpperCase()} window
                </p>
              </div>
              <input
                type="text"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                placeholder="Filter by date (e.g. 2026-12)"
                className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[12.5px] font-mono outline-none focus:border-blue-600 focus:bg-white w-56"
              />
            </div>

            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full min-w-[650px] border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-3">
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
                    <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-3">
                      Volume
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-[12.5px]">
                  {filteredCandles.slice(0, tableLimit).map((row) => (
                    <tr key={row.date} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-800 whitespace-nowrap">
                        {formatShortDate(row.date)}
                        <span className="text-[10.5px] text-slate-400 font-mono ml-2">
                          {row.date}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600">
                        {formatCurrency(row.open, data.currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-700">
                        {formatCurrency(row.high, data.currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-red-600">
                        {formatCurrency(row.low, data.currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                        {formatCurrency(row.close, data.currency)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold ${
                          row.changePct >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {formatPct(row.changePct)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-500">
                        {formatVolume(row.volume)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredCandles.length > tableLimit && (
              <div className="pt-4 text-center">
                <button
                  type="button"
                  onClick={() => setTableLimit((prev) => prev + 40)}
                  className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[12px] font-bold cursor-pointer"
                >
                  Load More ({filteredCandles.length - tableLimit} remaining)
                </button>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
