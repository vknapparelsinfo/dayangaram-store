import { ENV } from './config';
import type {
  AuditLogEntry,
  CartLine,
  CertificateVerifyResponse,
  CreateOrderRequest,
  CreateOrderResponse,
  ExportJob,
  OrderDetailResponse,
  OrderLookupResponse,
  PaymentStatusResponse,
  PublicSettings,
  PublicStock,
  QueueJoinResponse,
  QueueStatusResponse,
  Quote,
  ScanValidationResponse,
  StaffOrderRow,
  StaffOverview,
  StaffProfile,
  StaffRole,
  StorePhase,
} from './types/domain';
import { ApiRequestError, httpJson } from './api/client';
import { mockBackend } from './api/mockServer';

/**
 * In live mode, never silently fall back to mockBackend when API origin is missing.
 * Explicit demo/dev/mock builds continue to work when apiMode === 'mock'.
 */
export const isMock = () => ENV.apiMode !== 'live';

function liveOriginOrThrow(): string {
  if (!ENV.apiOrigin) {
    throw new ApiRequestError({
      code: 'CONFIG_ERROR',
      message: 'Live API origin is not configured. Refusing to fall back to mock mode.',
    });
  }
  return ENV.apiOrigin;
}

export const api = {
  // Public storefront endpoints (Page 19)
  getPublicSettings(): Promise<PublicSettings> {
    return isMock() ? mockBackend.getPublicSettings() : httpJson(liveOriginOrThrow(), '/public/settings');
  },

  getPublicStock(): Promise<PublicStock> {
    return isMock() ? mockBackend.getPublicStock() : httpJson(liveOriginOrThrow(), '/public/stock');
  },

  createQuote(lines: CartLine[]): Promise<Quote> {
    return isMock()
      ? mockBackend.createQuote(lines)
      : httpJson(liveOriginOrThrow(), '/checkout/quote', { method: 'POST', body: JSON.stringify({ lines }) });
  },

  joinQueue(turnstileToken: string): Promise<QueueJoinResponse> {
    return isMock()
      ? mockBackend.joinQueue()
      : httpJson(liveOriginOrThrow(), '/queue/join', { method: 'POST', body: JSON.stringify({ turnstileToken }) });
  },

  getQueueStatus(ticket: string): Promise<QueueStatusResponse> {
    return isMock()
      ? mockBackend.getQueueStatus(ticket)
      : httpJson(liveOriginOrThrow(), `/queue/status?ticket=${encodeURIComponent(ticket)}`);
  },

  createOrder(req: CreateOrderRequest): Promise<CreateOrderResponse> {
    return isMock()
      ? mockBackend.createOrder(req)
      : httpJson(liveOriginOrThrow(), '/checkout/orders', { method: 'POST', body: JSON.stringify(req) });
  },

  getPaymentStatus(orderId: string, accessProof: string): Promise<PaymentStatusResponse> {
    return isMock()
      ? mockBackend.getPaymentStatus(orderId)
      : httpJson(liveOriginOrThrow(), `/orders/${encodeURIComponent(orderId)}/payment`, {
          headers: { 'X-Order-Proof': accessProof },
        });
  },

  simulateMockPayment(orderId: string, outcome: 'paid' | 'failed' | 'late_refund'): Promise<PaymentStatusResponse> {
    if (!isMock()) {
      return Promise.reject(
        new ApiRequestError({
          code: 'FORBIDDEN',
          message: 'Mock payment simulation is disabled in live mode.',
          status: 403,
        })
      );
    }
    return mockBackend.simulatePaymentOutcome(orderId, outcome);
  },

  lookupOrder(orderId: string, mobile: string): Promise<OrderLookupResponse> {
    return isMock()
      ? mockBackend.lookupOrder(orderId, mobile)
      : httpJson(liveOriginOrThrow(), '/orders/lookup', {
          method: 'POST',
          body: JSON.stringify({ orderId, mobile }),
        });
  },

  getOrderDetail(orderId: string, accessProof?: string): Promise<OrderDetailResponse> {
    return isMock()
      ? mockBackend.getOrderDetail(orderId)
      : httpJson(liveOriginOrThrow(), `/orders/${encodeURIComponent(orderId)}`, {
          headers: accessProof ? { 'X-Order-Proof': accessProof } : undefined,
        });
  },

  verifyCertificate(codeOrSerial: string): Promise<CertificateVerifyResponse> {
    return isMock()
      ? mockBackend.verifyCertificate(codeOrSerial)
      : httpJson(liveOriginOrThrow(), '/certificates/verify', {
          method: 'POST',
          body: JSON.stringify({ code: codeOrSerial }),
        });
  },

  // Staff endpoints (Page 20)
  staffRequestOtp(email: string): Promise<{ sent: boolean; roleHint: StaffRole }> {
    return isMock()
      ? mockBackend.staffRequestOtp(email)
      : httpJson(liveOriginOrThrow(), '/staff/auth/otp', { method: 'POST', body: JSON.stringify({ email }) });
  },

  staffVerifyOtp(email: string, otp: string): Promise<StaffProfile> {
    return isMock()
      ? mockBackend.staffVerifyOtp(email, otp)
      : httpJson(liveOriginOrThrow(), '/staff/auth/verify', { method: 'POST', body: JSON.stringify({ email, otp }) });
  },

  staffVerifyMfa(code: string): Promise<StaffProfile> {
    return isMock()
      ? mockBackend.staffVerifyMfa(code)
      : httpJson(liveOriginOrThrow(), '/staff/auth/mfa', { method: 'POST', body: JSON.stringify({ code }) });
  },

  staffMe(): Promise<StaffProfile> {
    return isMock() ? mockBackend.staffMe() : httpJson(liveOriginOrThrow(), '/staff/me');
  },

  staffLogout(): Promise<void> {
    return isMock() ? mockBackend.staffLogout() : httpJson(liveOriginOrThrow(), '/staff/auth/logout', { method: 'POST' });
  },

  getStaffOverview(role: StaffRole): Promise<StaffOverview> {
    return isMock() ? mockBackend.getStaffOverview(role) : httpJson(liveOriginOrThrow(), '/staff/overview');
  },

  getStaffOrders(role: StaffRole): Promise<StaffOrderRow[]> {
    return isMock() ? mockBackend.getStaffOrders(role) : httpJson(liveOriginOrThrow(), '/staff/orders');
  },

  validateScan(orderId: string, stickerCode: string): Promise<ScanValidationResponse> {
    return isMock()
      ? mockBackend.validateScan(orderId, stickerCode)
      : httpJson(liveOriginOrThrow(), '/staff/scan/validate', {
          method: 'POST',
          body: JSON.stringify({ orderId, stickerCode }),
        });
  },

  confirmPack(orderId: string, stickerCode: string): Promise<{ packed: boolean; orderId: string }> {
    return isMock()
      ? mockBackend.confirmPack(orderId, stickerCode)
      : httpJson(liveOriginOrThrow(), '/staff/pack', {
          method: 'POST',
          body: JSON.stringify({ orderId, stickerCode }),
        });
  },

  requestExport(type: ExportJob['type']): Promise<ExportJob> {
    return isMock()
      ? mockBackend.requestExport(type)
      : httpJson(liveOriginOrThrow(), '/staff/exports', { method: 'POST', body: JSON.stringify({ type }) });
  },

  getAuditLogs(): Promise<AuditLogEntry[]> {
    return isMock() ? mockBackend.getAuditLogs() : httpJson(liveOriginOrThrow(), '/staff/audit');
  },

  updateStorePhase(phase: StorePhase, queueEnabled: boolean): Promise<void> {
    return isMock()
      ? mockBackend.updatePhase(phase, queueEnabled)
      : httpJson(liveOriginOrThrow(), '/staff/settings', {
          method: 'PATCH',
          body: JSON.stringify({ phase, queueEnabled }),
        });
  },
};
