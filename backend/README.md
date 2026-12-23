# Dayangaram Backend (Placeholder)

This directory is reserved for the separate backend API service.
No backend code is implemented in this repository (frontend-only scope).

## Expected Integration

The frontend (`../frontend`) switches between the local mock server and the live backend via environment variables in `frontend/.env`:

- `VITE_API_MODE=live`
- `VITE_API_ORIGIN=https://api.yourdomain.com`

All API request/response contracts are defined in `frontend/src/types/domain.ts` and `frontend/src/api.ts`.
