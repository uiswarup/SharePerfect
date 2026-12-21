import {
  Bell,
  Bookmark,
  Briefcase,
  Gem,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  User,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AddMyShareModal} from './components/AddMyShareModal';
import {AuthModal} from './components/AuthModal';
import {CreatePriceAlertModal} from './components/CreatePriceAlertModal';
import {FloatingDock} from './components/FloatingDock';
import {NotificationDrawer} from './components/NotificationDrawer';
import {StockSearchInput} from './components/StockSearchInput';
import {
  formatCurrency,
  requestDesktopNotificationPermission,
  sendDesktopNotification,
} from './lib/format';
import {
  loadAlertJone,
  loadDesktopNotifEnabled,
  loadNotifications,
  loadPriceAlerts,
  loadWatchlist,
  saveAlertJone,
  saveDesktopNotifEnabled,
  saveMyShares,
  saveNotifications,
  savePriceAlerts,
  saveWatchlist,
} from './lib/storage';
import {AlertJonePage} from './pages/AlertJonePage';
import {DashboardPage} from './pages/DashboardPage';
import {GoldZonePage} from './pages/GoldZonePage';
import {MySharesPage} from './pages/MySharesPage';
import {PriceAlertsPage} from './pages/PriceAlertsPage';
import {StockHistoryPage} from './pages/StockHistoryPage';
import {WatchlistPage} from './pages/WatchlistPage';
import type {
  AlertJoneItem,
  AuthUser,
  DashboardPayload,
  GoldZoneStock,
  MyShareItem,
  NavPage,
  NotificationItem,
  PriceAlertCondition,
  PriceAlertRule,
  StockAnalysis,
  UserWorkspaceData,
} from './types';

const PAGE_LABELS: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  myshares: 'My Shares',
  watchlist: 'Watchlist',
  goldzone: 'GOLDZone',
  alertjone: 'AlertJone',
  alerts: 'Price Alerts',
  history: 'Chart',
};

interface NavEntry {
  page: NavPage;
  historySymbol?: string;
}

interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'danger';
}

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [navHistory, setNavHistory] = useState<NavEntry[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [addShareOpen, setAddShareOpen] = useState(false);
  const [editingShare, setEditingShare] = useState<MyShareItem | null>(null);
  const [historySymbol, setHistorySymbol] = useState('RELIANCE.NS');
  const [alertModalStock, setAlertModalStock] = useState<{
    symbol: string;
    name: string;
    price: number;
  } | null>(null);

  // Free Auth state (Bearer token kept strictly in React memory — never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const userDataReadyRef = useRef(false);

  // Market data state
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [extraQuotes, setExtraQuotes] = useState<StockAnalysis[]>([]);
  const [loadingDash, setLoadingDash] = useState(true);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [dashError, setDashError] = useState<string | null>(null);
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [refreshIntervalSec, setRefreshIntervalSec] = useState(15);
  const [secondsToNextSync, setSecondsToNextSync] = useState(15);
  const [lastQuotesSyncAt, setLastQuotesSyncAt] = useState<string | null>(null);
  const [goldZoneStocks, setGoldZoneStocks] = useState<GoldZoneStock[]>([]);
  const [goldZoneAsOf, setGoldZoneAsOf] = useState<string | null>(null);
  const [loadingGoldZone, setLoadingGoldZone] = useState(false);
  const [goldZoneError, setGoldZoneError] = useState<string | null>(null);

  // Persistent user collections (My Shares strictly isolated per signed-in user!)
  const [watchlist, setWatchlist] = useState<string[]>(() => loadWatchlist());
  const [myShares, setMyShares] = useState<MyShareItem[]>([]);
  const [alertJone, setAlertJone] = useState<AlertJoneItem[]>(() => loadAlertJone());
  const [priceAlerts, setPriceAlerts] = useState<PriceAlertRule[]>(() =>
    loadPriceAlerts(),
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadNotifications(),
  );
  const [desktopEnabled, setDesktopEnabled] = useState<boolean>(() =>
    loadDesktopNotifEnabled(),
  );
  const [desktopPermission, setDesktopPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window === 'undefined' || !('Notification' in window)
      ? 'unsupported'
      : Notification.permission,
  );

  // Ephemeral toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const notifiedKeysRef = useRef<Set<string>>(new Set());

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'danger' = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), {id, message, tone}]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    [],
  );

  const pushNotification = useCallback(
    (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
      const full: NotificationItem = {
        ...item,
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => {
        const next = [full, ...prev].slice(0, 60);
        saveNotifications(next);
        return next;
      });
      if (desktopEnabled && desktopPermission === 'granted') {
        sendDesktopNotification(full.title, full.message);
      }
      showToast(
        `${full.title}: ${full.message}`,
        full.severity === 'critical' || full.severity === 'warning'
          ? 'danger'
          : full.severity === 'success'
            ? 'success'
            : 'info',
      );
    },
    [desktopEnabled, desktopPermission, showToast],
  );

  // Sync localStorage guest cache (NEVER persist private My Shares across logout)
  useEffect(() => saveWatchlist(watchlist), [watchlist]);
  useEffect(() => saveAlertJone(alertJone), [alertJone]);
  useEffect(() => savePriceAlerts(priceAlerts), [priceAlerts]);
  useEffect(() => saveDesktopNotifEnabled(desktopEnabled), [desktopEnabled]);

  // Fetch server auth configuration (runtime Google Web Client ID)
  useEffect(() => {
    fetch('/api/auth/config')
      .then((r) => r.json())
      .then((cfg: {googleClientId?: string | null}) => {
        setGoogleClientId(cfg.googleClientId || null);
      })
      .catch(() => {
        setGoogleClientId(null);
      });
  }, []);

  // Auto-save authenticated user's workspace back to server (debounced)
  useEffect(() => {
    if (!authToken || !authUser || !userDataReadyRef.current) return;
    const payload: UserWorkspaceData = {
      myShares,
      watchlist,
      alertJone,
      priceAlerts,
    };
    const timer = window.setTimeout(() => {
      fetch('/api/user/data', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      }).catch(() => {
        // Ignore transient sync error
      });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [authToken, authUser, myShares, watchlist, alertJone, priceAlerts]);

  // Combined quotes dictionary
  const allQuotes = useMemo(() => {
    const map = new Map<string, StockAnalysis>();
    for (const s of dashboard?.stocks ?? []) map.set(s.symbol, s);
    for (const s of extraQuotes) map.set(s.symbol, s);
    return Array.from(map.values());
  }, [dashboard, extraQuotes]);

  const fetchDashboard = useCallback(async (force = false) => {
    setLoadingDash(true);
    setDashError(null);
    try {
      const res = await fetch(`/api/dashboard${force ? '?refresh=1' : ''}`);
      const json = (await res.json()) as DashboardPayload & {error?: string};
      if (!res.ok) throw new Error(json.error || 'Unable to load market data');
      setDashboard(json);
    } catch (err) {
      setDashError(err instanceof Error ? err.message : 'Market feed unavailable');
    } finally {
      setLoadingDash(false);
    }
  }, []);

  const fetchCustomQuotes = useCallback(async (symbols: string[], live = true) => {
    const unique = Array.from(new Set(symbols));
    if (unique.length === 0) {
      setExtraQuotes([]);
      return;
    }
    setLoadingQuotes(true);
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({symbols: unique, live}),
      });
      const json = (await res.json()) as {stocks?: StockAnalysis[]; asOf?: string};
      if (res.ok && json.stocks) {
        setExtraQuotes(json.stocks);
        setLastQuotesSyncAt(json.asOf || new Date().toISOString());
      }
    } catch {
      // Ignore transient refresh failures
    } finally {
      setLoadingQuotes(false);
    }
  }, []);

  const fetchGoldZone = useCallback(async (force = false) => {
    setLoadingGoldZone(true);
    setGoldZoneError(null);
    try {
      const res = await fetch(`/api/goldzone${force ? '?refresh=1' : ''}`);
      const json = (await res.json()) as {
        stocks?: GoldZoneStock[];
        asOf?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || 'Unable to load GOLDZone stocks');
      setGoldZoneStocks(json.stocks ?? []);
      setGoldZoneAsOf(json.asOf ?? new Date().toISOString());
    } catch (err) {
      setGoldZoneError(err instanceof Error ? err.message : 'GOLDZone feed unavailable');
    } finally {
      setLoadingGoldZone(false);
    }
  }, []);

  // Initial load + 60s background refresh
  useEffect(() => {
    fetchDashboard(false);
    fetchGoldZone(false);
    const interval = window.setInterval(() => {
      fetchDashboard(false);
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [fetchDashboard, fetchGoldZone]);

  // Derive AlertJone strictly from Watchlist shares (merging optional buyPrice / dropThreshold rules)
  const alertJoneWatchlistItems = useMemo<AlertJoneItem[]>(() => {
    const ruleMap = new Map(alertJone.map((a) => [a.symbol, a]));
    return watchlist.map((symbol) => {
      const saved = ruleMap.get(symbol);
      const quote = allQuotes.find((q) => q.symbol === symbol);
      return {
        symbol,
        name: quote?.name || saved?.name || symbol,
        addedAt: saved?.addedAt || new Date().toISOString(),
        buyPrice: saved?.buyPrice ?? 0,
        dropThresholdPct: saved?.dropThresholdPct ?? 5,
        notes: saved?.notes,
      };
    });
  }, [watchlist, alertJone, allQuotes]);

  // Fetch quotes for user's Watchlist + My Shares + Price Alerts symbols
  const userTrackedSymbolsKey = useMemo(() => {
    const set = new Set<string>([
      ...watchlist,
      ...myShares.map((m) => m.symbol),
      ...priceAlerts.map((p) => p.symbol),
    ]);
    return Array.from(set).sort().join(',');
  }, [watchlist, myShares, priceAlerts]);

  useEffect(() => {
    if (!userTrackedSymbolsKey) return;
    const symbols = userTrackedSymbolsKey.split(',');
    fetchCustomQuotes(symbols, true);
    setSecondsToNextSync(refreshIntervalSec);
  }, [userTrackedSymbolsKey, refreshIntervalSec, fetchCustomQuotes]);

  // Live auto-refresh timer with visible countdown
  useEffect(() => {
    if (!liveEnabled || !userTrackedSymbolsKey) return;
    const symbols = userTrackedSymbolsKey.split(',');
    const timer = window.setInterval(() => {
      setSecondsToNextSync((prev) => {
        if (prev <= 1) {
          fetchCustomQuotes(symbols, true);
          return refreshIntervalSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [liveEnabled, refreshIntervalSec, userTrackedSymbolsKey, fetchCustomQuotes]);

  // Alert evaluation engine (AlertJone 5%+ drop + high risk red alerts + Price Alerts)
  const evaluateAlerts = useCallback(
    (quotes: StockAnalysis[], forceNotify = false) => {
      if (quotes.length === 0) return;
      const quoteMap = new Map(quotes.map((q) => [q.symbol, q]));

      // 1. AlertJone 5%+ drop & high risk check (strictly Watchlist shares)
      for (const item of alertJoneWatchlistItems) {
        const stock = quoteMap.get(item.symbol);
        if (!stock) continue;
        const threshold = item.dropThresholdPct || 5;
        const dropVsBuyPct =
          item.buyPrice > 0
            ? ((stock.currentPrice - item.buyPrice) / item.buyPrice) * 100
            : null;
        const worstDrop = Math.min(
          dropVsBuyPct ?? 0,
          stock.dropFrom5DHighPct,
          stock.dayChangePct,
        );
        const breached = worstDrop <= -threshold;
        const highRisk =
          stock.downsideRisk.level === 'High' ||
          (breached && stock.downsideRisk.score >= 45);

        const key = `aj:${item.symbol}:${highRisk ? 'high' : breached ? 'drop' : 'ok'}`;
        if ((breached || highRisk) && (forceNotify || !notifiedKeysRef.current.has(key))) {
          notifiedKeysRef.current.add(key);
          pushNotification({
            title: highRisk
              ? `HIGH ALERT · ${stock.displaySymbol}`
              : `AlertJone Drop · ${stock.displaySymbol}`,
            message: highRisk
              ? `Down ${Math.abs(worstDrop).toFixed(2)}% & risk of further fall (${stock.downsideRisk.signals[0] || 'bearish pressure'}). Price ${formatCurrency(stock.currentPrice, stock.currency)}.`
              : `Dropped ${Math.abs(worstDrop).toFixed(2)}% (limit ${threshold}%). Current price ${formatCurrency(stock.currentPrice, stock.currency)}.`,
            symbol: stock.symbol,
            severity: highRisk ? 'critical' : 'warning',
            source: 'alertjone',
          });
        }
      }

      // 2. Price Alert rules check
      let anyRuleUpdated = false;
      const nextRules = priceAlerts.map((rule) => {
        if (!rule.active) return rule;
        const stock = quoteMap.get(rule.symbol);
        if (!stock) return rule;

        let triggered = false;
        let msg = '';
        if (rule.condition === 'above' && stock.currentPrice >= rule.targetValue) {
          triggered = true;
          msg = `Crossed above ${formatCurrency(rule.targetValue, stock.currency)} (now ${formatCurrency(stock.currentPrice, stock.currency)}).`;
        } else if (rule.condition === 'below' && stock.currentPrice <= rule.targetValue) {
          triggered = true;
          msg = `Fell below ${formatCurrency(rule.targetValue, stock.currency)} (now ${formatCurrency(stock.currentPrice, stock.currency)}).`;
        } else if (rule.condition === 'drop_pct') {
          const refPrice = rule.referencePrice || stock.high5D;
          const dropPct =
            refPrice > 0 ? ((stock.currentPrice - refPrice) / refPrice) * 100 : 0;
          if (dropPct <= -rule.targetValue) {
            triggered = true;
            msg = `Dropped ${Math.abs(dropPct).toFixed(2)}% (target ${rule.targetValue}%). Now ${formatCurrency(stock.currentPrice, stock.currency)}.`;
          }
        }

        const key = `pa:${rule.id}`;
        if (triggered && (forceNotify || !rule.lastTriggeredAt) && (forceNotify || !notifiedKeysRef.current.has(key))) {
          notifiedKeysRef.current.add(key);
          anyRuleUpdated = true;
          pushNotification({
            title: `Price Alert Hit · ${stock.displaySymbol}`,
            message: msg,
            symbol: stock.symbol,
            severity: rule.condition === 'above' ? 'success' : 'warning',
            source: 'price_alert',
          });
          return {...rule, lastTriggeredAt: new Date().toISOString()};
        }
        return rule;
      });

      if (anyRuleUpdated) {
        setPriceAlerts(nextRules);
      }
    },
    [alertJoneWatchlistItems, priceAlerts, pushNotification],
  );

  useEffect(() => {
    if (allQuotes.length > 0) {
      evaluateAlerts(allQuotes, false);
    }
  }, [allQuotes, evaluateAlerts]);

  // Derived counters for sidebar & KPIs (strictly Watchlist shares)
  const alertJoneRedCount = useMemo(() => {
    return alertJoneWatchlistItems.filter((item) => {
      const stock = allQuotes.find((q) => q.symbol === item.symbol);
      if (!stock) return false;
      const dropVsBuyPct =
        item.buyPrice > 0
          ? ((stock.currentPrice - item.buyPrice) / item.buyPrice) * 100
          : null;
      const worstDrop = Math.min(
        dropVsBuyPct ?? 0,
        stock.dropFrom5DHighPct,
        stock.dayChangePct,
      );
      const breached = worstDrop <= -(item.dropThresholdPct || 5);
      return (
        stock.downsideRisk.level === 'High' ||
        (breached && stock.downsideRisk.score >= 45)
      );
    }).length;
  }, [alertJoneWatchlistItems, allQuotes]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const activePriceAlertsCount = useMemo(
    () => priceAlerts.filter((p) => p.active).length,
    [priceAlerts],
  );

  // Handlers
  const handleAddWatchlist = (symbol: string, name?: string) => {
    if (watchlist.includes(symbol)) {
      showToast(`${symbol.replace(/\.(NS|BO)$/i, '')} is already in Watchlist.`);
      return;
    }
    setWatchlist((prev) => [symbol, ...prev]);
    showToast(`${(name || symbol).slice(0, 26)} added to Watchlist.`, 'success');
  };

  const handleToggleWatchlist = (symbol: string, name?: string) => {
    if (watchlist.includes(symbol)) {
      setWatchlist((prev) => prev.filter((s) => s !== symbol));
      showToast(`${symbol.replace(/\.(NS|BO)$/i, '')} removed from Watchlist.`);
    } else {
      handleAddWatchlist(symbol, name);
    }
  };

  const handleAddToAlertJone = (input: {
    symbol: string;
    name: string;
    buyPrice?: number;
    price?: number;
    dropThresholdPct?: number;
  }) => {
    const alreadyInWatchlist = watchlist.includes(input.symbol);
    if (!alreadyInWatchlist) {
      setWatchlist((prev) => [input.symbol, ...prev]);
    }
    setAlertJone((prev) => {
      const exists = prev.some((a) => a.symbol === input.symbol);
      if (exists) return prev;
      return [
        {
          symbol: input.symbol,
          name: input.name,
          addedAt: new Date().toISOString(),
          buyPrice: input.buyPrice ?? input.price ?? 0,
          dropThresholdPct: input.dropThresholdPct ?? 5,
        },
        ...prev,
      ];
    });
    if (alreadyInWatchlist) {
      showToast(`${input.symbol.replace(/\.(NS|BO)$/i, '')} opened in AlertJone.`);
    } else {
      showToast(
        `${input.symbol.replace(/\.(NS|BO)$/i, '')} added to Watchlist & AlertJone.`,
        'success',
      );
    }
    setActivePage('alertjone');
  };

  const handleCreatePriceAlert = (rule: {
    symbol: string;
    name: string;
    condition: PriceAlertCondition;
    targetValue: number;
    referencePrice?: number;
  }) => {
    const newRule: PriceAlertRule = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ...rule,
      active: true,
      createdAt: new Date().toISOString(),
    };
    setPriceAlerts((prev) => [newRule, ...prev]);
    showToast(
      `Price alert saved for ${rule.symbol.replace(/\.(NS|BO)$/i, '')}.`,
      'success',
    );
  };

  const handleToggleDesktopNotif = async () => {
    if (desktopEnabled && desktopPermission === 'granted') {
      setDesktopEnabled(false);
      showToast('Desktop notifications paused.');
      return;
    }
    const perm = await requestDesktopNotificationPermission();
    setDesktopPermission(perm);
    if (perm === 'granted') {
      setDesktopEnabled(true);
      sendDesktopNotification(
        'SharePerfect Alerts Active',
        'You will be notified on price targets and AlertJone 5%+ drops.',
      );
      showToast('Desktop notifications enabled.', 'success');
    } else if (perm === 'denied') {
      showToast('Notifications blocked in browser settings.', 'danger');
    }
  };

  const handleSendTestAlert = () => {
    pushNotification({
      title: 'SharePerfect Test Alert',
      message: 'Price & AlertJone notification delivery is working properly.',
      symbol: 'SYSTEM',
      severity: 'info',
      source: 'system',
    });
  };

  const openHistory = (symbol: string) => {
    setNavHistory((prev) => [...prev.slice(-24), {page: activePage, historySymbol}]);
    setHistorySymbol(symbol);
    setActivePage('history');
    setMobileMenuOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const navigateTo = (page: NavPage) => {
    if (page !== activePage) {
      setNavHistory((prev) => [...prev.slice(-24), {page: activePage, historySymbol}]);
    }
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleGoBack = () => {
    setNavHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setActivePage(last.page);
      if (last.historySymbol) setHistorySymbol(last.historySymbol);
      setMobileMenuOpen(false);
      window.scrollTo({top: 0, behavior: 'smooth'});
      return prev.slice(0, -1);
    });
  };

  const handleSaveMyShare = (input: {
    id?: string;
    symbol: string;
    name: string;
    buyPrice: number;
    quantity: number;
    buyDate?: string;
    notes?: string;
  }) => {
    if (!authUser || !authToken) {
      showToast('Pehle Login karein, phir My Shares save kar sakte hain.', 'danger');
      navigateTo('myshares');
      return;
    }
    if (input.id) {
      setMyShares((prev) =>
        prev.map((m) => (m.id === input.id ? {...m, ...input} : m)),
      );
      showToast(`${input.symbol.replace(/\.(NS|BO)$/i, '')} holding updated.`, 'success');
    } else {
      const next: MyShareItem = {
        id: `ms_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        symbol: input.symbol,
        name: input.name,
        buyPrice: input.buyPrice,
        quantity: input.quantity,
        buyDate: input.buyDate,
        notes: input.notes,
        addedAt: new Date().toISOString(),
      };
      setMyShares((prev) => [next, ...prev]);
      showToast(`${input.symbol.replace(/\.(NS|BO)$/i, '')} added to My Shares.`, 'success');
      if (activePage !== 'myshares') {
        navigateTo('myshares');
      }
    }
  };

  const handleAuthenticated = async (
    token: string,
    user: AuthUser,
    isNewSignup: boolean,
  ) => {
    userDataReadyRef.current = false;
    setAuthToken(token);
    setAuthUser(user);
    setMyShares([]);
    if (isNewSignup) {
      userDataReadyRef.current = true;
      showToast(`Welcome ${user.name}! Ab apne My Shares add karein.`, 'success');
      return;
    }
    try {
      const res = await fetch('/api/user/data', {
        headers: {Authorization: `Bearer ${token}`},
      });
      const json = (await res.json()) as {data?: UserWorkspaceData};
      if (res.ok && json.data) {
        setMyShares(json.data.myShares ?? []);
        if (json.data.watchlist?.length) setWatchlist(json.data.watchlist);
        setAlertJone(json.data.alertJone ?? []);
        setPriceAlerts(json.data.priceAlerts ?? []);
      }
    } catch {
      // Keep blank My Shares if fetch transiently fails
    }
    userDataReadyRef.current = true;
    showToast(`Welcome ${user.name}! Account synced.`, 'success');
  };

  const handleLogout = async () => {
    if (authToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: {Authorization: `Bearer ${authToken}`},
      }).catch(() => {});
    }
    userDataReadyRef.current = false;
    setAuthToken(null);
    setAuthUser(null);
    setMyShares([]);
    saveMyShares([]);
    setAddShareOpen(false);
    setEditingShare(null);
    showToast('Logout ho gaya — My Shares blank ho gaya hai.');
  };

  const handleGlobalRefresh = async () => {
    await Promise.all([
      fetchDashboard(true),
      fetchCustomQuotes(userTrackedSymbolsKey ? userTrackedSymbolsKey.split(',') : []),
      fetchGoldZone(true),
    ]);
    showToast('Live market data refreshed.', 'success');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] grid grid-cols-1 lg:grid-cols-[264px_1fr]">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* SIDEBAR matching attached template aesthetic */}
      <aside
        className={`sidebar-surface fixed lg:sticky top-0 left-0 h-screen w-[264px] z-40 flex flex-col px-4 py-6 overflow-y-auto transition-transform duration-250 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 px-2 pb-6">
          <div className="w-[38px] h-[38px] rounded-[12px] bg-gradient-to-br from-[#2563EB] to-[#4C8DFF] text-white flex items-center justify-center shadow-lg shadow-blue-600/30 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[15.5px] font-extrabold tracking-tight text-slate-900 leading-tight truncate">
              SharePerfect
            </div>
            <div className="text-[10px] font-bold tracking-[1.4px] uppercase text-slate-400 mt-0.5">
              Market Tracker
            </div>
          </div>
        </div>

        <div className="text-[10px] font-bold tracking-[1.2px] uppercase text-slate-400 px-3 pt-2 pb-2">
          Overview
        </div>
        <nav className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-all cursor-pointer ${
              activePage === 'dashboard'
                ? 'bg-gradient-to-r from-[#2563EB] to-[#3B7BFF] text-white shadow-lg shadow-blue-600/30'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('myshares')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-all cursor-pointer ${
              activePage === 'myshares'
                ? 'bg-gradient-to-r from-[#0F172A] to-[#334155] text-white shadow-lg shadow-slate-900/25'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">My Shares</span>
            <span
              className={`ml-auto text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                activePage === 'myshares'
                  ? 'bg-white/25 text-white'
                  : authUser
                    ? 'bg-slate-100 text-slate-600'
                    : 'bg-amber-100 text-amber-800'
              }`}
            >
              {authUser ? myShares.length : 'Login'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('goldzone')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-all cursor-pointer ${
              activePage === 'goldzone'
                ? 'bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white shadow-lg shadow-amber-500/30'
                : 'text-slate-600 hover:bg-amber-50 hover:text-amber-800'
            }`}
          >
            <Gem className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">GOLDZone</span>
            <span
              className={`ml-auto text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                activePage === 'goldzone'
                  ? 'bg-white/25 text-white'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {goldZoneStocks.length > 0 ? `${goldZoneStocks.length}` : '<₹200'}
            </span>
          </button>
        </nav>

        <div className="text-[10px] font-bold tracking-[1.2px] uppercase text-slate-400 px-3 pt-5 pb-2">
          Tracking &amp; History
        </div>
        <nav className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => navigateTo('watchlist')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-all cursor-pointer ${
              activePage === 'watchlist'
                ? 'bg-gradient-to-r from-[#2563EB] to-[#3B7BFF] text-white shadow-lg shadow-blue-600/30'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Bookmark className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">Watchlist</span>
            <span
              className={`ml-auto text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                activePage === 'watchlist'
                  ? 'bg-white/25 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {watchlist.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('history')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-all cursor-pointer ${
              activePage === 'history'
                ? 'bg-gradient-to-r from-[#2563EB] to-[#3B7BFF] text-white shadow-lg shadow-blue-600/30'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <History className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">Stock History</span>
          </button>
        </nav>

        <div className="text-[10px] font-bold tracking-[1.2px] uppercase text-slate-400 px-3 pt-5 pb-2">
          Risk &amp; Alerts
        </div>
        <nav className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => navigateTo('alertjone')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-all cursor-pointer ${
              activePage === 'alertjone'
                ? 'bg-gradient-to-r from-[#DC2626] to-[#EF4444] text-white shadow-lg shadow-red-600/30'
                : 'text-slate-600 hover:bg-red-50 hover:text-red-700'
            }`}
          >
            <ShieldAlert className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">AlertJone</span>
            <span
              className={`ml-auto text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                activePage === 'alertjone'
                  ? 'bg-white/25 text-white'
                  : alertJoneRedCount > 0
                    ? 'bg-red-600 text-white'
                    : 'bg-orange-500 text-white'
              }`}
            >
              {alertJoneRedCount > 0 ? `${alertJoneRedCount} Red` : watchlist.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('alerts')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[12px] text-[13px] font-semibold transition-all cursor-pointer ${
              activePage === 'alerts'
                ? 'bg-gradient-to-r from-[#2563EB] to-[#3B7BFF] text-white shadow-lg shadow-blue-600/30'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Bell className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">Price Alerts</span>
            <span
              className={`ml-auto text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                activePage === 'alerts'
                  ? 'bg-white/25 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {activePriceAlertsCount}
            </span>
          </button>
        </nav>

        {/* Bottom Summary Card matching reference sb-upgrade */}
        <div className="mt-auto pt-6">
          <div className="rounded-[14px] p-4 text-white bg-gradient-to-br from-[#0F172A] to-[#1E293B]">
            <div className="text-[12.5px] font-bold mb-1">
              {alertJoneRedCount > 0
                ? `${alertJoneRedCount} High Alert${alertJoneRedCount > 1 ? 's' : ''} Active`
                : 'AlertJone Protection'}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
              {alertJoneRedCount > 0
                ? 'Marked red due to elevated risk of further decline.'
                : `Monitoring ${watchlist.length} Watchlist shares for 5%+ drops and rising trends.`}
            </p>
            <button
              type="button"
              onClick={() => navigateTo('alertjone')}
              className={`w-full py-2 rounded-[9px] text-[11.5px] font-bold text-white cursor-pointer transition-colors ${
                alertJoneRedCount > 0
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-[#F97316] hover:bg-[#EA580C]'
              }`}
            >
              Open AlertJone
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="min-w-0 flex flex-col">
        {/* Frosted Topbar matching reference template */}
        <header className="topbar-glow sticky top-0 z-20 px-4 sm:px-8 py-3.5 flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation"
            className="lg:hidden relative z-10 w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0 cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="relative z-10 flex-1 max-w-md">
            <StockSearchInput
              placeholder="Search any NSE/BSE share (History or + Watch)…"
              shortcutHint="⌘K"
              compact
              allowDirectAdd
              actionLabel="History"
              secondaryLabel="Watch"
              onSecondaryAction={(item) => handleAddWatchlist(item.symbol, item.name)}
              onSelect={(item) => openHistory(item.symbol)}
            />
          </div>

          <div className="relative z-10 ml-auto flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleGlobalRefresh}
              title="Refresh live market data"
              className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingDash || loadingQuotes ? 'animate-spin text-blue-600' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                setNotifOpen(true);
              }}
              title="Open Notifications"
              className="relative w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#F97316] text-white text-[9.5px] font-extrabold flex items-center justify-center border-2 border-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {authUser ? (
              <div className="flex items-center gap-1.5 pl-1.5 pr-1 py-1 rounded-xl bg-white border border-slate-200">
                {authUser.picture ? (
                  <img
                    src={authUser.picture}
                    alt={authUser.name}
                    className="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#0F172A] to-[#334155] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                    {authUser.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden sm:inline text-[12px] font-bold text-slate-800 max-w-[120px] truncate px-0.5">
                  {authUser.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold border border-red-200/80 transition cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Logout</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-[12px] font-bold transition cursor-pointer whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-8 sm:pr-20 py-6 sm:py-7 pb-24 sm:pb-7 max-w-[1520px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              stocks={dashboard?.stocks ?? []}
              threeDayWinners={dashboard?.threeDayWinners ?? []}
              recentListings={dashboard?.recentListings ?? []}
              loading={loadingDash}
              error={dashError}
              asOf={dashboard?.asOf ?? null}
              watchlist={watchlist}
              alertJoneSymbols={watchlist}
              alertJoneRedCount={alertJoneRedCount}
              activePriceAlertsCount={activePriceAlertsCount}
              onRefresh={handleGlobalRefresh}
              onToggleWatchlist={handleToggleWatchlist}
              onAddToAlertJone={handleAddToAlertJone}
              onOpenPriceAlertModal={(symbol, name, price) =>
                setAlertModalStock({symbol, name, price})
              }
              onOpenHistory={openHistory}
              onNavigateAlertJone={() => navigateTo('alertjone')}
            />
          )}

          {activePage === 'myshares' && (
            <MySharesPage
              shares={authUser ? myShares : []}
              quotes={allQuotes}
              loading={loadingQuotes || loadingDash}
              user={authUser}
              googleClientId={googleClientId}
              onRefresh={() => {
                fetchCustomQuotes(userTrackedSymbolsKey ? userTrackedSymbolsKey.split(',') : [], true);
              }}
              onOpenAddModal={() => {
                if (!authUser) {
                  setAuthModalOpen(true);
                  return;
                }
                setEditingShare(null);
                setAddShareOpen(true);
              }}
              onEditShare={(item) => {
                setEditingShare(item);
                setAddShareOpen(true);
              }}
              onDeleteShare={(id) => {
                setMyShares((prev) => prev.filter((m) => m.id !== id));
                showToast('Share removed from My Shares.');
              }}
              onOpenHistory={openHistory}
              onOpenLogin={() => setAuthModalOpen(true)}
              onAuthenticated={handleAuthenticated}
              onLogout={handleLogout}
            />
          )}

          {activePage === 'watchlist' && (
            <WatchlistPage
              watchlist={watchlist}
              quotes={allQuotes}
              loading={loadingQuotes || loadingDash}
              liveEnabled={liveEnabled}
              refreshIntervalSec={refreshIntervalSec}
              secondsToNextSync={secondsToNextSync}
              lastSyncedAt={lastQuotesSyncAt}
              onToggleLive={() => setLiveEnabled((prev) => !prev)}
              onChangeInterval={(sec) => {
                setRefreshIntervalSec(sec);
                setSecondsToNextSync(sec);
              }}
              onAddSymbol={handleAddWatchlist}
              onRemoveSymbol={(sym) => handleToggleWatchlist(sym)}
              onRefresh={() => {
                fetchCustomQuotes(watchlist, true);
                setSecondsToNextSync(refreshIntervalSec);
              }}
              onAddToAlertJone={handleAddToAlertJone}
              onOpenPriceAlertModal={(symbol, name, price) =>
                setAlertModalStock({symbol, name, price})
              }
              onOpenHistory={openHistory}
            />
          )}

          {activePage === 'goldzone' && (
            <GoldZonePage
              stocks={goldZoneStocks}
              loading={loadingGoldZone}
              error={goldZoneError}
              asOf={goldZoneAsOf}
              watchlist={watchlist}
              onRefresh={() => fetchGoldZone(true)}
              onToggleWatchlist={handleToggleWatchlist}
              onOpenPriceAlertModal={(symbol, name, price) =>
                setAlertModalStock({symbol, name, price})
              }
              onOpenHistory={openHistory}
            />
          )}

          {activePage === 'alertjone' && (
            <AlertJonePage
              items={alertJoneWatchlistItems}
              quotes={allQuotes}
              loading={loadingQuotes || loadingDash}
              onUpdateRule={(symbol, name, patch) => {
                setAlertJone((prev) => {
                  const exists = prev.some((a) => a.symbol === symbol);
                  if (exists) {
                    return prev.map((a) => (a.symbol === symbol ? {...a, ...patch} : a));
                  }
                  return [
                    ...prev,
                    {
                      symbol,
                      name,
                      addedAt: new Date().toISOString(),
                      buyPrice: patch.buyPrice ?? 0,
                      dropThresholdPct: patch.dropThresholdPct ?? 5,
                    },
                  ];
                });
                showToast('AlertJone rule updated.', 'success');
              }}
              onRemoveFromWatchlist={(symbol) => {
                setWatchlist((prev) => prev.filter((s) => s !== symbol));
                setAlertJone((prev) => prev.filter((a) => a.symbol !== symbol));
                showToast(`${symbol.replace(/\.(NS|BO)$/i, '')} removed from Watchlist & AlertJone.`);
              }}
              onOpenWatchlist={() => navigateTo('watchlist')}
              onCheckNow={async () => {
                await fetchCustomQuotes(watchlist, true);
                evaluateAlerts(allQuotes, true);
                showToast('Watchlist AlertJone thresholds checked.');
              }}
              onOpenHistory={openHistory}
            />
          )}

          {activePage === 'alerts' && (
            <PriceAlertsPage
              alerts={priceAlerts}
              quotes={allQuotes}
              desktopEnabled={desktopEnabled}
              desktopPermission={desktopPermission}
              onToggleDesktop={handleToggleDesktopNotif}
              onCreateAlert={handleCreatePriceAlert}
              onToggleAlert={(id) =>
                setPriceAlerts((prev) =>
                  prev.map((p) => (p.id === id ? {...p, active: !p.active} : p)),
                )
              }
              onDeleteAlert={(id) => {
                setPriceAlerts((prev) => prev.filter((p) => p.id !== id));
                showToast('Price alert deleted.');
              }}
              onCheckNow={() => {
                evaluateAlerts(allQuotes, true);
                showToast('Price alerts checked.');
              }}
              onSendTestNotification={handleSendTestAlert}
              onOpenHistory={openHistory}
            />
          )}

          {activePage === 'history' && (
            <StockHistoryPage
              selectedSymbol={historySymbol}
              onSelectSymbol={setHistorySymbol}
              watchlist={watchlist}
              onToggleWatchlist={handleToggleWatchlist}
              onAddToAlertJone={handleAddToAlertJone}
            />
          )}
        </main>
      </div>

      {/* Notification Slide-Over Drawer */}
      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        desktopEnabled={desktopEnabled}
        desktopPermission={desktopPermission}
        onToggleDesktop={handleToggleDesktopNotif}
        onMarkAllRead={() => {
          setNotifications((prev) => {
            const next = prev.map((n) => ({...n, read: true}));
            saveNotifications(next);
            return next;
          });
        }}
        onClearAll={() => {
          setNotifications([]);
          saveNotifications([]);
        }}
        onSendTest={handleSendTestAlert}
        onOpenStock={openHistory}
      />

      {/* Quick Create Price Alert Modal */}
      <CreatePriceAlertModal
        stock={alertModalStock}
        onClose={() => setAlertModalStock(null)}
        onSave={handleCreatePriceAlert}
      />

      {/* Add / Edit My Share Modal */}
      <AddMyShareModal
        open={addShareOpen}
        editing={editingShare}
        onClose={() => {
          setAddShareOpen(false);
          setEditingShare(null);
        }}
        onSave={handleSaveMyShare}
      />

      {/* Free Login / Google Sign-In Modal */}
      <AuthModal
        open={authModalOpen}
        user={authUser}
        googleClientId={googleClientId}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        onLogout={handleLogout}
      />

      {/* Glossy Black Floating Right-Side Dock */}
      <FloatingDock
        canGoBack={navHistory.length > 0}
        backLabel={
          navHistory.length > 0
            ? PAGE_LABELS[navHistory[navHistory.length - 1].page]
            : undefined
        }
        unreadCount={unreadCount}
        user={authUser}
        onBack={handleGoBack}
        onOpenNotifications={() => setNotifOpen(true)}
        onCreateMyShare={() => {
          if (!authUser) {
            showToast('My Shares add karne ke liye pehle Login karein.', 'info');
            navigateTo('myshares');
            return;
          }
          setEditingShare(null);
          setAddShareOpen(true);
        }}
        onCreateWatchlist={() => navigateTo('watchlist')}
        onCreatePriceAlert={() => {
          const fallbackQuote =
            allQuotes.find((q) => q.symbol === historySymbol) || allQuotes[0];
          if (fallbackQuote) {
            setAlertModalStock({
              symbol: fallbackQuote.symbol,
              name: fallbackQuote.name,
              price: fallbackQuote.currentPrice,
            });
          } else {
            navigateTo('alerts');
          }
        }}
        onOpenAccount={() => setAuthModalOpen(true)}
      />

      {/* Toast Stack */}
      <div className="fixed bottom-20 sm:bottom-5 left-5 sm:left-auto sm:right-20 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-xl text-[12.5px] font-semibold text-white fade-in ${
              t.tone === 'danger'
                ? 'bg-red-600'
                : t.tone === 'success'
                  ? 'bg-emerald-700'
                  : 'bg-[#0F172A]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
