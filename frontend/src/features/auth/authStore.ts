import { create } from 'zustand';
import type { StaffProfile, StaffRole } from '../../types/domain';

interface StaffAuthState {
  profile: StaffProfile | null;
  setProfile: (profile: StaffProfile | null) => void;
  clearSession: () => void;
}

export const useStaffAuthStore = create<StaffAuthState>((set) => ({
  profile: null,
  setProfile: (profile) => set({ profile }),
  clearSession: () => set({ profile: null }),
}));

export const ROLE_DEFAULT_ROUTE: Record<StaffRole, string> = {
  admin: '/staff/admin',
  operations: '/staff/operations',
  finance: '/staff/finance',
  film: '/staff/film',
  factory: '/staff/factory',
};
