import { DEFAULT_PRODUCTS, formatSerial } from '../config';
import type {
  AuditLogEntry,
  CartLine,
  CertificateVerifyResponse,
  CreateOrderRequest,
  CreateOrderResponse,
  ExportJob,
  OrderDetailResponse,
  OrderLookupResponse,
  PaymentState,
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
} from '../types/domain';
import { ApiRequestError } from './client';

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));
const MOCK_ORDERS_STORAGE_KEY = 'dg.mock.orders.v1';

interface MockOrderRecord {
  orderId: string;
  razorpayOrderId: string;
  mobile: string;
  customerName: string;
  city: string;
  state: string;
  pin: string;
  createdAt: string;
  holdExpiresAt: string;
  paymentState: PaymentState;
  fulfillmentState: OrderDetailResponse['fulfillmentState'];
  lines: CartLine[];
  totalPaise: number;
  gstPaise: number;
  serial?: string | null;
  certificateCode?: string | null;
  stickerCode?: string | null;
  ownerInitials?: string | null;
  trackingUrl?: string | null;
  awbNumber?: string | null;
  courierName?: string | null;
  invoiceStatus: OrderDetailResponse['invoiceStatus'];
  packed: boolean;
  accessProof: string;
}

interface PersistedMockOrderSnapshot {
  orderId: string;
  createdAt: string;
  holdExpiresAt: string;
  paymentState: PaymentState;
  fulfillmentState: OrderDetailResponse['fulfillmentState'];
  lines: CartLine[];
  totalPaise: number;
  gstPaise: number;
  serial?: string | null;
  certificateCode?: string | null;
  trackingUrl?: string | null;
  awbNumber?: string | null;
  courierName?: string | null;
  invoiceStatus: OrderDetailResponse['invoiceStatus'];
  packed: boolean;
}

class MockStoreBackend {
  private settingsVersion = 'v1.0.0';
  private phase: StorePhase = 'OPEN';
  private gstPercent = 5;
  private openAt: string | null = null;
  private closeAt: string | null = null;
  private queueEnabled = false;
  private fanSold = 1248;
  private limitedSold = 184;
  private nextSerial = 185;
  private idempotencyMap = new Map<string, CreateOrderResponse>();
  private quotes = new Map<string, Quote>();
  private queueTickets = new Map<string, { polls: number; expiresAt: number }>();
  private orders = new Map<string, MockOrderRecord>();
  private auditLogs: AuditLogEntry[] = [
    {
      id: 'AUD-1001',
      at: new Date(Date.now() - 3600_000).toISOString(),
      actor: 'admin@dayangaram.in',
      role: 'admin',
      action: 'SETTINGS_PUBLISHED',
      target: 'drop-2026',
      detail: 'Published drop settings v1.0.0',
    },
    {
      id: 'AUD-1002',
      at: new Date(Date.now() - 1800_000).toISOString(),
      actor: 'ops@dayangaram.in',
      role: 'operations',
      action: 'AWB_BATCH_IMPORTED',
      target: 'BATCH-01',
      detail: 'Imported 24 courier AWB records',
    },
  ];
  private staffSession: StaffProfile | null = null;

  constructor() {
    // Seed a few realistic orders for staff dashboards, tracking, and certificate verification
    const seed1: MockOrderRecord = {
      orderId: 'DG-7F3A91C2',
      razorpayOrderId: 'order_Mock7F3A91C2',
      mobile: '9876543210',
      customerName: 'Arjun Karthik',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pin: '600001',
      createdAt: new Date(Date.now() - 86_400_000 * 2).toISOString(),
      holdExpiresAt: new Date(Date.now() - 86_400_000 * 2 + 300_000).toISOString(),
      paymentState: 'paid',
      fulfillmentState: 'shipped',
      lines: [
        { productId: 'limited-edition', size: 'L', quantity: 1 },
        { productId: 'fan-tee', size: 'M', quantity: 2 },
      ],
      totalPaise: 189700,
      gstPaise: Math.round((189700 * 5) / 105),
      serial: '0042',
      certificateCode: 'DG-CERT-0042-AK',
      stickerCode: 'HOLO-0042-X9',
      ownerInitials: 'AK',
      trackingUrl: 'https://track.delhivery.example/DLV984210042',
      awbNumber: 'DLV984210042',
      courierName: 'Delhivery',
      invoiceStatus: 'issued',
      packed: true,
      accessProof: 'proof-DG-7F3A91C2',
    };
    const seed2: MockOrderRecord = {
      orderId: 'DG-8B12E4D0',
      razorpayOrderId: 'order_Mock8B12E4D0',
      mobile: '9840112233',
      customerName: 'Priya Dharshini',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pin: '641001',
      createdAt: new Date(Date.now() - 3600_000 * 5).toISOString(),
      holdExpiresAt: new Date(Date.now() - 3600_000 * 5 + 300_000).toISOString(),
      paymentState: 'paid',
      fulfillmentState: 'printing',
      lines: [{ productId: 'limited-edition', size: 'M', quantity: 1 }],
      totalPaise: 89900,
      gstPaise: Math.round((89900 * 5) / 105),
      serial: '0184',
      certificateCode: 'DG-CERT-0184-PD',
      stickerCode: 'HOLO-0184-M2',
      ownerInitials: 'PD',
      trackingUrl: null,
      awbNumber: null,
      courierName: null,
      invoiceStatus: 'pending_dispatch',
      packed: false,
      accessProof: 'proof-DG-8B12E4D0',
    };
    this.orders.set(seed1.orderId, seed1);
    this.orders.set(seed2.orderId, seed2);
    this.hydrateOrders();
  }

  private hydrateOrders(): void {
    if (typeof sessionStorage === 'undefined') return;
    try {
      const raw = sessionStorage.getItem(MOCK_ORDERS_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as PersistedMockOrderSnapshot[];
      if (!Array.isArray(saved)) return;
      for (const snap of saved) {
        if (snap && typeof snap.orderId === 'string') {
          this.orders.set(snap.orderId, {
            orderId: snap.orderId,
            razorpayOrderId: '',
            mobile: '',
            customerName: '',
            city: '',
            state: '',
            pin: '',
            createdAt: snap.createdAt,
            holdExpiresAt: snap.holdExpiresAt,
            paymentState: snap.paymentState,
            fulfillmentState: snap.fulfillmentState,
            lines: snap.lines,
            totalPaise: snap.totalPaise,
            gstPaise: snap.gstPaise,
            serial: snap.serial,
            certificateCode: snap.certificateCode,
            stickerCode: null,
            ownerInitials: null,
            trackingUrl: snap.trackingUrl,
            awbNumber: snap.awbNumber,
            courierName: snap.courierName,
            invoiceStatus: snap.invoiceStatus,
            packed: snap.packed,
            accessProof: '',
          });
          if (snap.serial) {
            const parsed = Number.parseInt(snap.serial, 10);
            if (Number.isFinite(parsed) && parsed >= this.nextSerial) {
              this.nextSerial = parsed + 1;
            }
          }
        }
      }
    } catch {
      // Ignore corrupt or unavailable sessionStorage in mock mode
    }
  }

  private persistOrders(): void {
    if (typeof sessionStorage === 'undefined') return;
    try {
      // Persist only non-sensitive confirmation display fields — never customer PII or access proofs.
      const snapshots: PersistedMockOrderSnapshot[] = Array.from(this.orders.values())
        .filter((o) => o.orderId !== 'DG-7F3A91C2' && o.orderId !== 'DG-8B12E4D0')
        .map((o) => ({
          orderId: o.orderId,
          createdAt: o.createdAt,
          holdExpiresAt: o.holdExpiresAt,
          paymentState: o.paymentState,
          fulfillmentState: o.fulfillmentState,
          lines: o.lines,
          totalPaise: o.totalPaise,
          gstPaise: o.gstPaise,
          serial: o.serial,
          certificateCode: o.certificateCode,
          trackingUrl: o.trackingUrl,
          awbNumber: o.awbNumber,
          courierName: o.courierName,
          invoiceStatus: o.invoiceStatus,
          packed: o.packed,
        }));
      sessionStorage.setItem(MOCK_ORDERS_STORAGE_KEY, JSON.stringify(snapshots));
    } catch {
      // Ignore storage quota/availability errors in mock mode
    }
  }

  async getPublicSettings(): Promise<PublicSettings> {
    await delay(80);
    return {
      dropId: 'dayangaram-drop-1',
      settingsVersion: this.settingsVersion,
      brandName: 'Dayangaram',
      gstPercent: this.gstPercent,
      openAt: this.openAt,
      closeAt: this.closeAt,
      serverTime: new Date().toISOString(),
      queueEnabled: this.queueEnabled,
      products: DEFAULT_PRODUCTS,
      policies: {
        terms: {
          title: 'Terms & Conditions',
          body: 'Dayangaram official film merchandise is sold by Tresora (seller of record) and fulfilled by VKN Apparels. Pre-bookings are prepaid only. Prices include 5% GST. Provisional dispatch dates are communicated after booking closure.',
        },
        shipping: {
          title: 'Shipping Policy',
          body: 'Free delivery across India on all pre-booked orders. Tees are printed in a single batch after pre-booking closes and dispatched via tracked courier. International shipping and Cash on Delivery are not available.',
        },
        refund: {
          title: 'Refund & Exchange Policy',
          body: 'Pre-booked orders may be cancelled before printing begins or refunded automatically if a late payment occurs after stock exhaustion. Damaged or misprinted tees are exchanged in the same size only.',
        },
        privacy: {
          title: 'Privacy Policy',
          body: 'Personal delivery details (name, mobile, email, address, PIN) are used strictly for order fulfilment, GST invoicing by Tresora, and delivery notifications. Public certificate verification displays only the serial number, owner initials, and registration date.',
        },
        contact: {
          title: 'Contact & Seller Details',
          body: 'Seller of Record (Payments, GST & Invoices): Tresora · Fulfilment Partner: VKN Apparels · Digital Platform: VKN Nextgen Pvt Ltd. For order support, use Track Order with your Order ID and mobile number.',
        },
      },
    };
  }

  async getPublicStock(): Promise<PublicStock> {
    await delay(60);
    const fanAvail = Math.max(0, DEFAULT_PRODUCTS['fan-tee'].cap - this.fanSold);
    const limAvail = Math.max(0, DEFAULT_PRODUCTS['limited-edition'].cap - this.limitedSold);
    let computedPhase: StorePhase = this.phase;
    if (this.phase === 'OPEN') {
      if (fanAvail === 0 && limAvail === 0) computedPhase = 'ALL_SOLD_OUT';
      else if (fanAvail === 0 || limAvail === 0) computedPhase = 'PRODUCT_SOLD_OUT';
    }
    return {
      phase: computedPhase,
      asOf: new Date().toISOString(),
      products: {
        'fan-tee': {
          productId: 'fan-tee',
          available: fanAvail,
          cap: DEFAULT_PRODUCTS['fan-tee'].cap,
          soldOut: fanAvail === 0,
        },
        'limited-edition': {
          productId: 'limited-edition',
          available: limAvail,
          cap: DEFAULT_PRODUCTS['limited-edition'].cap,
          soldOut: limAvail === 0,
        },
      },
    };
  }

  async createQuote(lines: CartLine[]): Promise<Quote> {
    await delay(120);
    if (!lines.length) {
      throw new ApiRequestError({ code: 'EMPTY_CART', message: 'Your bag is empty.', status: 400 });
    }
    const stock = await this.getPublicStock();
    if (stock.phase === 'COMING_SOON' || stock.phase === 'CLOSED' || stock.phase === 'ALL_SOLD_OUT') {
      throw new ApiRequestError({ code: 'STORE_CLOSED', message: 'Pre-booking is currently unavailable.', status: 409 });
    }
    let totalPaise = 0;
    const invalidLines: Quote['invalidLines'] = [];
    for (const line of lines) {
      const meta = DEFAULT_PRODUCTS[line.productId];
      const prodStock = stock.products[line.productId];
      if (!meta || line.quantity <= 0) {
        invalidLines.push({ productId: line.productId, size: line.size, reason: 'Invalid item or quantity' });
        continue;
      }
      if (line.productId === 'limited-edition' && line.quantity > 1) {
        invalidLines.push({ productId: line.productId, size: line.size, reason: 'Maximum 1 Limited Edition per mobile number' });
        continue;
      }
      if (line.quantity > prodStock.available) {
        invalidLines.push({ productId: line.productId, size: line.size, reason: `Only ${prodStock.available} left` });
        continue;
      }
      totalPaise += meta.pricePaise * line.quantity;
    }
    if (invalidLines.length) {
      throw new ApiRequestError({
        code: 'QUOTE_CONFLICT',
        message: invalidLines[0].reason,
        status: 409,
      });
    }
    const gstPaise = Math.round((totalPaise * this.gstPercent) / (100 + this.gstPercent));
    const quote: Quote = {
      quoteId: 'Q-' + Math.random().toString(36).slice(2, 10).toUpperCase(),
      lines,
      total: { currency: 'INR', amountPaise: totalPaise },
      gstIncluded: { currency: 'INR', amountPaise: gstPaise },
      expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
      settingsVersion: this.settingsVersion,
    };
    this.quotes.set(quote.quoteId, quote);
    return quote;
  }

  async joinQueue(): Promise<QueueJoinResponse> {
    await delay(120);
    if (!this.queueEnabled) {
      return {
        ticket: 'QT-BYPASS',
        position: 0,
        retryAfterSeconds: 2,
        admitted: true,
        admissionPass: 'PASS-' + Date.now(),
        expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
      };
    }
    const ticket = 'QT-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    this.queueTickets.set(ticket, { polls: 0, expiresAt: Date.now() + 15 * 60_000 });
    return {
      ticket,
      position: 3,
      retryAfterSeconds: 2,
      admitted: false,
    };
  }

  async getQueueStatus(ticket: string): Promise<QueueStatusResponse> {
    await delay(120);
    const entry = this.queueTickets.get(ticket);
    if (!entry || Date.now() > entry.expiresAt) {
      return { status: 'expired', position: 0, retryAfterSeconds: 2 };
    }
    entry.polls += 1;
    const pos = Math.max(0, 3 - entry.polls);
    if (pos === 0) {
      return {
        status: 'admitted',
        position: 0,
        retryAfterSeconds: 2,
        admissionPass: 'PASS-' + ticket,
        expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
      };
    }
    return { status: 'waiting', position: pos, retryAfterSeconds: 2 };
  }

  async createOrder(req: CreateOrderRequest): Promise<CreateOrderResponse> {
    await delay(200);
    const existing = this.idempotencyMap.get(req.idempotencyKey);
    if (existing) return existing;

    const quote = this.quotes.get(req.quoteId);
    if (!quote || Date.parse(quote.expiresAt) < Date.now()) {
      throw new ApiRequestError({
        code: 'STALE_QUOTE',
        message: 'Your quote expired. Please review updated stock and total.',
        status: 409,
      });
    }
    const hasLimited = quote.lines.some((l) => l.productId === 'limited-edition');
    if (hasLimited) {
      for (const ord of this.orders.values()) {
        if (ord.mobile === req.delivery.mobile && ord.paymentState === 'paid' && ord.serial) {
          throw new ApiRequestError({
            code: 'LIMITED_LIMIT_EXCEEDED',
            message: 'This mobile number already has a Limited Edition order.',
            fieldErrors: { mobile: 'Only one Limited Edition tee is allowed per mobile number.' },
            status: 422,
          });
        }
      }
    }

    const orderId = 'DG-' + Math.random().toString(36).slice(2, 10).toUpperCase();
    const holdExpiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
    const accessProof = 'proof-' + orderId;
    const initials = req.delivery.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? '')
      .join('');

    const record: MockOrderRecord = {
      orderId,
      razorpayOrderId: 'order_Mock' + orderId.slice(3),
      mobile: req.delivery.mobile,
      customerName: req.delivery.name,
      city: req.delivery.city,
      state: req.delivery.state,
      pin: req.delivery.pin,
      createdAt: new Date().toISOString(),
      holdExpiresAt,
      paymentState: 'awaiting_payment',
      fulfillmentState: 'pending_payment',
      lines: quote.lines,
      totalPaise: quote.total.amountPaise,
      gstPaise: quote.gstIncluded.amountPaise,
      ownerInitials: initials,
      invoiceStatus: 'pending_dispatch',
      packed: false,
      accessProof,
    };
    this.orders.set(orderId, record);
    this.persistOrders();

    const response: CreateOrderResponse = {
      orderId,
      razorpayOrderId: record.razorpayOrderId,
      razorpayKeyId: 'rzp_test_dayangaram',
      amount: quote.total,
      holdExpiresAt,
      orderAccessProof: accessProof,
    };
    this.idempotencyMap.set(req.idempotencyKey, response);
    return response;
  }

  async simulatePaymentOutcome(orderId: string, outcome: 'paid' | 'failed' | 'late_refund'): Promise<PaymentStatusResponse> {
    await delay(250);
    const ord = this.orders.get(orderId);
    if (!ord) {
      throw new ApiRequestError({ code: 'NOT_FOUND', message: 'Order not found.', status: 404 });
    }
    if (outcome === 'failed') {
      ord.paymentState = 'failed';
      this.persistOrders();
      return {
        orderId,
        paymentState: 'failed',
        retryEligible: true,
        message: 'Payment was declined or cancelled. You can retry while your hold is active.',
      };
    }
    if (outcome === 'late_refund') {
      ord.paymentState = 'refund_pending';
      ord.fulfillmentState = 'refunded';
      this.persistOrders();
      return {
        orderId,
        paymentState: 'refund_pending',
        retryEligible: false,
        message: 'Payment arrived after stock hold expired. Automatic refund initiated by Tresora.',
      };
    }
    if (ord.paymentState !== 'paid') {
      ord.paymentState = 'paid';
      ord.fulfillmentState = 'paid';
      for (const l of ord.lines) {
        if (l.productId === 'fan-tee') this.fanSold += l.quantity;
        if (l.productId === 'limited-edition') {
          this.limitedSold += l.quantity;
          ord.serial = formatSerial(this.nextSerial++);
          ord.certificateCode = `DG-CERT-${ord.serial}-${ord.ownerInitials || 'DG'}`;
          ord.stickerCode = `HOLO-${ord.serial}-V1`;
        }
      }
      this.persistOrders();
    }
    return {
      orderId,
      paymentState: 'paid',
      retryEligible: false,
      serial: ord.serial,
      certificateCode: ord.certificateCode,
    };
  }

  async getPaymentStatus(orderId: string): Promise<PaymentStatusResponse> {
    await delay(120);
    const ord = this.orders.get(orderId);
    if (!ord) {
      throw new ApiRequestError({ code: 'NOT_FOUND', message: 'Order not found.', status: 404 });
    }
    return {
      orderId: ord.orderId,
      paymentState: ord.paymentState,
      retryEligible: ord.paymentState === 'awaiting_payment' || ord.paymentState === 'failed',
      retryAfterSeconds: 2,
      serial: ord.serial,
      certificateCode: ord.certificateCode,
    };
  }

  async lookupOrder(orderId: string, mobile: string): Promise<OrderLookupResponse> {
    await delay(160);
    const ord = this.orders.get(orderId.trim().toUpperCase());
    if (!ord || !ord.mobile || ord.mobile !== mobile.trim()) {
      throw new ApiRequestError({
        code: 'NOT_FOUND',
        message: 'No matching order was found for that Order ID and mobile number.',
        status: 404,
      });
    }
    return {
      orderId: ord.orderId,
      orderAccessProof: ord.accessProof,
      createdAt: ord.createdAt,
      paymentState: ord.paymentState,
      fulfillmentState: ord.fulfillmentState,
    };
  }

  async getOrderDetail(orderId: string): Promise<OrderDetailResponse> {
    await delay(120);
    const ord = this.orders.get(orderId);
    if (!ord) {
      throw new ApiRequestError({ code: 'NOT_FOUND', message: 'Order not found.', status: 404 });
    }
    return {
      orderId: ord.orderId,
      createdAt: ord.createdAt,
      paymentState: ord.paymentState,
      fulfillmentState: ord.fulfillmentState,
      lines: ord.lines.map((l) => {
        const meta = DEFAULT_PRODUCTS[l.productId];
        return {
          productId: l.productId,
          name: meta.name,
          color: meta.color,
          size: l.size,
          quantity: l.quantity,
          unitPrice: { currency: 'INR', amountPaise: meta.pricePaise },
          lineTotal: { currency: 'INR', amountPaise: meta.pricePaise * l.quantity },
        };
      }),
      total: { currency: 'INR', amountPaise: ord.totalPaise },
      gstIncluded: { currency: 'INR', amountPaise: ord.gstPaise },
      serial: ord.serial,
      certificateCode: ord.certificateCode,
      trackingUrl: ord.trackingUrl,
      awbNumber: ord.awbNumber,
      courierName: ord.courierName,
      invoiceStatus: ord.invoiceStatus,
      refundNote:
        ord.paymentState === 'refund_pending' || ord.paymentState === 'refunded'
          ? 'Refund processed by Tresora to your original payment method.'
          : null,
    };
  }

  async verifyCertificate(codeOrSerial: string): Promise<CertificateVerifyResponse> {
    await delay(140);
    const q = codeOrSerial.trim().toUpperCase();
    for (const ord of this.orders.values()) {
      if (ord.paymentState === 'paid' && ord.serial && (ord.certificateCode === q || ord.serial === q)) {
        return {
          status: 'genuine',
          displayNumber: ord.serial,
          ownerInitials: ord.ownerInitials ?? 'DG',
          registeredDate: new Date(ord.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
          message: 'Genuine piece',
        };
      }
    }
    if (/^\d{4}$/.test(q) && Number(q) >= 1 && Number(q) <= 1000) {
      return {
        status: 'unsold',
        displayNumber: q,
        message: "This piece doesn't exist.",
      };
    }
    return {
      status: 'invalid',
      message: 'Invalid certificate',
    };
  }

  // Staff Auth & Dashboards
  private staffRole(email: string): StaffRole {
    const prefix = email.trim().toLowerCase().split('@')[0];
    switch (prefix) {
      case 'admin': return 'admin';
      case 'ops':
      case 'operations': return 'operations';
      case 'finance': return 'finance';
      case 'factory': return 'factory';
      case 'team':
      case 'vj':
      case 'film': return 'film';
      default:
        throw new ApiRequestError({code:'NOT_INVITED',message:'Use one of the listed demo accounts.',status:403});
    }
  }

  async staffRequestOtp(email: string): Promise<{ sent: boolean; roleHint: StaffRole }> {
    await delay(180);
    const role = this.staffRole(email);
    return { sent: true, roleHint: role };
  }

  async staffVerifyOtp(email: string, otp: string): Promise<StaffProfile> {
    await delay(200);
    if (otp.trim().length < 6) {
      throw new ApiRequestError({ code: 'INVALID_OTP', message: 'Invalid verification code.', status: 400 });
    }
    const role = this.staffRole(email);
    const mfaRequired = role === 'admin' || role === 'finance';
    this.staffSession = {
      userId: 'USR-' + role.toUpperCase(),
      email,
      name: role.charAt(0).toUpperCase() + role.slice(1) + ' User',
      role,
      mfaRequired,
      mfaVerified: !mfaRequired,
      mfaEnrolled: true,
    };
    return this.staffSession;
  }

  async staffVerifyMfa(code: string): Promise<StaffProfile> {
    await delay(160);
    if (!this.staffSession) {
      throw new ApiRequestError({ code: 'UNAUTHORIZED', message: 'Please sign in first.', status: 401 });
    }
    if (code.trim().length !== 6) {
      throw new ApiRequestError({ code: 'INVALID_MFA', message: 'Enter a valid 6-digit authenticator code.', status: 400 });
    }
    this.staffSession = { ...this.staffSession, mfaVerified: true };
    return this.staffSession;
  }

  async staffMe(): Promise<StaffProfile> {
    await delay(60);
    if (!this.staffSession) {
      throw new ApiRequestError({ code: 'UNAUTHORIZED', message: 'Not signed in.', status: 401 });
    }
    return this.staffSession;
  }

  async staffLogout(): Promise<void> {
    this.staffSession = null;
  }

  async getStaffOverview(role: StaffRole): Promise<StaffOverview> {
    await delay(120);
    const { mockBreakdowns, withHistory } = await import('./mockStaffHistory');
    const reportRows = withHistory(this.staffRows('film'));
    const breakdown = mockBreakdowns(reportRows);
    const allOrders = Array.from(this.orders.values());
    const paid = reportRows.filter((o) => o.paymentState === 'paid').length;
    const dispatched = allOrders.filter((o) => o.fulfillmentState === 'shipped' || o.fulfillmentState === 'delivered').length + 820;
    const invoiced = allOrders.filter((o) => o.invoiceStatus === 'issued').length + 810;
    const packed = allOrders.filter((o) => o.packed).length + 960;
    const grossPaise = this.fanSold * 49900 + this.limitedSold * 89900;
    const royaltyPaise = Math.round(
      ((this.fanSold * 49900 * 0.15 + this.limitedSold * 89900 * 0.2) / 1.05)
    );
    const showRoyalty = role === 'admin' || role === 'finance' || role === 'film';
    return {
      asOf: new Date().toISOString(),
      role,
      siteHealth: 'healthy',
      liveTraffic: 412,
      paymentSuccessRate: Math.round(1000 * paid / reportRows.length) / 10,
      totalOrders: reportRows.length,
      paidOrders: paid,
      dispatchedOrders: dispatched,
      invoicedOrders: invoiced,
      packedOrders: packed,
      fanSold: this.fanSold,
      fanCap: 14000,
      limitedSold: this.limitedSold,
      limitedCap: 1000,
      grossRevenuePaise: grossPaise,
      royaltyPaise: showRoyalty ? royaltyPaise : undefined,
      tdsPaise: showRoyalty ? Math.round(royaltyPaise * 0.1) : undefined,
      dailyTargetPieces: 1500,
      printedTodayPieces: 1120,
      packedTodayPieces: 960,
      ...breakdown,
      cityBreakdown: role === 'film' || role === 'admin' ? breakdown.cityBreakdown : undefined,
    };
  }

  async getStaffOrders(role: StaffRole): Promise<StaffOrderRow[]> {
    await delay(120);
    if (role === 'admin' || role === 'film') {
      const { withHistory } = await import('./mockStaffHistory');
      return withHistory(this.staffRows(role));
    }
    return this.staffRows(role);
  }

  private staffRows(role: StaffRole): StaffOrderRow[] {
    const includePii = role === 'admin' || role === 'operations' || role === 'finance';
    return Array.from(this.orders.values()).map((o) => ({
      orderId: o.orderId,
      createdAt: o.createdAt,
      paymentState: o.paymentState,
      fulfillmentState: o.fulfillmentState,
      lines: o.lines,
      itemsSummary: o.lines.map((l) => `${l.productId === 'limited-edition' ? 'Limited' : 'Fan'} ${l.size}×${l.quantity}`).join(', '),
      totalPaise: o.totalPaise,
      serial: o.serial,
      city: o.city,
      customerName: includePii ? o.customerName : undefined,
      mobileMasked: includePii ? '••••••' + o.mobile.slice(-4) : undefined,
      awbNumber: o.awbNumber,
      packed: o.packed,
    }));
  }

  async validateScan(orderId: string, stickerCode: string): Promise<ScanValidationResponse> {
    await delay(160);
    const ord = this.orders.get(orderId.trim().toUpperCase());
    if (!ord) {
      return {
        valid: false,
        orderId,
        stickerCode,
        message: 'Order slip not found. Check the order ID.',
      };
    }
    if (ord.packed) {
      return {
        valid: false,
        orderId: ord.orderId,
        stickerCode,
        alreadyPacked: true,
        serial: ord.serial ?? undefined,
        message: `Order ${ord.orderId} is already marked packed.`,
      };
    }
    const expectedSticker = ord.stickerCode ?? `HOLO-${ord.serial ?? '0000'}`;
    if (stickerCode.trim().toUpperCase() !== expectedSticker.toUpperCase()) {
      return {
        valid: false,
        orderId: ord.orderId,
        stickerCode,
        message: `Mismatch: expected ${expectedSticker}, scanned ${stickerCode}. Packing blocked.`,
      };
    }
    return {
      valid: true,
      orderId: ord.orderId,
      stickerCode,
      serial: ord.serial ?? undefined,
      size: ord.lines[0]?.size,
      message: `Match verified for ${ord.orderId} (Serial ${ord.serial ?? 'Fan'}). Ready to pack.`,
    };
  }

  async confirmPack(orderId: string, stickerCode: string): Promise<{ packed: boolean; orderId: string }> {
    const check = await this.validateScan(orderId, stickerCode);
    if (!check.valid) {
      throw new ApiRequestError({ code: 'SCAN_MISMATCH', message: check.message, status: 409 });
    }
    const ord = this.orders.get(orderId.trim().toUpperCase())!;
    ord.packed = true;
    ord.fulfillmentState = 'packed';
    this.auditLogs.unshift({
      id: 'AUD-' + Date.now().toString().slice(-4),
      at: new Date().toISOString(),
      actor: this.staffSession?.email ?? 'factory@dayangaram.in',
      role: this.staffSession?.role ?? 'factory',
      action: 'SCAN_TO_PACK',
      target: ord.orderId,
      detail: `Packed with sticker ${stickerCode}`,
    });
    return { packed: true, orderId: ord.orderId };
  }

  async requestExport(type: ExportJob['type']): Promise<ExportJob> {
    await delay(180);
    return {
      jobId: 'EXP-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
      type,
      status: 'ready',
      createdAt: new Date().toISOString(),
      downloadUrl: '#export-ready',
    };
  }

  async getAuditLogs(): Promise<AuditLogEntry[]> {
    await delay(100);
    return this.auditLogs;
  }

  async updatePhase(phase: StorePhase, queueEnabled: boolean): Promise<void> {
    await delay(120);
    this.phase = phase;
    this.queueEnabled = queueEnabled;
    this.auditLogs.unshift({
      id: 'AUD-' + Date.now().toString().slice(-4),
      at: new Date().toISOString(),
      actor: this.staffSession?.email ?? 'admin@dayangaram.in',
      role: 'admin',
      action: 'PHASE_UPDATED',
      target: 'storefront',
      detail: `Phase=${phase}, queue=${queueEnabled}`,
    });
  }
}

export const mockBackend = new MockStoreBackend();
