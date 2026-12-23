# Dayangaram Store

Official Dayangaram film merchandise storefront & staff operations portal — featuring a three-act cinematic scroll experience, pre-booking checkout, order tracking, Limited Edition QR certificate verification, and role-based staff dashboards.

## Repository Structure

```text
dayangaram-store/
├── frontend/                   # React + TypeScript + Vite storefront & staff portal
├── backend/                    # Reserved for separate backend API service (see backend/README.md)
└── .github/workflows/ci.yml    # GitHub Actions CI (lint, typecheck, tests, build, Playwright, LHCI)
```

## Frontend Stack

- **Framework**: React 19, TypeScript, Vite 7, React Router 7
- **Animation & Scroll**: GSAP + ScrollTrigger, Lenis
- **State & Data**: Zustand, TanStack Query, React Hook Form + Zod
- **UI & Tables**: Lucide React, Recharts, TanStack Table
- **Testing & Quality**: ESLint, Vitest, React Testing Library, MSW, Axe-core, Playwright, Lighthouse CI

## Getting Started

```bash
cd frontend
npm install
npm run dev
```

Copy `frontend/.env.example` to `frontend/.env` when connecting to a live backend (`VITE_API_MODE=live` and `VITE_API_ORIGIN`). By default (`VITE_API_MODE=mock`), the storefront and staff portal run against `frontend/src/api/mockServer.ts`.

## Available Scripts (`frontend/`)

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | TypeScript project build + Vite production bundle |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across `frontend/` |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run Vitest unit, component, integration & Axe tests |
| `npm run test:coverage` | Run Vitest with V8 coverage report |
| `npm run test:e2e` | Run Playwright E2E tests across Chromium, Firefox, WebKit & mobile viewports |
| `npm run lhci` | Run Lighthouse CI checks against `dist/` |
