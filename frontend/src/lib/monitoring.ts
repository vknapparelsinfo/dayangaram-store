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

type SentryModule = typeof import('@sentry/react');

let sentryMod: SentryModule | null = null;
let initStarted = false;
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
    return rawUrl.split('?')[0]?.split('#')[0];
  }
}

export function scrubString(value: string): string {
  return value
    .replace(JWT_PATTERN, '[REDACTED_TOKEN]')
    .replace(EMAIL_PATTERN, '[REDACTED_EMAIL]')
    .replace(PHONE_PATTERN, '[REDACTED_PHONE]')
    .replace(ORDER_TOKEN_PATTERN, '[REDACTED_ORDER]');
}

export function scrubValue(input: unknown, depth = 0): unknown {
  if (depth > 5 || input === null || input === undefined) return input;
  if (typeof input === 'string') return scrubString(input);
  if (typeof input === 'number' || typeof input === 'boolean') return input;
  if (Array.isArray(input)) return input.slice(0, 20).map((item) => scrubValue(item, depth + 1));
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[REDACTED]' : scrubValue(val, depth + 1);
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
    const scrubbed = scrubValue(clean.data) as Record<string, unknown>;
    if (typeof scrubbed.url === 'string') {
      scrubbed.url = sanitizeUrl(scrubbed.url);
    }
    if (typeof scrubbed.to === 'string') {
      scrubbed.to = sanitizeUrl(scrubbed.to);
    }
    if (typeof scrubbed.from === 'string') {
      scrubbed.from = sanitizeUrl(scrubbed.from);
    }
    clean.data = scrubbed;
  }
  return clean;
}

export function sanitizeEvent(event: ErrorEvent): ErrorEvent | null {
  delete event.user;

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
