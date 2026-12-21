import crypto from 'crypto';
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import type {
  AlertJoneItem,
  AuthUser,
  CandlePoint,
  ContinuationOutlook,
  DownsideRisk,
  ExchangeCode,
  GoldZoneStock,
  HistoryRange,
  MyShareItem,
  PriceAlertRule,
  RecentListing,
  SearchResultItem,
  StockAnalysis,
  StockHistoryResponse,
  UserWorkspaceData,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

// Liquid Indian NSE stock universe for 3-day profit streak scanning
const MARKET_UNIVERSE: string[] = [
  'RELIANCE.NS',
  'TCS.NS',
  'HDFCBANK.NS',
  'ICICIBANK.NS',
  'INFY.NS',
  'SBIN.NS',
  'BHARTIARTL.NS',
  'ITC.NS',
  'LT.NS',
  'HINDUNILVR.NS',
  'SUNPHARMA.NS',
  'AXISBANK.NS',
  'KOTAKBANK.NS',
  'MARUTI.NS',
  'TITAN.NS',
  'M&M.NS',
  'BAJFINANCE.NS',
  'NTPC.NS',
  'POWERGRID.NS',
  'ULTRACEMCO.NS',
  'WIPRO.NS',
  'HCLTECH.NS',
  'COALINDIA.NS',
  'TATASTEEL.NS',
  'ADANIPORTS.NS',
  'BEL.NS',
  'TRENT.NS',
  'HAL.NS',
  'ONGC.NS',
  'ASIANPAINT.NS',
  'JSWSTEEL.NS',
  'CIPLA.NS',
  'DRREDDY.NS',
  'EICHERMOT.NS',
  'BAJAJ-AUTO.NS',
  'TECHM.NS',
];

// Recently listed Indian IPOs (late Nov – mid Dec 2026)
const RECENT_IPO_META: Array<{
  symbol: string;
  fallbackName: string;
  listingDate: string;
  sector: string;
  board: 'Mainboard' | 'SME';
}> = [
  {
    symbol: 'TMCINDIA.NS',
    fallbackName: 'TMC Transformers (India) Ltd',
    listingDate: '2026-12-11',
    sector: 'Electrical Equipment',
    board: 'Mainboard',
  },
  {
    symbol: 'ENCUBE.NS',
    fallbackName: 'Encube Ethicals Ltd',
    listingDate: '2026-12-10',
    sector: 'Pharmaceuticals',
    board: 'Mainboard',
  },
  {
    symbol: 'VRCL.BO',
    fallbackName: 'Vishwas Refoils & Consumer Ltd',
    listingDate: '2026-12-10',
    sector: 'FMCG & Consumer',
    board: 'SME',
  },
  {
    symbol: 'MONOMARK.BO',
    fallbackName: 'Monomark Engineering (India) Ltd',
    listingDate: '2026-12-09',
    sector: 'Engineering',
    board: 'Mainboard',
  },
  {
    symbol: 'SWARA.NS',
    fallbackName: 'Swara Baby Products Ltd',
    listingDate: '2026-12-09',
    sector: 'Consumer Goods',
    board: 'Mainboard',
  },
  {
    symbol: 'MATANGI.NS',
    fallbackName: 'Matangi Rubber Ltd',
    listingDate: '2026-12-08',
    sector: 'Industrial Materials',
    board: 'Mainboard',
  },
  {
    symbol: 'AJPACK-SM.NS',
    fallbackName: 'A J Packaging Ltd',
    listingDate: '2026-12-08',
    sector: 'Packaging',
    board: 'SME',
  },
  {
    symbol: 'AIRPRO-SM.NS',
    fallbackName: 'Airpro Technology India Ltd',
    listingDate: '2026-12-04',
    sector: 'Industrial Tech',
    board: 'SME',
  },
  {
    symbol: 'FOODLINK.NS',
    fallbackName: 'Foodlink F&B Holdings (India) Ltd',
    listingDate: '2026-12-03',
    sector: 'Food & Hospitality',
    board: 'Mainboard',
  },
  {
    symbol: 'MAHACOAL.NS',
    fallbackName: 'Mahanadi Coalfields Ltd',
    listingDate: '2026-11-27',
    sector: 'Energy & Mining',
    board: 'Mainboard',
  },
];

// Simple in-memory TTL cache
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}
const cache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs: number): void {
  cache.set(key, {value, expiresAt: Date.now() + ttlMs});
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function parseExchange(symbol: string, rawExchange?: string): ExchangeCode {
  if (symbol.endsWith('.NS') || rawExchange === 'NSI' || rawExchange === 'NSE') {
    return 'NSE';
  }
  if (symbol.endsWith('.BO') || rawExchange === 'BSE') {
    return 'BSE';
  }
  return 'OTHER';
}

function stripSuffix(symbol: string): string {
  return symbol.replace(/\.(NS|BO)$/i, '');
}

function formatDateISO(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
}

function computeSMA(values: number[], period: number): number | null {
  if (values.length < period) return null;
  const slice = values.slice(values.length - period);
  const sum = slice.reduce((acc, v) => acc + v, 0);
  return round2(sum / period);
}

function computeRSI(closes: number[], period = 14): number | null {
  if (closes.length <= period) return null;
  let gains = 0;
  let losses = 0;
  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return round2(100 - 100 / (1 + rs));
}

function computeStreaks(candles: CandlePoint[]): {
  profitStreak: number;
  lossStreak: number;
  streakReturnPct: number;
} {
  if (candles.length < 2) {
    return {profitStreak: 0, lossStreak: 0, streakReturnPct: 0};
  }
  let profitStreak = 0;
  for (let i = candles.length - 1; i >= 1; i--) {
    if (candles[i].close > candles[i - 1].close) profitStreak++;
    else break;
  }
  let lossStreak = 0;
  for (let i = candles.length - 1; i >= 1; i--) {
    if (candles[i].close < candles[i - 1].close) lossStreak++;
    else break;
  }

  let streakReturnPct = 0;
  const activeLen = profitStreak > 0 ? profitStreak : lossStreak;
  if (activeLen > 0) {
    const startIdx = Math.max(0, candles.length - 1 - activeLen);
    const startClose = candles[startIdx].close;
    const endClose = candles[candles.length - 1].close;
    if (startClose > 0) {
      streakReturnPct = round2(((endClose - startClose) / startClose) * 100);
    }
  }
  return {profitStreak, lossStreak, streakReturnPct};
}

function evaluateContinuation(
  candles: CandlePoint[],
  currentPrice: number,
  profitStreak: number,
  rsi14: number | null,
  sma5: number | null,
  sma20: number | null,
  sma50: number | null,
  volumeRatio: number,
): ContinuationOutlook {
  let score = 35;
  const signals: string[] = [];

  if (profitStreak >= 3) {
    score += 18;
    signals.push(`${profitStreak}-day winning streak`);
  } else if (profitStreak >= 1) {
    score += 6;
  }

  if (sma5 !== null && sma20 !== null) {
    if (currentPrice > sma5 && sma5 >= sma20) {
      score += 18;
      signals.push('Above 5 & 20-DMA trend');
    } else if (currentPrice > sma20) {
      score += 10;
      signals.push('Holding above 20-DMA');
    } else {
      score -= 10;
    }
  }

  if (sma50 !== null && currentPrice > sma50) {
    score += 8;
    signals.push('Bullish over 50-DMA');
  }

  if (rsi14 !== null) {
    if (rsi14 >= 50 && rsi14 <= 69) {
      score += 14;
      signals.push(`RSI ${rsi14} has headroom`);
    } else if (rsi14 >= 70) {
      score -= 8;
      signals.push(`RSI ${rsi14} overbought zone`);
    } else if (rsi14 < 40) {
      score -= 10;
      signals.push(`Weak RSI ${rsi14}`);
    }
  }

  if (volumeRatio >= 1.15) {
    score += 10;
    signals.push(`Volume ${Math.round((volumeRatio - 1) * 100)}% above avg`);
  } else if (volumeRatio < 0.7 && profitStreak >= 3) {
    score -= 6;
    signals.push('Light volume rally');
  }

  // Check higher lows across last 3 sessions
  if (candles.length >= 4) {
    const last3 = candles.slice(-3);
    if (last3[2].low >= last3[1].low && last3[1].low >= last3[0].low) {
      score += 9;
      signals.push('Higher lows structure');
    }
  }

  score = Math.max(5, Math.min(98, Math.round(score)));
  const level: 'Strong' | 'Moderate' | 'Caution' =
    score >= 68 ? 'Strong' : score >= 48 ? 'Moderate' : 'Caution';

  return {
    level,
    score,
    summary:
      level === 'Strong'
        ? 'Likely to continue upward'
        : level === 'Moderate'
          ? 'Steady, watch next close'
          : 'Profit-booking risk elevated',
    signals: signals.slice(0, 3),
  };
}

function evaluateDownsideRisk(
  candles: CandlePoint[],
  currentPrice: number,
  lossStreak: number,
  dropFrom5DHighPct: number,
  dayChangePct: number,
  rsi14: number | null,
  sma20: number | null,
  sma50: number | null,
  low10D: number,
  volumeRatio: number,
): DownsideRisk {
  let score = 15;
  const signals: string[] = [];

  if (dropFrom5DHighPct <= -5) {
    score += 28;
    signals.push(`Down ${Math.abs(dropFrom5DHighPct).toFixed(1)}% from 5D high`);
  } else if (dropFrom5DHighPct <= -3) {
    score += 14;
    signals.push(`${Math.abs(dropFrom5DHighPct).toFixed(1)}% off 5D high`);
  }

  if (dayChangePct <= -4) {
    score += 22;
    signals.push(`Sharp ${dayChangePct.toFixed(1)}% daily fall`);
  } else if (dayChangePct <= -2) {
    score += 12;
  }

  if (lossStreak >= 3) {
    score += 18;
    signals.push(`${lossStreak} red sessions in a row`);
  } else if (lossStreak === 2) {
    score += 9;
  }

  if (sma20 !== null && currentPrice < sma20) {
    score += 14;
    signals.push('Trading below 20-DMA');
  }

  if (sma50 !== null && currentPrice < sma50) {
    score += 10;
    signals.push('Below 50-DMA support');
  }

  if (low10D > 0 && currentPrice <= low10D * 1.01) {
    score += 14;
    signals.push('Testing/breaking 10D low');
  }

  if (rsi14 !== null && rsi14 < 42 && rsi14 > 22) {
    score += 10;
    signals.push(`Bearish RSI ${rsi14}`);
  }

  if (volumeRatio >= 1.25 && dayChangePct < 0) {
    score += 12;
    signals.push(`Heavy sell volume (${volumeRatio.toFixed(1)}x)`);
  }

  // Check lower highs & lower lows on last 3 sessions
  if (candles.length >= 3) {
    const last3 = candles.slice(-3);
    if (last3[2].high < last3[1].high && last3[2].low < last3[1].low) {
      score += 12;
      signals.push('Lower highs & lower lows');
    }
  }

  score = Math.max(5, Math.min(99, Math.round(score)));
  const level: 'High' | 'Medium' | 'Low' =
    score >= 58 ? 'High' : score >= 36 ? 'Medium' : 'Low';

  return {
    level,
    score,
    summary:
      level === 'High'
        ? 'High Alert: Further fall likely'
        : level === 'Medium'
          ? 'Watch closely: Mixed pressure'
          : 'Stable: Low breakdown risk',
    signals: signals.slice(0, 4),
  };
}

interface YahooChartResult {
  meta?: {
    symbol?: string;
    shortName?: string;
    longName?: string;
    exchangeName?: string;
    currency?: string;
    regularMarketPrice?: number;
    chartPreviousClose?: number;
    previousClose?: number;
    regularMarketDayHigh?: number;
    regularMarketDayLow?: number;
    regularMarketVolume?: number;
    fiftyTwoWeekHigh?: number;
    fiftyTwoWeekLow?: number;
    firstTradeDate?: number;
    regularMarketTime?: number;
  };
  timestamp?: number[];
  indicators?: {
    quote?: Array<{
      open?: Array<number | null>;
      high?: Array<number | null>;
      low?: Array<number | null>;
      close?: Array<number | null>;
      volume?: Array<number | null>;
    }>;
  };
}

async function fetchYahooChart(
  symbol: string,
  range: string,
  interval: string,
  ttlMs: number,
): Promise<YahooChartResult | null> {
  const safeSymbol = symbol.trim().toUpperCase();
  const cacheKey = `chart:${safeSymbol}:${range}:${interval}`;
  const cached = getCached<YahooChartResult>(cacheKey);
  if (cached) return cached;

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(safeSymbol)}?range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}`;
  try {
    const res = await fetch(url, {
      headers: {'User-Agent': USER_AGENT, Accept: 'application/json'},
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {chart?: {result?: YahooChartResult[]}};
    const result = data.chart?.result?.[0];
    if (!result || !result.meta) return null;
    setCached(cacheKey, result, ttlMs);
    return result;
  } catch {
    return null;
  }
}

function buildCandles(result: YahooChartResult): CandlePoint[] {
  const timestamps = result.timestamp ?? [];
  const quote = result.indicators?.quote?.[0];
  if (!quote || timestamps.length === 0) return [];

  const candles: CandlePoint[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const close = quote.close?.[i];
    if (close === null || close === undefined || Number.isNaN(close)) continue;
    const open = quote.open?.[i] ?? close;
    const high = quote.high?.[i] ?? close;
    const low = quote.low?.[i] ?? close;
    const volume = quote.volume?.[i] ?? 0;
    const prevClose = candles.length > 0 ? candles[candles.length - 1].close : open;
    const changePct = prevClose > 0 ? round2(((close - prevClose) / prevClose) * 100) : 0;

    candles.push({
      date: formatDateISO(timestamps[i]),
      open: round2(open),
      high: round2(high),
      low: round2(low),
      close: round2(close),
      volume: Math.round(volume),
      changePct,
    });
  }
  return candles;
}

async function analyzeSymbol(symbol: string, live = false): Promise<StockAnalysis | null> {
  const result = await fetchYahooChart(symbol, '3mo', '1d', live ? 5_000 : 90_000);
  if (!result || !result.meta) return null;

  const meta = result.meta;
  const candles = buildCandles(result);
  if (candles.length < 2) return null;

  const latest = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const currentPrice = round2(meta.regularMarketPrice ?? latest.close);
  const prevClose = round2(prev.close ?? meta.chartPreviousClose ?? currentPrice);
  const dayChange = round2(currentPrice - prevClose);
  const dayChangePct = prevClose > 0 ? round2((dayChange / prevClose) * 100) : 0;

  const closes = candles.map((c) => c.close);
  const last7Days = candles.slice(-7);
  const last5 = candles.slice(-5);
  const last10 = candles.slice(-10);

  const high5D = round2(Math.max(...last5.map((c) => c.high), currentPrice));
  const low10D = round2(Math.min(...last10.map((c) => c.low)));
  const dropFrom5DHighPct = high5D > 0 ? round2(((currentPrice - high5D) / high5D) * 100) : 0;

  const volSlice = candles.slice(-11, -1);
  const avgVolume10D =
    volSlice.length > 0
      ? Math.round(volSlice.reduce((s, c) => s + c.volume, 0) / volSlice.length)
      : latest.volume;
  const latestVol = meta.regularMarketVolume ?? latest.volume;
  const volumeRatio = avgVolume10D > 0 ? round2(latestVol / avgVolume10D) : 1;

  const {profitStreak, lossStreak, streakReturnPct} = computeStreaks(candles);
  const rsi14 = computeRSI(closes, 14);
  const sma5 = computeSMA(closes, 5);
  const sma20 = computeSMA(closes, 20);
  const sma50 = computeSMA(closes, 50);

  const continuation = evaluateContinuation(
    candles,
    currentPrice,
    profitStreak,
    rsi14,
    sma5,
    sma20,
    sma50,
    volumeRatio,
  );
  const downsideRisk = evaluateDownsideRisk(
    candles,
    currentPrice,
    lossStreak,
    dropFrom5DHighPct,
    dayChangePct,
    rsi14,
    sma20,
    sma50,
    low10D,
    volumeRatio,
  );

  return {
    symbol: meta.symbol || symbol,
    displaySymbol: stripSuffix(meta.symbol || symbol),
    name: meta.longName || meta.shortName || stripSuffix(symbol),
    exchange: parseExchange(meta.symbol || symbol, meta.exchangeName),
    currency: meta.currency || 'INR',
    currentPrice,
    prevClose,
    dayChange,
    dayChangePct,
    dayHigh: round2(meta.regularMarketDayHigh ?? latest.high),
    dayLow: round2(meta.regularMarketDayLow ?? latest.low),
    volume: Math.round(latestVol),
    avgVolume10D,
    volumeRatio,
    high5D,
    low10D,
    dropFrom5DHighPct,
    week52High: round2(meta.fiftyTwoWeekHigh ?? high5D),
    week52Low: round2(meta.fiftyTwoWeekLow ?? low10D),
    listingDate: meta.firstTradeDate ? formatDateISO(meta.firstTradeDate) : null,
    profitStreak,
    lossStreak,
    streakReturnPct,
    rsi14,
    sma5,
    sma20,
    sma50,
    continuation,
    downsideRisk,
    last7Days,
    updatedAt: meta.regularMarketTime
      ? new Date(meta.regularMarketTime * 1000).toISOString()
      : new Date().toISOString(),
  };
}

async function fetchRecentListings(): Promise<RecentListing[]> {
  const cacheKey = 'recent-listings:all';
  const cached = getCached<RecentListing[]>(cacheKey);
  if (cached) return cached;

  const nowMs = Date.now();
  const rows = await Promise.all(
    RECENT_IPO_META.map(async (item): Promise<RecentListing | null> => {
      const result = await fetchYahooChart(item.symbol, '2mo', '1d', 120_000);
      if (!result || !result.meta) return null;
      const candles = buildCandles(result);
      if (candles.length === 0) return null;

      const meta = result.meta;
      const first = candles[0];
      const latest = candles[candles.length - 1];
      const prev = candles.length >= 2 ? candles[candles.length - 2] : first;

      const listingDate = meta.firstTradeDate
        ? formatDateISO(meta.firstTradeDate)
        : first.date || item.listingDate;

      const listingMs = Date.parse(listingDate);
      const daysSinceListing = Math.max(
        1,
        Math.round((nowMs - (Number.isNaN(listingMs) ? nowMs : listingMs)) / 86_400_000),
      );

      const listingPrice = round2(first.open > 0 ? first.open : first.close);
      const currentPrice = round2(meta.regularMarketPrice ?? latest.close);
      const profitAmount = round2(currentPrice - listingPrice);
      const profitPct =
        listingPrice > 0 ? round2((profitAmount / listingPrice) * 100) : 0;
      const dayChangePct =
        prev.close > 0 ? round2(((currentPrice - prev.close) / prev.close) * 100) : 0;

      return {
        symbol: meta.symbol || item.symbol,
        displaySymbol: stripSuffix(meta.symbol || item.symbol),
        name: meta.longName || meta.shortName || item.fallbackName,
        exchange: parseExchange(meta.symbol || item.symbol, meta.exchangeName),
        sector: item.sector,
        board: item.board,
        listingDate,
        daysSinceListing,
        listingPrice,
        currentPrice,
        profitAmount,
        profitPct,
        dayChangePct,
        volume: Math.round(meta.regularMarketVolume ?? latest.volume),
        highSinceListing: round2(Math.max(...candles.map((c) => c.high), currentPrice)),
        lowSinceListing: round2(Math.min(...candles.map((c) => c.low), currentPrice)),
        currency: meta.currency || 'INR',
        isProfitable: profitAmount >= 0,
      };
    }),
  );

  const filtered = rows
    .filter((r): r is RecentListing => r !== null)
    .sort((a, b) => b.listingDate.localeCompare(a.listingDate));

  setCached(cacheKey, filtered, 120_000);
  return filtered;
}

// Established Indian NSE companies evaluated live for strong quality + under ₹200 low valuation
const GOLDZONE_UNIVERSE: Array<{
  symbol: string;
  sector: string;
  companyStrength: string;
  baseStrength: number; // 1–30 foundational quality weight
}> = [
  {
    symbol: 'WIPRO.NS',
    sector: 'IT Services',
    companyStrength: 'Global IT giant, strong cash balance & steady export revenue',
    baseStrength: 29,
  },
  {
    symbol: 'TATASTEEL.NS',
    sector: 'Metals & Steel',
    companyStrength: 'Tata Group flagship steelmaker with integrated mining & India demand tailwind',
    baseStrength: 28,
  },
  {
    symbol: 'IOC.NS',
    sector: 'Oil & Gas (PSU)',
    companyStrength: 'Maharatna refiner & fuel network leader with consistent dividend track record',
    baseStrength: 28,
  },
  {
    symbol: 'IGL.NS',
    sector: 'City Gas Distribution',
    companyStrength: 'Debt-free CGD leader supplying PNG/CNG across Delhi-NCR with high margins',
    baseStrength: 27,
  },
  {
    symbol: 'ASHOKLEY.NS',
    sector: 'Commercial Vehicles',
    companyStrength: 'Top 2 Indian CV manufacturer expanding into EV buses & defence mobility',
    baseStrength: 27,
  },
  {
    symbol: 'CANBK.NS',
    sector: 'PSU Banking',
    companyStrength: 'Major nationalized bank with improving asset quality & strong loan growth',
    baseStrength: 26,
  },
  {
    symbol: 'MOTHERSON.NS',
    sector: 'Auto Components',
    companyStrength: 'Global Tier-1 auto supplier with diversified EV & aerospace order book',
    baseStrength: 27,
  },
  {
    symbol: 'NMDC.NS',
    sector: 'Mining & Minerals',
    companyStrength: 'India’s largest iron ore miner, low-cost producer & high cash reserves',
    baseStrength: 26,
  },
  {
    symbol: 'CESC.NS',
    sector: 'Power Utility',
    companyStrength: 'RP-Sanjiv Goenka integrated power utility with regulated steady earnings',
    baseStrength: 25,
  },
  {
    symbol: 'RVNL.NS',
    sector: 'Railways Infra',
    companyStrength: 'Navratna railway EPC leader backed by multi-year national capex pipeline',
    baseStrength: 26,
  },
  {
    symbol: 'SAIL.NS',
    sector: 'Metals & Steel (PSU)',
    companyStrength: 'Maharatna steel producer with captive iron ore & infra cycle leverage',
    baseStrength: 24,
  },
  {
    symbol: 'PNB.NS',
    sector: 'PSU Banking',
    companyStrength: 'Large pan-India PSU bank with rising CASA deposit base & NPA recovery',
    baseStrength: 25,
  },
  {
    symbol: 'BANKINDIA.NS',
    sector: 'PSU Banking',
    companyStrength: 'Established public sector bank with broad branch reach & steady profitability',
    baseStrength: 24,
  },
  {
    symbol: 'IDFCFIRSTB.NS',
    sector: 'Private Banking',
    companyStrength: 'Fast-growing retail private bank with strong digital deposit franchise',
    baseStrength: 25,
  },
  {
    symbol: 'NBCC.NS',
    sector: 'Construction & Infra',
    companyStrength: 'Navratna PSU redevelopment specialist with asset-light order book',
    baseStrength: 23,
  },
  {
    symbol: 'GMRAIRPORT.NS',
    sector: 'Airports & Infra',
    companyStrength: 'India’s largest private airport operator benefiting from rising air traffic',
    baseStrength: 23,
  },
  {
    symbol: 'HFCL.NS',
    sector: 'Telecom Infra',
    companyStrength: 'Optical fiber & 5G network equipment maker with export & defence orders',
    baseStrength: 22,
  },
  {
    symbol: 'RCF.NS',
    sector: 'Fertilizers & Chemicals',
    companyStrength: 'Leading PSU fertilizer manufacturer with steady rural demand support',
    baseStrength: 21,
  },
  {
    symbol: 'IOB.NS',
    sector: 'PSU Banking',
    companyStrength: 'South India–focused public bank delivering steady turnaround & profits',
    baseStrength: 20,
  },
  {
    symbol: 'UCOBANK.NS',
    sector: 'PSU Banking',
    companyStrength: 'Public sector lender with improved balance sheet & lower credit costs',
    baseStrength: 19,
  },
  {
    symbol: 'IFCI.NS',
    sector: 'Financial Services',
    companyStrength: 'Government-backed development finance institution under restructuring',
    baseStrength: 16,
  },
  // Verified quality & turnaround NSE shares currently trading under ₹50
  {
    symbol: 'MSUMI.NS',
    sector: 'Auto Components',
    companyStrength: 'Debt-free wiring harness market leader (Motherson Group) with strong EV exposure',
    baseStrength: 27,
  },
  {
    symbol: 'EQUITASBNK.NS',
    sector: 'Small Finance Bank',
    companyStrength: 'Well-diversified retail SFB with strong micro-LAP & deposit franchise',
    baseStrength: 23,
  },
  {
    symbol: 'SUZLON.NS',
    sector: 'Renewable Energy',
    companyStrength: 'India’s largest wind turbine maker backed by strong clean-energy order book',
    baseStrength: 24,
  },
  {
    symbol: 'TRIDENT.NS',
    sector: 'Textiles & Paper',
    companyStrength: 'Leading home textile & paper exporter supplying global retail chains',
    baseStrength: 22,
  },
  {
    symbol: 'CENTRALBK.NS',
    sector: 'PSU Banking',
    companyStrength: 'Nationalized bank with rising profitability & steadily declining NPAs',
    baseStrength: 21,
  },
  {
    symbol: 'IRB.NS',
    sector: 'Highways & Infra',
    companyStrength: 'India’s largest private toll-road & highway BOT operator with steady cash flows',
    baseStrength: 22,
  },
  {
    symbol: 'PATELENG.NS',
    sector: 'Hydro & Infra',
    companyStrength: 'Established hydropower & tunneling EPC specialist with multi-year order book',
    baseStrength: 20,
  },
  {
    symbol: 'YESBANK.NS',
    sector: 'Private Banking',
    companyStrength: 'Large private lender in balance-sheet turnaround with strong digital payments base',
    baseStrength: 19,
  },
  {
    symbol: 'PSB.NS',
    sector: 'PSU Banking',
    companyStrength: 'North India public sector bank showing improving asset quality & steady profits',
    baseStrength: 19,
  },
];

async function fetchGoldZoneStocks(force = false): Promise<GoldZoneStock[]> {
  const cacheKey = 'goldzone:all';
  if (!force) {
    const cached = getCached<GoldZoneStock[]>(cacheKey);
    if (cached) return cached;
  }

  const results = await Promise.all(
    GOLDZONE_UNIVERSE.map(async (meta): Promise<GoldZoneStock | null> => {
      const stock = await analyzeSymbol(meta.symbol, force);
      if (!stock) return null;
      // Strictly keep live shares trading below ₹200
      if (!(stock.currentPrice > 0 && stock.currentPrice < 200)) return null;

      const high52 = Math.max(stock.week52High || stock.currentPrice, stock.currentPrice);
      const low52 = Math.min(
        stock.week52Low > 0 ? stock.week52Low : stock.currentPrice,
        stock.currentPrice,
      );
      const discountFrom52WHighPct =
        high52 > 0 ? round2(((high52 - stock.currentPrice) / high52) * 100) : 0;
      const upsideTo52WHighPct =
        stock.currentPrice > 0
          ? round2(((high52 - stock.currentPrice) / stock.currentPrice) * 100)
          : 0;
      const rangeSpan = high52 - low52;
      const positionIn52WRangePct =
        rangeSpan > 0
          ? round2(Math.max(0, Math.min(100, ((stock.currentPrice - low52) / rangeSpan) * 100)))
          : 50;

      // Score blend: Fundamental Strength (0-30) + Valuation Discount vs 52W High (0-38) + Upside Recovery Setup (0-31)
      const discountPts = Math.min(38, Math.max(0, discountFrom52WHighPct * 0.95));
      let recoveryPts = Math.min(16, Math.round(stock.continuation.score * 0.16));
      if (stock.rsi14 !== null) {
        if (stock.rsi14 <= 38) recoveryPts += 9;
        else if (stock.rsi14 <= 52) recoveryPts += 7;
        else if (stock.rsi14 <= 64) recoveryPts += 4;
      }
      if (stock.dayChangePct > 0) recoveryPts += 3;
      if (stock.volumeRatio >= 1.15) recoveryPts += 3;
      if (stock.profitStreak >= 2) recoveryPts += 2;
      if (stock.sma20 !== null && stock.currentPrice >= stock.sma20 * 0.98) recoveryPts += 2;
      recoveryPts = Math.min(31, recoveryPts);

      const goldScore = Math.max(
        1,
        Math.min(99, Math.round(meta.baseStrength + discountPts + recoveryPts)),
      );

      const tier: GoldZoneStock['tier'] =
        goldScore >= 72 && discountFrom52WHighPct >= 18
          ? 'Prime Pick'
          : goldScore >= 58 || discountFrom52WHighPct >= 20
            ? 'Value Buy'
            : 'Accumulate';

      const valueSummary =
        discountFrom52WHighPct >= 25
          ? `Apne 52-week high (₹${high52.toFixed(0)}) se ${discountFrom52WHighPct.toFixed(1)}% sasta mil raha hai — strong company low rate par.`
          : discountFrom52WHighPct >= 12
            ? `52-week high (₹${high52.toFixed(0)}) se ${discountFrom52WHighPct.toFixed(1)}% discount par under-₹200 value zone me hai.`
            : `Under-₹200 range me stable hai; 52-week high (₹${high52.toFixed(0)}) ke kareeb strength dikha raha hai.`;

      const upsideReasons: string[] = [];
      if (upsideTo52WHighPct >= 15) {
        upsideReasons.push(
          `52W high tak wapas jaane par +${upsideTo52WHighPct.toFixed(1)}% upside potential`,
        );
      }
      if (stock.rsi14 !== null && stock.rsi14 <= 40) {
        upsideReasons.push(`RSI ${stock.rsi14.toFixed(0)} oversold rebound zone me hai`);
      } else if (stock.rsi14 !== null && stock.rsi14 <= 58) {
        upsideReasons.push(`RSI ${stock.rsi14.toFixed(0)} balanced zone — upar jane ki jagah hai`);
      }
      if (positionIn52WRangePct <= 40) {
        upsideReasons.push(
          `52W range ke lower ${Math.round(positionIn52WRangePct)}% hisse me trade kar raha hai`,
        );
      }
      if (stock.profitStreak >= 2) {
        upsideReasons.push(
          `Lagatar ${stock.profitStreak} din se green close (+${stock.streakReturnPct.toFixed(2)}%)`,
        );
      }
      if (stock.sma50 !== null && stock.currentPrice > stock.sma50) {
        upsideReasons.push(`Price 50-DMA (₹${stock.sma50.toFixed(1)}) se upar support le raha hai`);
      } else if (stock.sma20 !== null && stock.currentPrice > stock.sma20) {
        upsideReasons.push(`20-DMA (₹${stock.sma20.toFixed(1)}) ke upar fresh recovery signal`);
      }
      if (stock.volumeRatio >= 1.15 && stock.dayChangePct >= 0) {
        upsideReasons.push(
          `Buying volume normal se ${Math.round((stock.volumeRatio - 1) * 100)}% zyada hai`,
        );
      }
      if (upsideReasons.length === 0) {
        upsideReasons.push('Strong sector brand; gradual accumulation zone me support bana raha hai');
      }

      return {
        ...stock,
        sector: meta.sector,
        companyStrength: meta.companyStrength,
        discountFrom52WHighPct,
        upsideTo52WHighPct,
        positionIn52WRangePct,
        goldScore,
        tier,
        valueSummary,
        upsideReasons: upsideReasons.slice(0, 3),
      };
    }),
  );

  const filtered = results
    .filter((s): s is GoldZoneStock => s !== null)
    .sort((a, b) => {
      if (b.goldScore !== a.goldScore) return b.goldScore - a.goldScore;
      return b.discountFrom52WHighPct - a.discountFrom52WHighPct;
    });

  setCached(cacheKey, filtered, 120_000);
  return filtered;
}

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ok: true, asOf: new Date().toISOString()});
});

app.get('/api/dashboard', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1';
    if (forceRefresh) {
      cache.clear();
    }

    const [stockResults, recentListings] = await Promise.all([
      Promise.all(MARKET_UNIVERSE.map((sym) => analyzeSymbol(sym))),
      fetchRecentListings(),
    ]);

    const stocks = stockResults
      .filter((s): s is StockAnalysis => s !== null)
      .sort((a, b) => {
        if (b.profitStreak !== a.profitStreak) return b.profitStreak - a.profitStreak;
        return b.continuation.score - a.continuation.score;
      });

    const threeDayWinners = stocks.filter((s) => s.profitStreak >= 3);

    res.json({
      asOf: new Date().toISOString(),
      trackedCount: stocks.length,
      stocks,
      threeDayWinners,
      recentListings,
    });
  } catch (err) {
    res.status(500).json({error: err instanceof Error ? err.message : 'Failed to load market data'});
  }
});

app.get('/api/recent-listings', async (_req, res) => {
  try {
    const recentListings = await fetchRecentListings();
    res.json({recentListings, asOf: new Date().toISOString()});
  } catch (err) {
    res.status(500).json({error: err instanceof Error ? err.message : 'Failed to load recent listings'});
  }
});

app.get('/api/goldzone', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1';
    const stocks = await fetchGoldZoneStocks(forceRefresh);
    res.json({
      asOf: new Date().toISOString(),
      count: stocks.length,
      stocks,
    });
  } catch (err) {
    res.status(500).json({error: err instanceof Error ? err.message : 'Failed to load GOLDZone picks'});
  }
});

app.post('/api/quotes', async (req, res) => {
  try {
    const rawSymbols = Array.isArray(req.body?.symbols) ? req.body.symbols : [];
    const symbols: string[] = Array.from(
      new Set(
        rawSymbols
          .map((s: unknown) => (typeof s === 'string' ? s.trim().toUpperCase() : ''))
          .filter((s: string) => /^[A-Z0-9.\-&^]{1,20}$/.test(s)),
      ),
    ).slice(0, 40) as string[];

    if (symbols.length === 0) {
      res.json({stocks: [], asOf: new Date().toISOString()});
      return;
    }

    const live = req.body?.live === true || req.query.live === '1';
    const results = await Promise.all(symbols.map((sym) => analyzeSymbol(sym, live)));
    res.json({
      stocks: results.filter((s): s is StockAnalysis => s !== null),
      asOf: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({error: err instanceof Error ? err.message : 'Failed to fetch quotes'});
  }
});

app.get('/api/search', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q.length < 1) {
      res.json({results: []});
      return;
    }
    const cacheKey = `search:${q.toLowerCase()}`;
    const cached = getCached<SearchResultItem[]>(cacheKey);
    if (cached) {
      res.json({results: cached});
      return;
    }

    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=10&newsCount=0`;
    const response = await fetch(url, {
      headers: {'User-Agent': USER_AGENT, Accept: 'application/json'},
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) {
      res.json({results: []});
      return;
    }
    const data = (await response.json()) as {
      quotes?: Array<{
        symbol?: string;
        shortname?: string;
        longname?: string;
        exchange?: string;
        quoteType?: string;
      }>;
    };

    const items: SearchResultItem[] = (data.quotes ?? [])
      .filter((item) => item.symbol && (item.quoteType === 'EQUITY' || item.quoteType === 'ETF'))
      .map((item) => ({
        symbol: item.symbol!,
        displaySymbol: stripSuffix(item.symbol!),
        name: item.longname || item.shortname || item.symbol!,
        exchange:
          item.symbol!.endsWith('.NS') || item.exchange === 'NSI'
            ? 'NSE'
            : item.symbol!.endsWith('.BO') || item.exchange === 'BSE'
              ? 'BSE'
              : item.exchange || 'MARKET',
        type: item.quoteType || 'EQUITY',
      }))
      .sort((a, b) => {
        const aIn = a.exchange === 'NSE' ? 0 : a.exchange === 'BSE' ? 1 : 2;
        const bIn = b.exchange === 'NSE' ? 0 : b.exchange === 'BSE' ? 1 : 2;
        return aIn - bIn;
      })
      .slice(0, 8);

    setCached(cacheKey, items, 300_000);
    res.json({results: items});
  } catch {
    res.json({results: []});
  }
});

app.get('/api/history', async (req, res) => {
  try {
    const symbol = typeof req.query.symbol === 'string' ? req.query.symbol.trim().toUpperCase() : '';
    const requestedRange = typeof req.query.range === 'string' ? req.query.range : '1y';
    const validRanges: Record<string, {range: HistoryRange; interval: string}> = {
      '1mo': {range: '1mo', interval: '1d'},
      '3mo': {range: '3mo', interval: '1d'},
      '6mo': {range: '6mo', interval: '1d'},
      '1y': {range: '1y', interval: '1d'},
      '3y': {range: '3y', interval: '1wk'},
      '5y': {range: '5y', interval: '1wk'},
      max: {range: 'max', interval: '1mo'},
    };
    const cfg = validRanges[requestedRange] || validRanges['1y'];

    if (!symbol || !/^[A-Z0-9.\-&^]{1,20}$/.test(symbol)) {
      res.status(400).json({error: 'Invalid stock symbol'});
      return;
    }

    const [result, analysis] = await Promise.all([
      fetchYahooChart(symbol, cfg.range, cfg.interval, 180_000),
      analyzeSymbol(symbol),
    ]);

    if (!result || !result.meta) {
      res.status(404).json({error: `No historical data found for ${symbol}`});
      return;
    }

    const candles = buildCandles(result);
    if (candles.length === 0) {
      res.status(404).json({error: `Empty price history for ${symbol}`});
      return;
    }

    const meta = result.meta;
    const periodOpen = candles[0].open || candles[0].close;
    const currentPrice = round2(meta.regularMarketPrice ?? candles[candles.length - 1].close);
    const periodHigh = round2(Math.max(...candles.map((c) => c.high), currentPrice));
    const periodLow = round2(Math.min(...candles.map((c) => c.low), currentPrice));
    const periodReturnPct =
      periodOpen > 0 ? round2(((currentPrice - periodOpen) / periodOpen) * 100) : 0;

    const payload: StockHistoryResponse = {
      symbol: meta.symbol || symbol,
      displaySymbol: stripSuffix(meta.symbol || symbol),
      name: meta.longName || meta.shortName || stripSuffix(symbol),
      exchange: parseExchange(meta.symbol || symbol, meta.exchangeName),
      currency: meta.currency || 'INR',
      range: cfg.range,
      listingDate: meta.firstTradeDate ? formatDateISO(meta.firstTradeDate) : candles[0].date,
      currentPrice,
      periodOpen: round2(periodOpen),
      periodHigh,
      periodLow,
      periodReturnPct,
      week52High: round2(meta.fiftyTwoWeekHigh ?? periodHigh),
      week52Low: round2(meta.fiftyTwoWeekLow ?? periodLow),
      sma20: analysis?.sma20 ?? computeSMA(candles.map((c) => c.close), 20),
      sma50: analysis?.sma50 ?? computeSMA(candles.map((c) => c.close), 50),
      rsi14: analysis?.rsi14 ?? computeRSI(candles.map((c) => c.close), 14),
      profitStreak: analysis?.profitStreak ?? 0,
      lossStreak: analysis?.lossStreak ?? 0,
      continuation:
        analysis?.continuation ?? {
          level: 'Moderate',
          score: 50,
          summary: 'Insufficient recent daily data',
          signals: [],
        },
      downsideRisk:
        analysis?.downsideRisk ?? {
          level: 'Low',
          score: 20,
          summary: 'Insufficient recent daily data',
          signals: [],
        },
      candles,
      updatedAt: new Date().toISOString(),
    };

    res.json(payload);
  } catch (err) {
    res.status(500).json({error: err instanceof Error ? err.message : 'Failed to load stock history'});
  }
});

// ---------------------------------------------------------------------------
// Free Built-In Account Auth + Optional Free Google Sign-In (GitHub-ready)
// ---------------------------------------------------------------------------

interface StoredUser {
  id: string;
  name: string;
  email: string;
  provider: 'local' | 'google';
  picture?: string;
  salt?: string;
  passwordHash?: string;
  createdAt: string;
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  expiresAt: number;
}

const DATA_DIR = path.resolve(__dirname, 'data');
const ALLOWED_DATA_FILES = new Set(['users.json', 'sessions.json', 'user-data.json']);
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SYMBOL_REGEX = /^[A-Z0-9.\-&^]{1,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function resolveDataFile(fileName: string): string {
  if (!ALLOWED_DATA_FILES.has(fileName)) {
    throw new Error('Disallowed data file');
  }
  const resolved = path.resolve(DATA_DIR, fileName);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data path');
  }
  return resolved;
}

function readJsonStore<T>(fileName: string, fallback: T): T {
  try {
    const filePath = resolveDataFile(fileName);
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStore(fileName: string, value: unknown): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  const filePath = resolveDataFile(fileName);
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(value, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function toPublicUser(u: StoredUser): AuthUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    provider: u.provider,
    picture: u.picture,
    createdAt: u.createdAt,
  };
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function hashPassword(password: string, saltHex: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, saltHex, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey.toString('hex'));
    });
  });
}

async function verifyPassword(
  password: string,
  saltHex: string,
  expectedHashHex: string,
): Promise<boolean> {
  const actualHex = await hashPassword(password, saltHex);
  const a = Buffer.from(actualHex, 'hex');
  const b = Buffer.from(expectedHashHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function createSessionForUser(userId: string): string {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const sessions = readJsonStore<StoredSession[]>('sessions.json', []).filter(
    (s) => s.expiresAt > now,
  );
  sessions.push({
    tokenHash: hashToken(token),
    userId,
    expiresAt: now + SESSION_TTL_MS,
  });
  writeJsonStore('sessions.json', sessions.slice(-200));
  return token;
}

function extractBearerToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length >= 20 ? token : null;
}

function getAuthenticatedUser(req: express.Request): AuthUser | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const tokenHash = hashToken(token);
  const now = Date.now();
  const sessions = readJsonStore<StoredSession[]>('sessions.json', []);
  const session = sessions.find((s) => s.tokenHash === tokenHash && s.expiresAt > now);
  if (!session) return null;
  const users = readJsonStore<StoredUser[]>('users.json', []);
  const user = users.find((u) => u.id === session.userId);
  return user ? toPublicUser(user) : null;
}

function defaultWorkspaceData(): UserWorkspaceData {
  return {
    myShares: [],
    watchlist: ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS'],
    alertJone: [],
    priceAlerts: [],
  };
}

function sanitizeWorkspacePayload(body: unknown): UserWorkspaceData {
  const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

  const rawWatchlist = Array.isArray(raw.watchlist) ? raw.watchlist : [];
  const watchlist = Array.from(
    new Set(
      rawWatchlist
        .map((s) => (typeof s === 'string' ? s.trim().toUpperCase() : ''))
        .filter((s) => SYMBOL_REGEX.test(s)),
    ),
  ).slice(0, 60);

  const rawShares = Array.isArray(raw.myShares) ? raw.myShares : [];
  const myShares: MyShareItem[] = rawShares
    .slice(0, 120)
    .map((item): MyShareItem | null => {
      if (!item || typeof item !== 'object') return null;
      const r = item as Record<string, unknown>;
      const symbol = typeof r.symbol === 'string' ? r.symbol.trim().toUpperCase() : '';
      const buyPrice = Number(r.buyPrice);
      const quantity = Number(r.quantity);
      if (!SYMBOL_REGEX.test(symbol)) return null;
      if (!Number.isFinite(buyPrice) || buyPrice <= 0) return null;
      if (!Number.isFinite(quantity) || quantity <= 0) return null;
      return {
        id:
          typeof r.id === 'string' && r.id.length <= 64
            ? r.id
            : `ms_${crypto.randomBytes(6).toString('hex')}`,
        symbol,
        name: typeof r.name === 'string' ? r.name.trim().slice(0, 100) : symbol,
        buyPrice: round2(buyPrice),
        quantity: round2(quantity),
        buyDate: typeof r.buyDate === 'string' ? r.buyDate.slice(0, 10) : undefined,
        notes: typeof r.notes === 'string' ? r.notes.trim().slice(0, 200) : undefined,
        addedAt:
          typeof r.addedAt === 'string' ? r.addedAt.slice(0, 32) : new Date().toISOString(),
      };
    })
    .filter((x): x is MyShareItem => x !== null);

  const rawAlertJone = Array.isArray(raw.alertJone) ? raw.alertJone : [];
  const alertJone: AlertJoneItem[] = rawAlertJone
    .slice(0, 60)
    .map((item): AlertJoneItem | null => {
      if (!item || typeof item !== 'object') return null;
      const r = item as Record<string, unknown>;
      const symbol = typeof r.symbol === 'string' ? r.symbol.trim().toUpperCase() : '';
      if (!SYMBOL_REGEX.test(symbol)) return null;
      const buyPrice = Number(r.buyPrice);
      const dropThresholdPct = Number(r.dropThresholdPct);
      return {
        symbol,
        name: typeof r.name === 'string' ? r.name.trim().slice(0, 100) : symbol,
        addedAt:
          typeof r.addedAt === 'string' ? r.addedAt.slice(0, 32) : new Date().toISOString(),
        buyPrice: Number.isFinite(buyPrice) && buyPrice >= 0 ? round2(buyPrice) : 0,
        dropThresholdPct:
          Number.isFinite(dropThresholdPct) && dropThresholdPct > 0 && dropThresholdPct <= 80
            ? round2(dropThresholdPct)
            : 5,
        notes: typeof r.notes === 'string' ? r.notes.trim().slice(0, 200) : undefined,
      };
    })
    .filter((x): x is AlertJoneItem => x !== null);

  const rawPriceAlerts = Array.isArray(raw.priceAlerts) ? raw.priceAlerts : [];
  const priceAlerts: PriceAlertRule[] = rawPriceAlerts
    .slice(0, 80)
    .map((item): PriceAlertRule | null => {
      if (!item || typeof item !== 'object') return null;
      const r = item as Record<string, unknown>;
      const symbol = typeof r.symbol === 'string' ? r.symbol.trim().toUpperCase() : '';
      const cond = r.condition;
      const targetValue = Number(r.targetValue);
      if (!SYMBOL_REGEX.test(symbol)) return null;
      if (cond !== 'above' && cond !== 'below' && cond !== 'drop_pct') return null;
      if (!Number.isFinite(targetValue) || targetValue <= 0) return null;
      const refPrice = Number(r.referencePrice);
      return {
        id:
          typeof r.id === 'string' && r.id.length <= 64
            ? r.id
            : `pa_${crypto.randomBytes(6).toString('hex')}`,
        symbol,
        name: typeof r.name === 'string' ? r.name.trim().slice(0, 100) : symbol,
        condition: cond,
        targetValue: round2(targetValue),
        referencePrice:
          Number.isFinite(refPrice) && refPrice > 0 ? round2(refPrice) : undefined,
        active: Boolean(r.active),
        createdAt:
          typeof r.createdAt === 'string'
            ? r.createdAt.slice(0, 32)
            : new Date().toISOString(),
        lastTriggeredAt:
          typeof r.lastTriggeredAt === 'string' ? r.lastTriggeredAt.slice(0, 32) : undefined,
      };
    })
    .filter((x): x is PriceAlertRule => x !== null);

  return {myShares, watchlist, alertJone, priceAlerts};
}

app.get('/api/auth/config', (_req, res) => {
  const googleClientId = (process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  res.json({
    googleEnabled: googleClientId.length > 0,
    googleClientId: googleClientId || null,
    localAuthEnabled: true,
  });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (rawName.length < 2 || rawName.length > 60) {
      res.status(400).json({error: 'Naam 2 se 60 characters ka hona chahiye.'});
      return;
    }
    if (!EMAIL_REGEX.test(email) || email.length > 120) {
      res.status(400).json({error: 'Sahi email address daalein.'});
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({error: 'Password kam se kam 6 characters ka rakhein.'});
      return;
    }

    const users = readJsonStore<StoredUser[]>('users.json', []);
    if (users.some((u) => u.email === email)) {
      res.status(409).json({error: 'Ye email already registered hai. Login karein.'});
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = await hashPassword(password, salt);
    const newUser: StoredUser = {
      id: `u_${crypto.randomBytes(10).toString('hex')}`,
      name: rawName,
      email,
      provider: 'local',
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    writeJsonStore('users.json', users);

    // Every new user starts with a clean, isolated My Shares list
    const allUserData = readJsonStore<Record<string, UserWorkspaceData>>('user-data.json', {});
    allUserData[newUser.id] = defaultWorkspaceData();
    writeJsonStore('user-data.json', allUserData);

    const token = createSessionForUser(newUser.id);
    res.status(201).json({token, user: toPublicUser(newUser)});
  } catch {
    res.status(500).json({error: 'Account create nahi ho paya. Dobara try karein.'});
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_REGEX.test(email) || password.length < 1) {
      res.status(400).json({error: 'Email aur password dono zaroori hain.'});
      return;
    }

    const users = readJsonStore<StoredUser[]>('users.json', []);
    const user = users.find((u) => u.email === email);
    if (!user || !user.salt || !user.passwordHash) {
      res.status(401).json({error: 'Galat email ya password.'});
      return;
    }

    const ok = await verifyPassword(password, user.salt, user.passwordHash);
    if (!ok) {
      res.status(401).json({error: 'Galat email ya password.'});
      return;
    }

    const token = createSessionForUser(user.id);
    res.json({token, user: toPublicUser(user)});
  } catch {
    res.status(500).json({error: 'Login nahi ho paya. Dobara try karein.'});
  }
});

app.post('/api/auth/google', async (req, res) => {
  try {
    const expectedClientId = (
      process.env.GOOGLE_CLIENT_ID ||
      process.env.VITE_GOOGLE_CLIENT_ID ||
      ''
    ).trim();
    if (!expectedClientId) {
      res.status(400).json({
        error: 'Google Sign-In abhi configure nahi hai. .env me GOOGLE_CLIENT_ID set karein.',
      });
      return;
    }

    const idToken = typeof req.body?.credential === 'string' ? req.body.credential.trim() : '';
    if (idToken.length < 20) {
      res.status(400).json({error: 'Invalid Google credential.'});
      return;
    }

    const verifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`;
    const verifyRes = await fetch(verifyUrl, {signal: AbortSignal.timeout(7000)});
    if (!verifyRes.ok) {
      res.status(401).json({error: 'Google token verify nahi ho saka.'});
      return;
    }

    const claims = (await verifyRes.json()) as {
      aud?: string;
      email?: string;
      email_verified?: string | boolean;
      name?: string;
      picture?: string;
      exp?: string;
    };

    const expSec = Number(claims.exp || 0);
    const isVerified = claims.email_verified === true || claims.email_verified === 'true';
    if (
      claims.aud !== expectedClientId ||
      !isVerified ||
      !claims.email ||
      (expSec > 0 && expSec * 1000 < Date.now())
    ) {
      res.status(401).json({error: 'Google sign-in verification fail ho gaya.'});
      return;
    }

    const email = claims.email.trim().toLowerCase();
    const safePicture =
      typeof claims.picture === 'string' && claims.picture.startsWith('https://')
        ? claims.picture
        : undefined;

    const users = readJsonStore<StoredUser[]>('users.json', []);
    let user = users.find((u) => u.email === email);
    if (!user) {
      user = {
        id: `u_${crypto.randomBytes(10).toString('hex')}`,
        name: (claims.name || email.split('@')[0]).slice(0, 60),
        email,
        provider: 'google',
        picture: safePicture,
        createdAt: new Date().toISOString(),
      };
      users.push(user);
      writeJsonStore('users.json', users);

      const allUserData = readJsonStore<Record<string, UserWorkspaceData>>('user-data.json', {});
      allUserData[user.id] = defaultWorkspaceData();
      writeJsonStore('user-data.json', allUserData);
    }

    const token = createSessionForUser(user.id);
    res.json({token, user: toPublicUser(user)});
  } catch {
    res.status(500).json({error: 'Google sign-in failed.'});
  }
});

app.get('/api/auth/me', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({error: 'Not authenticated'});
    return;
  }
  res.json({user});
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) {
    const tokenHash = hashToken(token);
    const sessions = readJsonStore<StoredSession[]>('sessions.json', []).filter(
      (s) => s.tokenHash !== tokenHash,
    );
    writeJsonStore('sessions.json', sessions);
  }
  res.json({ok: true});
});

app.get('/api/user/data', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({error: 'Please log in to access your saved shares.'});
    return;
  }
  const allUserData = readJsonStore<Record<string, UserWorkspaceData>>('user-data.json', {});
  const data = allUserData[user.id] ?? defaultWorkspaceData();
  res.json({data});
});

app.put('/api/user/data', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({error: 'Please log in to save your shares.'});
    return;
  }
  const sanitized = sanitizeWorkspacePayload(req.body);
  const allUserData = readJsonStore<Record<string, UserWorkspaceData>>('user-data.json', {});
  allUserData[user.id] = sanitized;
  writeJsonStore('user-data.json', allUserData);
  res.json({ok: true, data: sanitized});
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SharePerfect server running on http://localhost:${PORT}`);
  });
}

startServer();
