import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {formatTimeStamp} from '../lib/format';
import type {NotificationItem} from '../types';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  desktopEnabled: boolean;
  desktopPermission: NotificationPermission | 'unsupported';
  onToggleDesktop: () => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onSendTest: () => void;
  onOpenStock: (symbol: string) => void;
}

export function NotificationDrawer({
  open,
  onClose,
  notifications,
  desktopEnabled,
  desktopPermission,
  onToggleDesktop,
  onMarkAllRead,
  onClearAll,
  onSendTest,
  onOpenStock,
}: NotificationDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 leading-tight">
                Price &amp; AlertJone Notifications
              </h2>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                {notifications.filter((n) => !n.read).length} unread alerts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[12.5px] font-bold text-slate-900">
                Desktop Browser Alerts
              </div>
              <div className="text-[11px] text-slate-500">
                {desktopPermission === 'unsupported'
                  ? 'Not supported in this browser'
                  : desktopPermission === 'denied'
                    ? 'Blocked in browser site settings'
                    : desktopEnabled && desktopPermission === 'granted'
                      ? 'Active for price targets & 5% drops'
                      : 'Get instant alerts even on another tab'}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleDesktop}
              disabled={desktopPermission === 'unsupported'}
              className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-40 ${
                desktopEnabled && desktopPermission === 'granted'
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {desktopEnabled && desktopPermission === 'granted' ? 'Enabled' : 'Enable'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSendTest}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              Test Alert
            </button>
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark Read
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11.5px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer ml-auto whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="text-center py-16 px-6">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Bell className="w-5 h-5" />
              </div>
              <p className="text-[13.5px] font-bold text-slate-900">
                No notifications yet
              </p>
              <p className="text-[12px] text-slate-500 mt-1">
                When a price alert triggers or an AlertJone stock falls more than 5%, it will appear here immediately.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const isCritical = item.severity === 'critical';
              const isWarning = item.severity === 'warning';
              const isSuccess = item.severity === 'success';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.symbol && item.symbol !== 'SYSTEM') {
                      onOpenStock(item.symbol);
                      onClose();
                    }
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                    isCritical
                      ? 'bg-red-50 border-red-200 hover:bg-red-100/70'
                      : isWarning
                        ? 'bg-orange-50 border-orange-200 hover:bg-orange-100/70'
                        : isSuccess
                          ? 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100/70'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                  } ${item.read ? 'opacity-75' : ''}`}
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isCritical
                          ? 'bg-red-600 text-white'
                          : isWarning
                            ? 'bg-orange-500 text-white'
                            : isSuccess
                              ? 'bg-emerald-600 text-white'
                              : 'bg-blue-600 text-white'
                      }`}
                    >
                      {isCritical || isWarning ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <TrendingUp className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-bold text-slate-900 truncate">
                          {item.title}
                        </span>
                        {!item.read && (
                          <span className="text-[10px] font-bold text-blue-600 shrink-0">
                            New
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-slate-600 mt-0.5 leading-relaxed">
                        {item.message}
                      </p>
                      <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-slate-400 mt-1.5">
                        <span>{item.symbol}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTimeStamp(item.timestamp)}</span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
