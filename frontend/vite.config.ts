import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import { validateClientEnvironment } from './build/clientEnvironment';

const MOCK_STUB_ID = '\0dayangaram:mock-backend-disabled';

function apiModeGuardPlugin(apiMode: string): Plugin {
  return {
    name: 'dayangaram-api-mode-guard',
    enforce: 'pre',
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
  validateClientEnvironment(env, command === 'build');
  const apiMode = (env.VITE_API_MODE ?? '').trim();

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
      ...(command === 'build' ? [apiModeGuardPlugin(apiMode)] : []),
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
