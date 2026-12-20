import type {AlertJoneItem, MyShareItem, NotificationItem, PriceAlertRule} from '../types';

const KEYS = {
  watchlist: 'shareperfact_watchlist_v1',
  myShares: 'shareperfact_my_shares_v1',
  alertJone: 'shareperfact_alertjone_v1',
  priceAlerts: 'shareperfact_price_alerts_v1',
  notifications: 'shareperfact_notifications_v1',
  desktopNotif: 'shareperfact_desktop_notif_v1',
};

const DEFAULT_WATCHLIST: string[] = [
  'RELIANCE.NS',
  'TCS.NS',
  'HDFCBANK.NS',
  'INFY.NS',
];

const DEFAULT_ALERTJONE: AlertJoneItem[] = [
  {
    symbol: 'ASIANPAINT.NS',
    name: 'Asian Paints Limited',
    addedAt: new Date().toISOString(),
    buyPrice: 0,
    dropThresholdPct: 5,
    notes: 'Auto-tracks 5% drop from 5D high or buy price',
  },
  {
    symbol: 'TATASTEEL.NS',
    name: 'Tata Steel Limited',
    addedAt: new Date().toISOString(),
    buyPrice: 0,
    dropThresholdPct: 5,
    notes: 'Metal cycle downside watch',
  },
];

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadWatchlist(): string[] {
  return safeRead<string[]>(KEYS.watchlist, DEFAULT_WATCHLIST);
}

export function saveWatchlist(list: string[]): void {
  safeWrite(KEYS.watchlist, list);
}

export function loadAlertJone(): AlertJoneItem[] {
  return safeRead<AlertJoneItem[]>(KEYS.alertJone, DEFAULT_ALERTJONE);
}

export function saveAlertJone(list: AlertJoneItem[]): void {
  safeWrite(KEYS.alertJone, list);
}

export function loadPriceAlerts(): PriceAlertRule[] {
  return safeRead<PriceAlertRule[]>(KEYS.priceAlerts, []);
}

export function savePriceAlerts(list: PriceAlertRule[]): void {
  safeWrite(KEYS.priceAlerts, list);
}

export function loadNotifications(): NotificationItem[] {
  return safeRead<NotificationItem[]>(KEYS.notifications, []);
}

export function saveNotifications(list: NotificationItem[]): void {
  safeWrite(KEYS.notifications, list.slice(0, 60));
}

export function loadDesktopNotifEnabled(): boolean {
  return safeRead<boolean>(KEYS.desktopNotif, false);
}

export function saveDesktopNotifEnabled(enabled: boolean): void {
  safeWrite(KEYS.desktopNotif, enabled);
}

export function loadMyShares(): MyShareItem[] {
  return safeRead<MyShareItem[]>(KEYS.myShares, []);
}

export function saveMyShares(list: MyShareItem[]): void {
  safeWrite(KEYS.myShares, list);
}
