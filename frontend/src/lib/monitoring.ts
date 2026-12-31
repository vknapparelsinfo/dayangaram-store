import type { Breadcrumb, ErrorEvent } from '@sentry/react';
import { ENV } from '../config';

const SENSITIVE_KEY_PATTERN =
  /^(?:full)?name$|^email$|^mobile$|^phone$|^address$|^street$|^pin(?:code)?$|^otp$|^code$|^mfa|^token$|^auth(?:orization)?$|^cookie|^set-cookie$|proof|razorpay|signature|payment|card|cvv|pan$|upi|secret|password|delivery|turnstile/i;

const SENSITIVE_MESSAGE_PATTERN =
  /\b(?:otp|mfa|password|secret|token|authorization|cookie|proof|razorpay|signature|cvv|upi|address|mobile|email|card|pan)\b/i;

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_PATTERN = /\b(?:\+?91[-\s]?)?[6-9]\d{9}\b/g;
const ORDER_TOKEN_PATTERN = /\bDG-[A-Z0-9]{6,12}\b/gi;
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g;
const PRIVATE_FIELD = /(?:address|phone|mobile|email|token|ticket|admissionpass|customername|postalcode|pincode|sessionid|apikey|certificatecode|stickercode|orderid|awbnumber)$/i;
const URL_FIELD = /(?:^|[._-])(?:url|uri|href|referrer|referer|target|from|to)$/i;
const QUERY_FIELD = /(?:^|[._-])(?:query(?:_string)?|fragment|search|hash)$/i;

type SentryModule = typeof import('@sentry/react');

let sentryMod: SentryModule | null = null;
let initStarted = false;
let earlyHandlersAttached = false;
const pendingErrors: Array<{ error: unknown; context?: Record<string, unknown> }> = [];

export function sanitizeUrl(rawUrl?: string): string | undefined {
  if (!rawUrl) return rawUrl;
  try {
    const parsed = new URL(rawUrl, 'https://dayangaram.invalid');
    const redactedPath = parsed.pathname
      .replace(/\/(orders|payment|confirmation)\/[^/]+/gi, '/$1/[REDACTED]')
      .replace(/\/verify\/[^/]+/gi, '/verify/[REDACTED]');
    return rawUrl.startsWith('http') ? `${parsed.origin}${redactedPath}` : redactedPath;
  } catch {
    return '[REDACTED_URL]';
  }
}

export function scrubString(value: string): string {
  return value
    .replace(/https?:\/\/[^\s"'<>]+/gi, (url) => sanitizeUrl(url) ?? '[REDACTED_URL]')
    .replace(/\/(orders|confirmation|payment|verify)\/[^\s/?#"'<>]+/gi, '/$1/[REDACTED]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/\b(token|proof|secret|otp|code|apikey|api_key|key)=[^&\s"'<>]+/gi, '$1=[REDACTED]')
    .replace(/\b(otp|mfa|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '$1 [REDACTED]')
    .replace(JWT_PATTERN, '[REDACTED_TOKEN]')
    .replace(EMAIL_PATTERN, '[REDACTED_EMAIL]')
    .replace(PHONE_PATTERN, '[REDACTED_PHONE]')
    .replace(ORDER_TOKEN_PATTERN, '[REDACTED_ORDER]');
}

export function scrubValue(input: unknown, depth = 0): unknown {
  if (depth > 5) return '[REDACTED]';
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') return scrubString(input);
  if (typeof input === 'number' || typeof input === 'boolean') return input;
  if (Array.isArray(input)) return input.slice(0, 20).map((item) => scrubValue(item, depth + 1));
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key) || PRIVATE_FIELD.test(key.replace(/[_-]/g, '')) || QUERY_FIELD.test(key)) {
        out[key] = '[REDACTED]';
      } else if (typeof val === 'string' && URL_FIELD.test(key)) {
        out[key] = scrubString(sanitizeUrl(val) ?? '');
      } else {
        out[key] = scrubValue(val, depth + 1);
      }
    }
    return out;
  }
  return '[REDACTED]';
}

export function sanitizeBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  if (breadcrumb.category === 'console' && breadcrumb.message) {
    if (SENSITIVE_MESSAGE_PATTERN.test(breadcrumb.message)) return null;
  }
  const clean: Breadcrumb = { ...breadcrumb };
  if (clean.message) {
    clean.message = scrubString(clean.message);
  }
  if (clean.data) {
    clean.data = scrubValue(clean.data) as Record<string, unknown>;
  }
  return clean;
}

// Browser tracing sends spans independently of error events. Retain timings,
// response codes and a few operational labels, without free-form attributes.
export function sanitizeSpan<T extends { name: string; attributes: Record<string, unknown>; links?: unknown }>(span: T) {
  span.name = scrubString(span.name.split(/[?#]/)[0]);
  delete span.links;
  const labels = new Set(['sentry.op', 'sentry.origin', 'http.request.method', 'http.method']);
  for (const [key, value] of Object.entries(span.attributes)) {
    if (typeof value !== 'number' && typeof value !== 'boolean' && !labels.has(key)) {
      delete span.attributes[key];
    } else if (SENSITIVE_KEY_PATTERN.test(key) || PRIVATE_FIELD.test(key.replace(/[_-]/g, ''))) {
      delete span.attributes[key];
    }
  }
  return span;
}

export function sanitizeEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;
  if (event.transaction) event.transaction = scrubString(event.transaction.split(/[?#]/)[0]);
  if (event.tags) event.tags = scrubValue(event.tags) as ErrorEvent['tags'];

  if (event.message) {
    event.message = scrubString(event.message);
  }
  if (event.request) {
    event.request.url = sanitizeUrl(event.request.url);
    delete event.request.cookies;
    delete event.request.data;
    delete event.request.query_string;
    if (event.request.headers) {
      event.request.headers = scrubValue(event.request.headers) as Record<string, string>;
    }
  }
  if (event.extra) {
    event.extra = scrubValue(event.extra) as Record<string, unknown>;
  }
  if (event.contexts) {
    event.contexts = scrubValue(event.contexts) as ErrorEvent['contexts'];
  }
  if (event.exception?.values) {
    for (const ex of event.exception.values) {
      if (ex.value) ex.value = scrubString(ex.value);
    }
  }
  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs
      .map((b) => sanitizeBreadcrumb(b))
      .filter((b): b is Breadcrumb => b !== null);
  }
  return event;
}

export function isMonitoringEnabled(): boolean {
  return Boolean(sentryMod);
}

export function initMonitoring(): void {
  if (initStarted || !ENV.sentryDsn) return;
  initStarted = true;

  if (!earlyHandlersAttached && typeof window !== 'undefined') {
    earlyHandlersAttached = true;
    window.addEventListener(
      'error',
      (event) => {
        if (!sentryMod) {
          captureAppError(event.error ?? new Error(event.message || 'Unhandled window error'), {
            kind: 'early_window_error',
          });
        }
      },
      { once: false }
    );
    window.addEventListener('unhandledrejection', (event) => {
      if (!sentryMod) {
        captureAppError(event.reason ?? new Error('Unhandled promise rejection'), {
          kind: 'early_unhandled_rejection',
        });
      }
    });
  }

  const parsedRate = Number(ENV.sentryTracesSampleRate);
  const tracesSampleRate = Number.isFinite(parsedRate)
    ? Math.max(0, Math.min(1, parsedRate))
    : 0.05;

  // Lazy-load Sentry only when a DSN is configured so disabled/dev builds pay zero critical-path cost.
  void import('@sentry/react')
    .then((Sentry) => {
      Sentry.init({
        dsn: ENV.sentryDsn,
        environment: ENV.sentryEnvironment,
        release: ENV.sentryRelease || undefined,
        tracesSampleRate,
        replaysSessionSampleRate: 0,
        replaysOnErrorSampleRate: 0,
        integrations: [Sentry.browserTracingIntegration()],
        beforeSend: (event) => sanitizeEvent(event),
        beforeSendSpan: (span) => sanitizeSpan(span),
        beforeBreadcrumb: (breadcrumb) => sanitizeBreadcrumb(breadcrumb),
      });
      sentryMod = Sentry;
      while (pendingErrors.length > 0) {
        const queued = pendingErrors.shift();
        if (queued) captureAppError(queued.error, queued.context);
      }
    })
    .catch(() => {
      initStarted = false;
    });
}

export function captureAppError(error: unknown, context?: Record<string, unknown>): void {
  if (!ENV.sentryDsn) return;
  if (!sentryMod) {
    if (pendingErrors.length < 5) pendingErrors.push({ error, context });
    return;
  }
  sentryMod.withScope((scope) => {
    if (context) {
      scope.setExtras(scrubValue(context) as Record<string, unknown>);
    }
    sentryMod?.captureException(error);
  });
}
