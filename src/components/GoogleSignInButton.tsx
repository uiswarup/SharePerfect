import {useEffect, useRef} from 'react';
import type {AuthUser} from '../types';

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

interface GoogleSignInButtonProps {
  clientId: string;
  width?: number;
  onSuccess: (token: string, user: AuthUser) => void;
  onError: (message: string) => void;
  onLoadingChange?: (loading: boolean) => void;
}

export function GoogleSignInButton({
  clientId,
  width = 320,
  onSuccess,
  onError,
  onLoadingChange,
}: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    const renderBtn = () => {
      if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;
      containerRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (res) => {
          if (!res.credential) return;
          onLoadingChange?.(true);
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
              throw new Error(json.error || 'Google login fail ho gaya.');
            }
            onSuccess(json.token, json.user);
          } catch (err) {
            onError(err instanceof Error ? err.message : 'Google login fail ho gaya.');
          } finally {
            onLoadingChange?.(false);
          }
        },
      });
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        width,
        text: 'continue_with',
        shape: 'pill',
      });
    };

    if (window.google?.accounts?.id) {
      renderBtn();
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
    script.addEventListener('load', renderBtn);
    return () => {
      cancelled = true;
      script?.removeEventListener('load', renderBtn);
    };
  }, [clientId, width, onSuccess, onError, onLoadingChange]);

  return <div ref={containerRef} className="flex justify-center min-h-[42px]" />;
}
