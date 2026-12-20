export type NavPage =
  | 'dashboard'
  | 'myshares'
  | 'watchlist'
  | 'goldzone'
  | 'alertjone'
  | 'alerts'
  | 'history';

export type ExchangeCode = 'NSE' | 'BSE' | 'OTHER';

export interface CandlePoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  changePct: number;
}

export interface ContinuationOutlook {
  level: 'Strong' | 'Moderate' | 'Caution';
  score: number;
  summary: string;
  signals: string[];
}

export interface DownsideRisk {
  level: 'High' | 'Medium' | 'Low';
  score: number;
  summary: string;
  signals: string[];
}

export interface StockAnalysis {
  symbol: string;
  displaySymbol: string;
  name: string;
  exchange: ExchangeCode;
  currency: string;
  currentPrice: number;
  prevClose: number;
  dayChange: number;
  dayChangePct: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  avgVolume10D: number;
  volumeRatio: number;
  high5D: number;
  low10D: number;
  dropFrom5DHighPct: number;
  week52High: number;
  week52Low: number;
  listingDate: string | null;
  profitStreak: number;
  lossStreak: number;
  streakReturnPct: number;
  rsi14: number | null;
  sma5: number | null;
  sma20: number | null;
  sma50: number | null;
  continuation: ContinuationOutlook;
  downsideRisk: DownsideRisk;
  last7Days: CandlePoint[];
  updatedAt: string;
}

export interface RecentListing {
  symbol: string;
  displaySymbol: string;
  name: string;
  exchange: ExchangeCode;
  sector: string;
  board: 'Mainboard' | 'SME';
  listingDate: string;
  daysSinceListing: number;
  listingPrice: number;
  currentPrice: number;
  profitAmount: number;
  profitPct: number;
  dayChangePct: number;
  volume: number;
  highSinceListing: number;
  lowSinceListing: number;
  currency: string;
  isProfitable: boolean;
}

export interface StockHistoryResponse {
  symbol: string;
  displaySymbol: string;
  name: string;
  exchange: ExchangeCode;
  currency: string;
  range: HistoryRange;
  listingDate: string | null;
  currentPrice: number;
  periodOpen: number;
  periodHigh: number;
  periodLow: number;
  periodReturnPct: number;
  week52High: number;
  week52Low: number;
  sma20: number | null;
  sma50: number | null;
  rsi14: number | null;
  profitStreak: number;
  lossStreak: number;
  continuation: ContinuationOutlook;
  downsideRisk: DownsideRisk;
  candles: CandlePoint[];
  updatedAt: string;
}

export type HistoryRange = '1mo' | '3mo' | '6mo' | '1y' | '3y' | '5y' | 'max';

export interface SearchResultItem {
  symbol: string;
  displaySymbol: string;
  name: string;
  exchange: string;
  type: string;
}

export interface AlertJoneItem {
  symbol: string;
  name: string;
  addedAt: string;
  buyPrice: number;
  dropThresholdPct: number;
  notes?: string;
}

export type PriceAlertCondition = 'above' | 'below' | 'drop_pct';

export interface PriceAlertRule {
  id: string;
  symbol: string;
  name: string;
  condition: PriceAlertCondition;
  targetValue: number;
  referencePrice?: number;
  active: boolean;
  createdAt: string;
  lastTriggeredAt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  symbol: string;
  severity: 'info' | 'success' | 'warning' | 'critical';
  timestamp: string;
  read: boolean;
  source: 'price_alert' | 'alertjone' | 'system';
}

export interface GoldZoneStock extends StockAnalysis {
  sector: string;
  companyStrength: string;
  discountFrom52WHighPct: number;
  upsideTo52WHighPct: number;
  positionIn52WRangePct: number;
  goldScore: number;
  tier: 'Prime Pick' | 'Value Buy' | 'Accumulate';
  valueSummary: string;
  upsideReasons: string[];
}

export interface MyShareItem {
  id: string;
  symbol: string;
  name: string;
  buyPrice: number;
  quantity: number;
  buyDate?: string;
  notes?: string;
  addedAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  provider: 'local' | 'google';
  picture?: string;
  createdAt: string;
}

export interface UserWorkspaceData {
  myShares: MyShareItem[];
  watchlist: string[];
  alertJone: AlertJoneItem[];
  priceAlerts: PriceAlertRule[];
}

export interface DashboardPayload {
  asOf: string;
  trackedCount: number;
  stocks: StockAnalysis[];
  threeDayWinners: StockAnalysis[];
  recentListings: RecentListing[];
}
