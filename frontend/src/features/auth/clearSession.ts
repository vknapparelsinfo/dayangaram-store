import type { QueryClient } from '@tanstack/react-query';
import { useCartStore } from '../cart/cartStore';
import { useStaffAuthStore } from './authStore';

// Logout and HTTP 401 must invalidate the same private client state.
export function clearPrivateSession(client: QueryClient) {
  for (const key of ['staff', 'orders', 'checkout']) {
    client.removeQueries({ queryKey: [key] });
  }
  useCartStore.getState().clearSensitiveState();
  useStaffAuthStore.getState().clearSession();
}
