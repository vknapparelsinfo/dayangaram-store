export type ProductSlug = 'fan-tee' | 'limited-edition';
export type LegacyProductKey = 'fan' | 'limited';
export type SizeCode = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export interface Money {
  currency: 'INR';
  amountPaise: number;
}

export interface CartLine {
  productId: ProductSlug;
  size: SizeCode;
  quantity: number;
}

export interface Quote {
  quoteId: string;
  lines: CartLine[];
  total: Money;
  gstIncluded: Money;
  expiresAt: string;
  settingsVersion: string;
  invalidLines?: Array<{ productId: ProductSlug; size: SizeCode; reason: string }>;
}

export type PaymentState =
  | 'awaiting_payment'
  | 'verifying'
  | 'paid'
  | 'failed'
  | 'expired'
  | 'refund_pending'
  | 'refunded';

export type FulfillmentState =
  | 'pending_payment'
  | 'paid'
  | 'printing'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type StorePhase =
  | 'COMING_SOON'
  | 'OPEN'
  | 'PRODUCT_SOLD_OUT'
  | 'CLOSED'
  | 'ALL_SOLD_OUT'
  | 'UNKNOWN';

export interface ApiError {
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
  requestId?: string;
  retryAfterSeconds?: number;
  status?: number;
}

export interface ProductMeta {
  id: ProductSlug;
  legacyKey: LegacyProductKey;
  name: string;
  pricePaise: number;
  cap: number;
  perPhoneLimit: number | null;
  royaltyPercent: number;
  color: string;
  material: string;
  description: string;
  sizes: SizeCode[];
  extras: string[];
  images: string[];
}

export interface PublicSettings {
  dropId: string;
  settingsVersion: string;
  brandName: string;
  gstPercent: number;
  openAt: string | null;
  closeAt: string | null;
  serverTime: string;
  queueEnabled: boolean;
  products: Record<ProductSlug, ProductMeta>;
  policies: Record<'terms' | 'refund' | 'shipping' | 'privacy' | 'contact', { title: string; body: string }>;
}

export interface ProductStockInfo {
  productId: ProductSlug;
  available: number;
  cap: number;
  soldOut: boolean;
}

export interface PublicStock {
  phase: StorePhase;
  asOf: string;
  products: Record<ProductSlug, ProductStockInfo>;
}

export interface QueueJoinResponse {
  ticket: string;
  position: number;
  retryAfterSeconds: number;
  admitted: boolean;
  admissionPass?: string;
  expiresAt?: string;
}

export interface QueueStatusResponse {
  status: 'waiting' | 'admitted' | 'expired';
  position: number;
  retryAfterSeconds: number;
  admissionPass?: string;
  expiresAt?: string;
}

export interface DeliveryDetails {
  name: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pin: string;
}

export interface CreateOrderRequest {
  quoteId: string;
  delivery: DeliveryDetails;
  admissionPass?: string;
  turnstileToken: string;
  idempotencyKey: string;
}

export interface CreateOrderResponse {
  orderId: string;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amount: Money;
  holdExpiresAt: string;
  orderAccessProof: string;
}

export interface PaymentStatusResponse {
  orderId: string;
  paymentState: PaymentState;
  retryEligible: boolean;
  retryAfterSeconds?: number;
  serial?: string | null;
  certificateCode?: string | null;
  message?: string;
}

export interface OrderLookupResponse {
  orderId: string;
  orderAccessProof: string;
  createdAt: string;
  paymentState: PaymentState;
  fulfillmentState: FulfillmentState;
}

export interface OrderDetailResponse {
  orderId: string;
  createdAt: string;
  paymentState: PaymentState;
  fulfillmentState: FulfillmentState;
  lines: Array<{
    productId: ProductSlug;
    name: string;
    color: string;
    size: SizeCode;
    quantity: number;
    unitPrice: Money;
    lineTotal: Money;
  }>;
  total: Money;
  gstIncluded: Money;
  serial?: string | null;
  certificateCode?: string | null;
  trackingUrl?: string | null;
  awbNumber?: string | null;
  courierName?: string | null;
  invoiceStatus: 'pending_dispatch' | 'queued' | 'issued' | 'not_applicable';
  refundNote?: string | null;
}

export type CertificateStatus = 'genuine' | 'invalid' | 'unsold';

export interface CertificateVerifyResponse {
  status: CertificateStatus;
  displayNumber?: string;
  ownerInitials?: string;
  registeredDate?: string;
  message: string;
}

// Staff & Auth types
export type StaffRole = 'admin' | 'operations' | 'finance' | 'film' | 'factory';

export interface StaffProfile {
  userId: string;
  email: string;
  name: string;
  role: StaffRole;
  mfaRequired: boolean;
  mfaVerified: boolean;
  mfaEnrolled: boolean;
}

export interface StaffOverview {
  asOf: string;
  role: StaffRole;
  siteHealth: 'healthy' | 'degraded';
  liveTraffic: number;
  paymentSuccessRate: number;
  totalOrders: number;
  paidOrders: number;
  dispatchedOrders: number;
  invoicedOrders: number;
  packedOrders: number;
  fanSold: number;
  fanCap: number;
  limitedSold: number;
  limitedCap: number;
  grossRevenuePaise: number;
  royaltyPaise?: number;
  tdsPaise?: number;
  dailyTargetPieces?: number;
  printedTodayPieces?: number;
  packedTodayPieces?: number;
  sizeBreakdown: Array<{ size: SizeCode; fanQty: number; limitedQty: number }>;
  dailyTrend: Array<{ date: string; pieces: number; orders: number }>;
  cityBreakdown?: Array<{ city: string; pieces: number }>;
}

export interface StaffOrderRow {
  lines?: CartLine[];
  orderId: string;
  createdAt: string;
  paymentState: PaymentState;
  fulfillmentState: FulfillmentState;
  itemsSummary: string;
  totalPaise: number;
  serial?: string | null;
  city: string;
  customerName?: string;
  mobileMasked?: string;
  awbNumber?: string | null;
  packed: boolean;
}

export interface ScanValidationResponse {
  valid: boolean;
  orderId: string;
  stickerCode: string;
  serial?: string;
  size?: SizeCode;
  alreadyPacked?: boolean;
  message: string;
}

export interface ExportJob {
  jobId: string;
  type: 'zoho_invoice' | 'courier_labels' | 'qr_batch' | 'factory_daily' | 'royalty_statement';
  status: 'queued' | 'running' | 'ready' | 'failed';
  createdAt: string;
  downloadUrl?: string;
}

export interface AuditLogEntry {
  id: string;
  at: string;
  actor: string;
  role: StaffRole;
  action: string;
  target: string;
  detail: string;
}
