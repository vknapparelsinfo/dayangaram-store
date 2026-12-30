import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { sentryVitePlugin } from '@sentry/vite-plugin';

const MOCK_STUB_ID = '\0dayangaram:mock-backend-disabled';

function apiModeGuardPlugin(apiMode: string, apiOrigin: string): Plugin {
  return {
    name: 'dayangaram-api-mode-guard',
    enforce: 'pre',
    buildStart() {
      if (apiMode !== 'mock' && apiMode !== 'live') {
        throw new Error(
          `[dayangaram] Production build aborted: VITE_API_MODE must be explicitly set to "mock" or "live" (received "${apiMode || '<empty>'}").`
        );
      }
      if (apiMode === 'live') {
        if (!apiOrigin) {
          throw new Error(
            '[dayangaram] Production build aborted: VITE_API_ORIGIN is required when VITE_API_MODE="live".'
          );
        }
        let parsed: URL;
        try {
          parsed = new URL(apiOrigin);
        } catch {
          throw new Error(
            `[dayangaram] Production build aborted: VITE_API_ORIGIN "${apiOrigin}" is not a valid URL.`
          );
        }
        const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
        if (parsed.protocol !== 'https:' && !isLocal) {
          throw new Error(
            `[dayangaram] Production build aborted: VITE_API_ORIGIN must use https:// in live mode (received "${apiOrigin}").`
          );
        }
      }
    },
    resolveId(source, importer) {
      if (apiMode === 'live' && importer) {
        const normalized = source.replace(/\\/g, '/');
        if (
          normalized === './api/mockServer' ||
          normalized.endsWith('/api/mockServer') ||
          normalized.endsWith('/api/mockServer.ts')
        ) {
          return MOCK_STUB_ID;
        }
      }
      return null;
    },
    load(id) {
      if (id === MOCK_STUB_ID) {
        return `
          const rejectLiveMock = () => Promise.reject(new Error('Mock backend is excluded from live builds.'));
          export const mockBackend = new Proxy({}, { get: () => rejectLiveMock });
        `;
      }
      return null;
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const apiMode = (process.env.VITE_API_MODE ?? env.VITE_API_MODE ?? '').trim();
  const apiOrigin = (process.env.VITE_API_ORIGIN ?? env.VITE_API_ORIGIN ?? '').trim();

  const sentryAuthToken = process.env.SENTRY_AUTH_TOKEN?.trim();
  const sentryOrg = process.env.SENTRY_ORG?.trim();
  const sentryProject = process.env.SENTRY_PROJECT?.trim();
  const enableSentryUpload = Boolean(sentryAuthToken && sentryOrg && sentryProject);

  return {
    ...(command === 'build'
      ? {
          define: {
            'import.meta.env.VITE_API_MODE': JSON.stringify(apiMode),
          },
        }
      : {}),
    plugins: [
      react(),
      ...(command === 'build' ? [apiModeGuardPlugin(apiMode, apiOrigin)] : []),
      ...(enableSentryUpload
        ? [
            sentryVitePlugin({
              org: sentryOrg,
              project: sentryProject,
              authToken: sentryAuthToken,
              release: {
                name: process.env.VITE_SENTRY_RELEASE || process.env.GITHUB_SHA || undefined,
              },
              sourcemaps: {
                filesToDeleteAfterUpload: ['./dist/**/*.map'],
              },
              telemetry: false,
            }),
          ]
        : []),
    ],
    css: {
      postcss: {
        plugins: [],
      },
    },
    build: {
      target: 'es2022',
      // Emit hidden source maps only when private Sentry upload is configured;
      // filesToDeleteAfterUpload ensures no .map files remain in dist/.
      sourcemap: enableSentryUpload ? 'hidden' : false,
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'query-state': ['@tanstack/react-query', 'zustand'],
            'forms-validation': ['react-hook-form', 'zod', '@hookform/resolvers'],
            motion: ['gsap', 'lenis'],
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/tests/setup.ts'],
      css: false,
      exclude: ['node_modules/**', 'dist/**', 'e2e/**'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html', 'lcov', 'json-summary'],
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/tests/**', 'src/main.tsx', 'src/vite-env.d.ts', 'src/types/**'],
      },
    },
  };
});
