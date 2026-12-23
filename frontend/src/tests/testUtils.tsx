import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import axe from 'axe-core';

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export function renderWithProviders(
  ui: React.ReactElement,
  options?: { route?: string; path?: string }
) {
  const client = createTestQueryClient();
  const route = options?.route ?? '/';
  const path = options?.path;

  const wrap = (element: React.ReactElement) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        {path ? (
          <Routes>
            <Route path={path} element={element} />
          </Routes>
        ) : (
          element
        )}
      </MemoryRouter>
    </QueryClientProvider>
  );

  const result = render(wrap(ui));
  return {
    ...result,
    rerender: (nextUi: React.ReactElement) => result.rerender(wrap(nextUi)),
  };
}

export async function expectNoCriticalA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      region: { enabled: false },
    },
  });
  const criticalOrSerious = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious'
  );
  if (criticalOrSerious.length > 0) {
    throw new Error(
      `Accessibility violations:\n${criticalOrSerious
        .map((v) => `- [${v.impact}] ${v.id}: ${v.help}`)
        .join('\n')}`
    );
  }
}
