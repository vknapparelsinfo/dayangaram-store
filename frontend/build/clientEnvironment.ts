// VITE_* values are public. Inspect names only and never print their values.
const PRIVATE_SETTING = /(?:^|_)(?:SECRET(?:_KEY)?|PRIVATE_KEY|AUTH_TOKEN|ACCESS_TOKEN|SERVICE_ROLE(?:_KEY)?|PASSWORD|DATABASE_URL|JWT_KEY|SIGNING_KEY)(?:_|$)/i;

export function validateClientEnvironment(env: Record<string, string>, building: boolean) {
  const unsafe = Object.keys(env).filter(
    (name) => name.startsWith('VITE_') && PRIVATE_SETTING.test(name) && env[name]?.trim()
  );
  if (unsafe.length) {
    throw new Error('[dayangaram] Remove private values from public browser settings: ' + unsafe.join(', '));
  }

  const mode = env.VITE_API_MODE?.trim();
  if (building && mode !== 'mock' && mode !== 'live') {
    throw new Error('[dayangaram] VITE_API_MODE must be explicitly set to "mock" or "live".');
  }
  if (mode !== 'live') return;

  const origin = env.VITE_API_ORIGIN?.trim();
  if (!origin) throw new Error('[dayangaram] VITE_API_ORIGIN is required in live mode.');
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    throw new Error('[dayangaram] VITE_API_ORIGIN must be an absolute URL.');
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) {
    throw new Error('[dayangaram] Live API requests require HTTPS except on local loopback.');
  }
  if (parsed.username || parsed.password || /[?#\\]/.test(origin)) {
    throw new Error('[dayangaram] VITE_API_ORIGIN cannot contain credentials, query strings or fragments.');
  }
}
