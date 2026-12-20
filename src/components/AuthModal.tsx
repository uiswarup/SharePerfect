import {
  CheckCircle2,
  KeyRound,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {AuthUser, UserWorkspaceData} from '../types';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: {credential?: string}) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: Record<string, string | number>,
          ) => void;
        };
      };
    };
  }
}

interface AuthModalProps {
  open: boolean;
  user: AuthUser | null;
  googleEnabled: boolean;
  guestWorkspace: UserWorkspaceData;
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser, isNewSignup: boolean) => void;
  onLogout: () => void;
}

export function AuthModal({
  open,
  user,
  googleEnabled,
  guestWorkspace,
  onClose,
  onAuthenticated,
  onLogout,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showGoogleGuide, setShowGoogleGuide] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  const viteGoogleClientId =
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || '';
  const canRenderGoogle = googleEnabled && viteGoogleClientId.length > 0 && !user;

  useEffect(() => {
    if (!open || !canRenderGoogle) return;
    let cancelled = false;

    const initButton = () => {
      if (cancelled || !googleBtnRef.current || !window.google?.accounts?.id) return;
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: viteGoogleClientId,
        callback: async (res) => {
          if (!res.credential) return;
          setSubmitting(true);
          setError(null);
          try {
            const resp = await fetch('/api/auth/google', {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({credential: res.credential}),
            });
            const json = (await resp.json()) as {
              token?: string;
              user?: AuthUser;
              error?: string;
            };
            if (!resp.ok || !json.token || !json.user) {
              throw new Error(json.error || 'Google login failed.');
            }
            onAuthenticated(json.token, json.user, false);
            onClose();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Google login failed.');
          } finally {
            setSubmitting(false);
          }
        },
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 340,
        text: 'continue_with',
        shape: 'pill',
      });
    };

    if (window.google?.accounts?.id) {
      initButton();
      return () => {
        cancelled = true;
      };
    }

    const scriptId = 'google-identity-services';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', initButton);
    return () => {
      cancelled = true;
      script?.removeEventListener('load', initButton);
    };
  }, [open, canRenderGoogle, viteGoogleClientId, onAuthenticated, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? {email, password}
          : {name, email, password, initialData: guestWorkspace};

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as {
        token?: string;
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !json.token || !json.user) {
        throw new Error(json.error || 'Authentication failed.');
      }
      onAuthenticated(json.token, json.user, mode === 'register');
      setPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm fade-in">
      <div className="w-full max-w-md rounded-[26px] bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 bg-gradient-to-br from-[#0F172A] via-[#111827] to-[#1E293B] text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              {user ? <ShieldCheck className="w-5 h-5 text-emerald-300" /> : <KeyRound className="w-5 h-5 text-amber-300" />}
            </div>
            <div>
              <h2 className="text-[16px] font-extrabold leading-tight">
                {user ? 'Your Account' : 'sharePerfact Free Login'}
              </h2>
              <p className="text-[11.5px] text-slate-300 mt-0.5">
                {user
                  ? `Connected via ${user.provider === 'google' ? 'Google Sign-In' : 'Email Account'}`
                  : 'Apne My Shares, Watchlist & Alerts save rakhein'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                {user.picture ? (
                  <img
                    src={user.picture}
                    alt={user.name}
                    className="w-12 h-12 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-[18px] font-extrabold flex items-center justify-center shrink-0">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[15px] font-extrabold text-slate-900 truncate">
                    {user.name}
                  </div>
                  <div className="text-[12.5px] text-slate-500 truncate">{user.email}</div>
                  <div className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Auto-sync enabled
                  </div>
                </div>
              </div>

              <p className="text-[12.5px] text-slate-600 leading-relaxed">
                Aapke saare <strong>My Shares</strong>, <strong>Watchlist</strong>,{' '}
                <strong>AlertJone</strong> rules aur <strong>Price Alerts</strong> aapke account
                ke under securely save ho rahe hain.
              </p>

              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-[13px] font-bold hover:bg-red-100 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Toggle Login / Sign Up */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`py-2 rounded-lg text-[12.5px] font-bold transition cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`py-2 rounded-lg text-[12.5px] font-bold transition cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Create Free Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'register' && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      minLength={2}
                      maxLength={60}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={mode === 'register' ? 6 : 1}
                    placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter password'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {error && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-[12px] font-semibold text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#3B7BFF] text-white text-[13px] font-bold shadow-md shadow-blue-600/25 hover:brightness-105 cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Please wait…'
                    : mode === 'login'
                      ? 'Sign In'
                      : 'Create Free Account & Sync'}
                </button>
              </form>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-[1px] bg-slate-200" />
                <span className="text-[11px] font-bold text-slate-400 uppercase">OR</span>
                <div className="flex-1 h-[1px] bg-slate-200" />
              </div>

              {/* Real Free Google Sign-In when configured */}
              {canRenderGoogle ? (
                <div className="flex justify-center">
                  <div ref={googleBtnRef} />
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
                  <button
                    type="button"
                    onClick={() => setShowGoogleGuide((prev) => !prev)}
                    className="w-full flex items-center justify-between text-left cursor-pointer"
                  >
                    <span className="text-[12.5px] font-bold text-slate-800">
                      Continue with Google (Free Setup)
                    </span>
                    <span className="text-[11px] font-bold text-blue-600">
                      {showGoogleGuide ? 'Hide' : 'How to enable'}
                    </span>
                  </button>
                  {showGoogleGuide && (
                    <ol className="mt-2.5 text-[11.5px] text-slate-600 space-y-1 list-decimal list-inside leading-relaxed">
                      <li>Google Cloud Console me free OAuth Web Client ID banayein.</li>
                      <li>
                        GitHub clone ke baad <code>.env</code> me{' '}
                        <code>GOOGLE_CLIENT_ID</code> aur <code>VITE_GOOGLE_CLIENT_ID</code>{' '}
                        paste karein.
                      </li>
                      <li>Server restart karte hi Google Sign-In button live ho jayega.</li>
                    </ol>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
