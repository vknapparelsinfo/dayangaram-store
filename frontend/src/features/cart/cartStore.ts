import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartLine, CreateOrderResponse, ProductSlug, SizeCode } from '../../types/domain';

export interface ModalPayload {
  title: string;
  className?: string;
  kind: 'art' | 'video';
  imageSrc?: string;
  imageAlt?: string;
  videoId?: string;
  videoTitle?: string;
}

interface CartState {
  lines: CartLine[];
  bagOpen: boolean;
  flashMessage: string | null;
  modal: ModalPayload | null;
  introActive: boolean;
  replayNonce: number;
  // Transient in-memory checkout/order state (never persisted to localStorage)
  admissionPass: string | null;
  pendingPayment: Omit<CreateOrderResponse, 'orderAccessProof'> | null;
  orderAccessProofs: Record<string, string>;

  setBagOpen: (open: boolean) => void;
  showFlash: (msg: string) => void;
  clearFlash: () => void;
  openModal: (payload: ModalPayload) => void;
  closeModal: () => void;
  setIntroActive: (active: boolean) => void;
  triggerReplayIntro: () => void;
  setAdmissionPass: (pass: string | null) => void;
  beginPayment: (order: CreateOrderResponse) => void;
  setOrderAccessProof: (orderId: string, proof: string) => void;
  clearSensitiveState: () => void;

  addItem: (productId: ProductSlug, size: SizeCode, qty: number, availableStock?: number) => string | null;
  updateQty: (index: number, delta: number, availableStock?: number) => string | null;
  removeLine: (index: number) => void;
  clearCart: () => void;
}

let flashTimer: ReturnType<typeof setTimeout> | null = null;

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      bagOpen: false,
      flashMessage: null,
      modal: null,
      introActive: false,
      replayNonce: 0,
      admissionPass: null,
      pendingPayment: null,
      orderAccessProofs: {},

      setBagOpen: (open) => set({ bagOpen: open }),
      showFlash: (msg) => {
        if (flashTimer) clearTimeout(flashTimer);
        set({ flashMessage: msg });
        flashTimer = setTimeout(() => set({ flashMessage: null }), 3000);
      },
      clearFlash: () => set({ flashMessage: null }),
      openModal: (modal) => set({ modal }),
      closeModal: () => set({ modal: null }),
      setIntroActive: (introActive) => set({ introActive }),
      triggerReplayIntro: () => set((s) => ({ introActive: true, replayNonce: s.replayNonce + 1 })),
      setAdmissionPass: (admissionPass) => set({ admissionPass }),
      beginPayment: ({ orderId, amount, holdExpiresAt, razorpayKeyId, razorpayOrderId, orderAccessProof }) =>
        set((s) => ({
          pendingPayment: { orderId, amount, holdExpiresAt, razorpayKeyId, razorpayOrderId },
          orderAccessProofs: { ...s.orderAccessProofs, [orderId]: orderAccessProof },
        })),
      setOrderAccessProof: (orderId, proof) =>
        set((s) => ({ orderAccessProofs: { ...s.orderAccessProofs, [orderId]: proof } })),
      clearSensitiveState: () => set({ admissionPass: null, pendingPayment: null, orderAccessProofs: {} }),

      addItem: (productId, size, qty, availableStock) => {
        if (qty <= 0) return 'Select at least 1 item.';
        const current = get().lines;
        const currentProductQty = current
          .filter((l) => l.productId === productId)
          .reduce((sum, l) => sum + l.quantity, 0);

        if (productId === 'limited-edition' && currentProductQty + qty > 1) {
          return 'Only one Limited Edition per mobile number. Remove it from your bag to change size.';
        }
        if (typeof availableStock === 'number' && currentProductQty + qty > availableStock) {
          return 'This quantity exceeds the available stock.';
        }
        const existingIdx = current.findIndex((l) => l.productId === productId && l.size === size);
        const next = [...current];
        if (existingIdx >= 0) {
          next[existingIdx] = { ...next[existingIdx], quantity: next[existingIdx].quantity + qty };
        } else {
          next.push({ productId, size, quantity: qty });
        }
        set({ lines: next });
        return null;
      },

      updateQty: (index, delta, availableStock) => {
        const current = get().lines;
        const target = current[index];
        if (!target) return null;
        const nextQty = target.quantity + delta;
        if (delta > 0) {
          const productQty = current
            .filter((l) => l.productId === target.productId)
            .reduce((sum, l) => sum + l.quantity, 0);
          if (target.productId === 'limited-edition' && productQty + delta > 1) {
            return 'Only one Limited Edition per mobile number.';
          }
          if (typeof availableStock === 'number' && productQty + delta > availableStock) {
            return 'This quantity exceeds the available stock.';
          }
        }
        const next =
          nextQty <= 0
            ? current.filter((_, i) => i !== index)
            : current.map((l, i) => (i === index ? { ...l, quantity: nextQty } : l));
        set({ lines: next });
        return null;
      },

      removeLine: (index) =>
        set((s) => ({ lines: s.lines.filter((_, i) => i !== index) })),

      clearCart: () => set({ lines: [], pendingPayment: null }),
    }),
    {
      name: 'dg.cart.v1',
      // Persist only non-sensitive cart intent (no PII, no prices as truth)
      partialize: (state) => ({ lines: state.lines }),
      // Never hydrate transient auth or payment fields from an older cart.
      merge: (saved, current) => {
        const lines = (saved as { lines?: CartLine[] } | null)?.lines;
        return Array.isArray(lines) ? { ...current, lines } : current;
      },
    }
  )
);

export function useOrderAccessProof(orderId: string): string {
  return useCartStore((s) =>
    Object.hasOwn(s.orderAccessProofs, orderId) ? s.orderAccessProofs[orderId] : ''
  );
}
