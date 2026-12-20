import {
  ArrowLeft,
  Bell,
  BookmarkPlus,
  Briefcase,
  Plus,
  User,
  X,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {AuthUser} from '../types';

interface FloatingDockProps {
  canGoBack: boolean;
  backLabel?: string;
  unreadCount: number;
  user: AuthUser | null;
  onBack: () => void;
  onOpenNotifications: () => void;
  onCreateMyShare: () => void;
  onCreateWatchlist: () => void;
  onCreatePriceAlert: () => void;
  onOpenAccount: () => void;
}

export function FloatingDock({
  canGoBack,
  backLabel,
  unreadCount,
  user,
  onBack,
  onOpenNotifications,
  onCreateMyShare,
  onCreateWatchlist,
  onCreatePriceAlert,
  onOpenAccount,
}: FloatingDockProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!createOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setCreateOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [createOpen]);

  const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : '';

  return (
    <div
      ref={dockRef}
      className="fixed right-2.5 sm:right-3.5 bottom-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 z-40 flex sm:flex-col items-center gap-1.5"
    >
      {/* Sober Glossy Black Quick Create Popover */}
      {createOpen && (
        <div
          className="absolute right-0 bottom-14 sm:bottom-auto sm:right-14 sm:top-1/2 sm:-translate-y-1/2 w-48 rounded-[18px] p-1.5 text-white border border-white/[0.16] backdrop-blur-2xl bg-gradient-to-b from-[#282830]/90 via-[#0A0A0D]/94 to-[#131318]/94 shadow-[0_24px_55px_-10px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.28)] fade-in"
          role="menu"
        >
          <div className="px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[1.4px] text-white/40">
            Create
          </div>

          <button
            type="button"
            onClick={() => {
              setCreateOpen(false);
              onCreateMyShare();
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[12px] font-semibold text-white/90 hover:bg-white/[0.11] transition cursor-pointer"
          >
            <div className="w-6 h-6 rounded-lg bg-white/[0.12] border border-white/[0.14] flex items-center justify-center">
              <Briefcase className="w-3.5 h-3.5 text-white/90" />
            </div>
            <span>Add My Share</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateOpen(false);
              onCreateWatchlist();
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[12px] font-semibold text-white/90 hover:bg-white/[0.11] transition cursor-pointer"
          >
            <div className="w-6 h-6 rounded-lg bg-white/[0.12] border border-white/[0.14] flex items-center justify-center">
              <BookmarkPlus className="w-3.5 h-3.5 text-white/90" />
            </div>
            <span>Add Watchlist</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateOpen(false);
              onCreatePriceAlert();
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[12px] font-semibold text-white/90 hover:bg-white/[0.11] transition cursor-pointer"
          >
            <div className="w-6 h-6 rounded-lg bg-white/[0.12] border border-white/[0.14] flex items-center justify-center">
              <Bell className="w-3.5 h-3.5 text-white/90" />
            </div>
            <span>Price Alert</span>
          </button>
        </div>
      )}

      {/* Compact Glossy Obsidian Glass Floating Dock */}
      <div className="relative flex sm:flex-col items-center gap-1 p-1.5 rounded-[20px] border border-white/[0.18] backdrop-blur-2xl bg-gradient-to-b from-[#2F2F38]/82 via-[#09090C]/92 to-[#17171D]/90 shadow-[0_18px_42px_-6px_rgba(0,0,0,0.68),0_4px_12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.36),inset_0_-1px_0_rgba(255,255,255,0.08)] overflow-visible">
        {/* Specular liquid-glass reflection */}
        <div className="pointer-events-none absolute inset-x-2 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
        <div className="pointer-events-none absolute inset-0 rounded-[20px] bg-[linear-gradient(155deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.03)_34%,transparent_55%,rgba(255,255,255,0.04)_100%)]" />

        {/* Back Button */}
        <button
          type="button"
          onClick={onBack}
          disabled={!canGoBack}
          title={canGoBack ? `Back to ${backLabel || 'previous page'}` : 'No previous page'}
          aria-label="Go back to previous page"
          className={`group relative z-10 w-9 h-9 rounded-[12px] flex items-center justify-center transition-all ${
            canGoBack
              ? 'text-white/85 hover:text-white hover:bg-white/[0.14] active:scale-95 cursor-pointer'
              : 'text-white/25 cursor-not-allowed'
          }`}
        >
          <ArrowLeft className="w-[15.5px] h-[15.5px]" strokeWidth={2} />
          <span className="pointer-events-none hidden sm:block absolute right-12 px-2.5 py-1 rounded-lg bg-[#0A0A0D]/95 text-white/95 text-[10.5px] font-semibold border border-white/[0.14] opacity-0 group-hover:opacity-100 transition whitespace-nowrap shadow-xl">
            {canGoBack ? `Back · ${backLabel || 'Previous'}` : 'Back'}
          </span>
        </button>

        {/* Sober Glossy Create Button */}
        <button
          type="button"
          onClick={() => setCreateOpen((prev) => !prev)}
          title="Create"
          aria-label="Quick create menu"
          className={`group relative z-10 w-9 h-9 rounded-[12px] flex items-center justify-center transition-all active:scale-95 cursor-pointer border ${
            createOpen
              ? 'bg-white text-slate-950 border-white shadow-[0_6px_18px_rgba(255,255,255,0.22)]'
              : 'bg-white/[0.14] hover:bg-white/[0.24] text-white border-white/[0.2] shadow-[inset_0_1px_0_rgba(255,255,255,0.38)]'
          }`}
        >
          {createOpen ? (
            <X className="w-[15.5px] h-[15.5px]" strokeWidth={2.2} />
          ) : (
            <Plus className="w-[16.5px] h-[16.5px]" strokeWidth={2.2} />
          )}
          {!createOpen && (
            <span className="pointer-events-none hidden sm:block absolute right-12 px-2.5 py-1 rounded-lg bg-[#0A0A0D]/95 text-white/95 text-[10.5px] font-semibold border border-white/[0.14] opacity-0 group-hover:opacity-100 transition whitespace-nowrap shadow-xl">
              Create
            </span>
          )}
        </button>

        {/* Notification Icon */}
        <button
          type="button"
          onClick={onOpenNotifications}
          title="Notifications"
          aria-label="Open notifications"
          className="group relative z-10 w-9 h-9 rounded-[12px] flex items-center justify-center text-white/85 hover:text-white hover:bg-white/[0.14] active:scale-95 transition-all cursor-pointer"
        >
          <Bell className="w-[15.5px] h-[15.5px]" strokeWidth={1.9} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-amber-500 text-slate-950 text-[8.5px] font-extrabold flex items-center justify-center border border-[#09090C] shadow-sm">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
          <span className="pointer-events-none hidden sm:block absolute right-12 px-2.5 py-1 rounded-lg bg-[#0A0A0D]/95 text-white/95 text-[10.5px] font-semibold border border-white/[0.14] opacity-0 group-hover:opacity-100 transition whitespace-nowrap shadow-xl">
            Notifications
          </span>
        </button>

        <div className="relative z-10 w-[1px] h-4 sm:w-5 sm:h-[1px] bg-white/[0.14]" />

        {/* Account Icon */}
        <button
          type="button"
          onClick={onOpenAccount}
          title={user ? `${user.name} (${user.email})` : 'Login / Sign Up'}
          aria-label="Account and Login"
          className="group relative z-10 w-9 h-9 rounded-[12px] flex items-center justify-center text-white/85 hover:text-white hover:bg-white/[0.14] active:scale-95 transition-all cursor-pointer"
        >
          {user?.picture ? (
            <img
              src={user.picture}
              alt={user.name}
              className="w-6 h-6 rounded-full object-cover ring-1 ring-white/40"
            />
          ) : user ? (
            <div className="w-6 h-6 rounded-full bg-white/90 text-slate-950 text-[10.5px] font-extrabold flex items-center justify-center ring-1 ring-white/40">
              {userInitial}
            </div>
          ) : (
            <User className="w-[15.5px] h-[15.5px]" strokeWidth={1.9} />
          )}
          {user && (
            <span className="absolute bottom-1 right-1 w-2 h-2 rounded-full bg-emerald-400 border border-[#09090C]" />
          )}
          <span className="pointer-events-none hidden sm:block absolute right-12 px-2.5 py-1 rounded-lg bg-[#0A0A0D]/95 text-white/95 text-[10.5px] font-semibold border border-white/[0.14] opacity-0 group-hover:opacity-100 transition whitespace-nowrap shadow-xl">
            {user ? user.name : 'Account'}
          </span>
        </button>
      </div>
    </div>
  );
}
