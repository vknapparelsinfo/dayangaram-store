import React, { useEffect, useRef, useState } from 'react';
import { ENV } from '../../config';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
          theme?: 'light' | 'dark' | 'auto';
        }
      ) => string;
      remove: (widgetId: string) => void;
    };
  }
}

const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let turnstileScriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.turnstile) return Promise.resolve();
  if (!turnstileScriptPromise) {
    turnstileScriptPromise = new Promise<void>((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = TURNSTILE_SCRIPT_URL;
      tag.async = true;
      tag.defer = true;
      tag.onload = () => resolve();
      tag.onerror = () => {
        turnstileScriptPromise = null;
        reject(new Error('Unable to load security verification widget.'));
      };
      document.head.appendChild(tag);
    });
  }
  return turnstileScriptPromise;
}

export const TurnstileWidget: React.FC<{
  onToken: (token: string) => void;
}> = ({ onToken }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    if (ENV.apiMode === 'mock') {
      onToken('mock-turnstile-token');
      return;
    }
    if (!ENV.turnstileSiteKey) {
      onToken('');
      setStatusError(
        'Security verification is not configured for live mode. Contact support before checking out.'
      );
      return;
    }

    let cancelled = false;
    let widgetId: string | null = null;

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: ENV.turnstileSiteKey,
          theme: 'light',
          callback: (token) => {
            setStatusError(null);
            onToken(token);
          },
          'expired-callback': () => {
            onToken('');
            setStatusError('Security check expired. Please verify again.');
          },
          'error-callback': () => {
            onToken('');
            setStatusError('Security check failed. Refresh and try again.');
          },
        });
      })
      .catch((err) => {
        if (!cancelled) {
          onToken('');
          setStatusError(
            err instanceof Error ? err.message : 'Unable to load security verification.'
          );
        }
      });

    return () => {
      cancelled = true;
      if (widgetId && window.turnstile) {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          // Ignore unmount cleanup errors
        }
      }
    };
  }, [onToken]);

  if (ENV.apiMode === 'mock') return null;

  return (
    <div style={{ margin: '0.75rem 0' }}>
      <div ref={containerRef} />
      {statusError && (
        <span className="field-err" role="alert">
          {statusError}
        </span>
      )}
    </div>
  );
};
