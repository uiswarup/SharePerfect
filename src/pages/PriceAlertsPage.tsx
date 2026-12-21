import {
  Bell,
  BellOff,
  BellPlus,
  BellRing,
  CheckCircle2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {useState} from 'react';
import {StockSearchInput} from '../components/StockSearchInput';
import {formatCurrency, formatPct, formatTimeStamp} from '../lib/format';
import type {
  PriceAlertCondition,
  PriceAlertRule,
  StockAnalysis,
} from '../types';

interface PriceAlertsPageProps {
  alerts: PriceAlertRule[];
  quotes: StockAnalysis[];
  desktopEnabled: boolean;
  desktopPermission: NotificationPermission | 'unsupported';
  onToggleDesktop: () => void;
  onCreateAlert: (rule: {
    symbol: string;
    name: string;
    condition: PriceAlertCondition;
    targetValue: number;
    referencePrice?: number;
  }) => void;
  onToggleAlert: (id: string) => void;
  onDeleteAlert: (id: string) => void;
  onCheckNow: () => void;
  onSendTestNotification: () => void;
  onOpenHistory: (symbol: string) => void;
}

export function PriceAlertsPage({
  alerts,
  quotes,
  desktopEnabled,
  desktopPermission,
  onToggleDesktop,
  onCreateAlert,
  onToggleAlert,
  onDeleteAlert,
  onCheckNow,
  onSendTestNotification,
  onOpenHistory,
}: PriceAlertsPageProps) {
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [condition, setCondition] = useState<PriceAlertCondition>('above');
  const [targetValue, setTargetValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(targetValue);
    if (!symbol || !Number.isFinite(num) || num <= 0) return;

    const liveStock = quotes.find((q) => q.symbol === symbol);
    onCreateAlert({
      symbol,
      name: name || symbol,
      condition,
      targetValue: num,
      referencePrice: liveStock?.currentPrice,
    });
    setSymbol('');
    setName('');
    setTargetValue('');
  };

  const selectedLive = quotes.find((q) => q.symbol === symbol);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 fade-in">
        <div>
          <h1 className="text-[24px] font-extrabold tracking-tight text-slate-900">
            Price Alerts
          </h1>
          <p className="text-[13px] text-slate-500 mt-1">
            Target price ya % drop set karein — live price hit hote hi in-app aur browser notification aa jayega.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSendTestNotification}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-[12px] font-bold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            Test Notification
          </button>
          <button
            type="button"
            onClick={onCheckNow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-[12px] font-bold hover:bg-blue-700 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Check Alerts Now
          </button>
        </div>
      </div>

      {/* Desktop Permission Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-[20px] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <BellRing className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[13px] font-bold text-blue-950">
              Browser Desktop Notifications
            </div>
            <div className="text-[12px] text-blue-800/80">
              {desktopPermission === 'unsupported'
                ? 'Your browser does not support desktop alerts. In-app toasts remain active.'
                : desktopPermission === 'denied'
                  ? 'Blocked in browser settings. Enable notifications in site permissions to get OS alerts.'
                  : desktopEnabled && desktopPermission === 'granted'
                    ? 'Connected — alerts trigger instantly when thresholds are crossed.'
                    : 'Allow notifications so SharePerfect can ping you when a target price hits.'}
            </div>
          </div>
        </div>
        {desktopPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={onToggleDesktop}
            className={`px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer whitespace-nowrap ${
              desktopEnabled && desktopPermission === 'granted'
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {desktopEnabled && desktopPermission === 'granted'
              ? 'Notifications Active'
              : 'Enable Desktop Alerts'}
          </button>
        )}
      </div>

      {/* 2-Column Create Form + Rules Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-[24px] p-5 sm:p-6 shadow-xs fade-in">
          <div className="flex items-center gap-2 mb-5">
            <BellPlus className="w-4 h-4 text-blue-600" />
            <h2 className="text-[15px] font-extrabold text-slate-900">
              Create Price Alert
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Select Share *
              </label>
              <StockSearchInput
                placeholder="Search NSE/BSE share…"
                actionLabel="Pick"
                onSelect={(item) => {
                  setSymbol(item.symbol);
                  setName(item.name);
                  const live = quotes.find((q) => q.symbol === item.symbol);
                  if (live && condition !== 'drop_pct') {
                    setTargetValue(String(live.currentPrice));
                  }
                }}
              />
              {symbol && (
                <div className="mt-2 flex items-center justify-between text-[12px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                  <span className="font-bold text-slate-900 font-mono">
                    {symbol.replace(/\.(NS|BO)$/i, '')}{' '}
                    <span className="font-sans font-normal text-slate-500">
                      · {name}
                    </span>
                  </span>
                  {selectedLive && (
                    <span className="font-mono font-bold text-slate-700">
                      {formatCurrency(selectedLive.currentPrice, selectedLive.currency)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Alert Condition *
              </label>
              <select
                value={condition}
                onChange={(e) => {
                  const val = e.target.value as PriceAlertCondition;
                  setCondition(val);
                  if (val === 'drop_pct' && !targetValue) setTargetValue('5');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-medium text-slate-900 outline-none focus:border-blue-600 focus:bg-white cursor-pointer"
              >
                <option value="above">Price goes ABOVE target (₹)</option>
                <option value="below">Price goes BELOW target (₹)</option>
                <option value="drop_pct">Drops more than % from current/5D high</option>
              </select>
            </div>

            <div>
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                {condition === 'drop_pct' ? 'Drop Threshold (%)' : 'Target Price (₹)'} *
              </label>
              <input
                type="number"
                step={condition === 'drop_pct' ? '0.5' : '0.05'}
                min="0.1"
                required
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder={condition === 'drop_pct' ? 'e.g. 5' : 'e.g. 2650.00'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-mono outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={!symbol || !targetValue}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 text-white text-[13px] font-bold hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-45"
            >
              Save Price Alert
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-[24px] p-5 sm:p-6 shadow-xs fade-in">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-extrabold text-slate-900">
              Your Price Alerts ({alerts.length})
            </h2>
          </div>

          {alerts.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Bell className="w-5 h-5" />
              </div>
              <p className="text-[13.5px] font-bold text-slate-900">
                No price alerts configured
              </p>
              <p className="text-[12px] text-slate-500 mt-1">
                Create your first target price alert using the form on the left.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full min-w-[540px] border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2">
                      Share
                    </th>
                    <th className="text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2">
                      Rule
                    </th>
                    <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2">
                      Current
                    </th>
                    <th className="text-left text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2">
                      Status
                    </th>
                    <th className="text-right text-[10.5px] font-bold uppercase tracking-wider text-slate-400 py-2.5 px-2">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {alerts.map((rule) => {
                    const live = quotes.find((q) => q.symbol === rule.symbol);
                    const gapPct =
                      live && rule.condition !== 'drop_pct'
                        ? ((rule.targetValue - live.currentPrice) / live.currentPrice) * 100
                        : null;

                    return (
                      <tr key={rule.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-2">
                          <button
                            type="button"
                            onClick={() => onOpenHistory(rule.symbol)}
                            className="text-left cursor-pointer group"
                          >
                            <div className="text-[13px] font-extrabold text-slate-900 font-mono group-hover:text-blue-600">
                              {rule.symbol.replace(/\.(NS|BO)$/i, '')}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[140px]">
                              {rule.name}
                            </div>
                          </button>
                        </td>
                        <td className="py-3 px-2 text-[12px]">
                          <div className="font-bold text-slate-800 font-mono tabular-nums">
                            {rule.condition === 'above'
                              ? `≥ ${formatCurrency(rule.targetValue, live?.currency || 'INR')}`
                              : rule.condition === 'below'
                                ? `≤ ${formatCurrency(rule.targetValue, live?.currency || 'INR')}`
                                : `Drop ≥ ${rule.targetValue}%`}
                          </div>
                          {gapPct !== null && (
                            <div className="text-[10.5px] text-slate-400 font-mono">
                              {formatPct(gapPct)} from current
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-[12.5px] font-bold text-slate-900">
                          {live
                            ? formatCurrency(live.currentPrice, live.currency)
                            : '—'}
                        </td>
                        <td className="py-3 px-2">
                          {rule.lastTriggeredAt ? (
                            <div>
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Triggered
                              </span>
                              <div className="text-[10px] text-slate-400">
                                {formatTimeStamp(rule.lastTriggeredAt)}
                              </div>
                            </div>
                          ) : rule.active ? (
                            <span className="text-[11.5px] font-bold text-emerald-700">
                              Watching
                            </span>
                          ) : (
                            <span className="text-[11.5px] font-semibold text-slate-400">
                              Paused
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleAlert(rule.id)}
                              title={rule.active ? 'Pause alert' : 'Resume alert'}
                              className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                            >
                              {rule.active ? (
                                <BellOff className="w-3.5 h-3.5" />
                              ) : (
                                <Bell className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteAlert(rule.id)}
                              title="Delete alert"
                              className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
        </div>
      </div>
    </div>
  );
}
