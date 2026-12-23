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
import { httpJson } from './api/client';
import { mockBackend } from './api/mockServer';

export const isMock = () => ENV.apiMode !== 'live' || !ENV.apiOrigin;

export const api = {
  // Public storefront endpoints (Page 19)
  getPublicSettings(): Promise<PublicSettings> {
    return isMock() ? mockBackend.getPublicSettings() : httpJson(ENV.apiOrigin, '/public/settings');
  },

  getPublicStock(): Promise<PublicStock> {
    return isMock() ? mockBackend.getPublicStock() : httpJson(ENV.apiOrigin, '/public/stock');
  },

  createQuote(lines: CartLine[]): Promise<Quote> {
    return isMock()
      ? mockBackend.createQuote(lines)
      : httpJson(ENV.apiOrigin, '/checkout/quote', { method: 'POST', body: JSON.stringify({ lines }) });
  },

  joinQueue(turnstileToken: string): Promise<QueueJoinResponse> {
    return isMock()
      ? mockBackend.joinQueue()
      : httpJson(ENV.apiOrigin, '/queue/join', { method: 'POST', body: JSON.stringify({ turnstileToken }) });
  },

  getQueueStatus(ticket: string): Promise<QueueStatusResponse> {
    return isMock()
      ? mockBackend.getQueueStatus(ticket)
      : httpJson(ENV.apiOrigin, `/queue/status?ticket=${encodeURIComponent(ticket)}`);
  },

  createOrder(req: CreateOrderRequest): Promise<CreateOrderResponse> {
    return isMock()
      ? mockBackend.createOrder(req)
      : httpJson(ENV.apiOrigin, '/checkout/orders', { method: 'POST', body: JSON.stringify(req) });
  },

  getPaymentStatus(orderId: string, accessProof: string): Promise<PaymentStatusResponse> {
    return isMock()
      ? mockBackend.getPaymentStatus(orderId)
      : httpJson(ENV.apiOrigin, `/orders/${encodeURIComponent(orderId)}/payment`, {
          headers: { 'X-Order-Proof': accessProof },
        });
  },

  simulateMockPayment(orderId: string, outcome: 'paid' | 'failed' | 'late_refund'): Promise<PaymentStatusResponse> {
    return mockBackend.simulatePaymentOutcome(orderId, outcome);
  },

  lookupOrder(orderId: string, mobile: string): Promise<OrderLookupResponse> {
    return isMock()
      ? mockBackend.lookupOrder(orderId, mobile)
      : httpJson(ENV.apiOrigin, '/orders/lookup', {
          method: 'POST',
          body: JSON.stringify({ orderId, mobile }),
        });
  },

  getOrderDetail(orderId: string, accessProof?: string): Promise<OrderDetailResponse> {
    return isMock()
      ? mockBackend.getOrderDetail(orderId)
      : httpJson(ENV.apiOrigin, `/orders/${encodeURIComponent(orderId)}`, {
          headers: accessProof ? { 'X-Order-Proof': accessProof } : undefined,
        });
  },

  verifyCertificate(codeOrSerial: string): Promise<CertificateVerifyResponse> {
    return isMock()
      ? mockBackend.verifyCertificate(codeOrSerial)
      : httpJson(ENV.apiOrigin, '/certificates/verify', {
          method: 'POST',
          body: JSON.stringify({ code: codeOrSerial }),
        });
  },

  // Staff endpoints (Page 20)
  staffRequestOtp(email: string): Promise<{ sent: boolean; roleHint: StaffRole }> {
    return isMock()
      ? mockBackend.staffRequestOtp(email)
      : httpJson(ENV.apiOrigin, '/staff/auth/otp', { method: 'POST', body: JSON.stringify({ email }) });
  },

  staffVerifyOtp(email: string, otp: string): Promise<StaffProfile> {
    return isMock()
      ? mockBackend.staffVerifyOtp(email, otp)
      : httpJson(ENV.apiOrigin, '/staff/auth/verify', { method: 'POST', body: JSON.stringify({ email, otp }) });
  },

  staffVerifyMfa(code: string): Promise<StaffProfile> {
    return isMock()
      ? mockBackend.staffVerifyMfa(code)
      : httpJson(ENV.apiOrigin, '/staff/auth/mfa', { method: 'POST', body: JSON.stringify({ code }) });
  },

  staffMe(): Promise<StaffProfile> {
    return isMock() ? mockBackend.staffMe() : httpJson(ENV.apiOrigin, '/staff/me');
  },

  staffLogout(): Promise<void> {
    return isMock() ? mockBackend.staffLogout() : httpJson(ENV.apiOrigin, '/staff/auth/logout', { method: 'POST' });
  },

  getStaffOverview(role: StaffRole): Promise<StaffOverview> {
    return isMock() ? mockBackend.getStaffOverview(role) : httpJson(ENV.apiOrigin, '/staff/overview');
  },

  getStaffOrders(role: StaffRole): Promise<StaffOrderRow[]> {
    return isMock() ? mockBackend.getStaffOrders(role) : httpJson(ENV.apiOrigin, '/staff/orders');
  },

  validateScan(orderId: string, stickerCode: string): Promise<ScanValidationResponse> {
    return isMock()
      ? mockBackend.validateScan(orderId, stickerCode)
      : httpJson(ENV.apiOrigin, '/staff/scan/validate', {
          method: 'POST',
          body: JSON.stringify({ orderId, stickerCode }),
        });
  },

  confirmPack(orderId: string, stickerCode: string): Promise<{ packed: boolean; orderId: string }> {
    return isMock()
      ? mockBackend.confirmPack(orderId, stickerCode)
      : httpJson(ENV.apiOrigin, '/staff/pack', {
          method: 'POST',
          body: JSON.stringify({ orderId, stickerCode }),
        });
  },

  requestExport(type: ExportJob['type']): Promise<ExportJob> {
    return isMock()
      ? mockBackend.requestExport(type)
      : httpJson(ENV.apiOrigin, '/staff/exports', { method: 'POST', body: JSON.stringify({ type }) });
  },

  getAuditLogs(): Promise<AuditLogEntry[]> {
    return isMock() ? mockBackend.getAuditLogs() : httpJson(ENV.apiOrigin, '/staff/audit');
  },

  updateStorePhase(phase: StorePhase, queueEnabled: boolean): Promise<void> {
    return isMock()
      ? mockBackend.updatePhase(phase, queueEnabled)
      : httpJson(ENV.apiOrigin, '/staff/settings', {
          method: 'PATCH',
          body: JSON.stringify({ phase, queueEnabled }),
        });
  },
};
