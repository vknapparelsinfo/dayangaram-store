import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';
import { ENV, formatIstDateTime, formatMoney } from '../../config';
import { usePageMeta } from '../../hooks/usePageMeta';
import type { OrderDetailResponse } from '../../types/domain';
import { useCartStore, useOrderAccessProof } from '../cart/cartStore';

const STEPS: Array<{ key: OrderDetailResponse['fulfillmentState']; label: string }> = [
  { key: 'paid', label: 'Paid' },
  { key: 'printing', label: 'Printing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

function courierLink(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

const OrderSummaryCard: React.FC<{ order: OrderDetailResponse }> = ({ order }) => {
  const trackingUrl = courierLink(order.trackingUrl);
  const stepIndex = STEPS.findIndex((s) => s.key === order.fulfillmentState);

  return (
    <>
      <h3>{order.orderId}</h3>
      <p>
        Placed {formatIstDateTime(order.createdAt)} · Payment: <strong>{order.paymentState}</strong>
      </p>

      <div className="status" aria-label="Order progress">
        {STEPS.map((s, idx) => (
          <span
            key={s.key}
            style={{
              fontWeight: idx <= stepIndex ? 700 : 400,
              opacity: idx <= stepIndex ? 1 : 0.45,
            }}
          >
            {s.label}
          </span>
        ))}
      </div>

      {order.serial && (
        <p>
          Limited Edition No. <strong>{order.serial}</strong>
          {order.certificateCode && (
            <>
              {' '}
              ·{' '}
              <Link to={`/verify/${encodeURIComponent(order.certificateCode)}`} className="under">
                View certificate
              </Link>
            </>
          )}
        </p>
      )}

      {order.trackingUrl && (
        <p>
          Courier: <strong>{order.courierName ?? 'Assigned'}</strong> · AWB{' '}
          <strong>{order.awbNumber}</strong> ·{' '}
          {trackingUrl && <a href={trackingUrl} target="_blank" rel="noopener noreferrer" className="under">
            Track shipment ↗
          </a>}
        </p>
      )}

      <p className="note">
        GST Invoice (Tresora):{' '}
        <strong>
          {order.invoiceStatus === 'issued'
            ? 'Issued'
            : order.invoiceStatus === 'queued'
            ? 'Queued after dispatch'
            : 'Issued after dispatch'}
        </strong>
      </p>

      {order.refundNote && (
        <div className="dg-alert" role="status">
          {order.refundNote}
        </div>
      )}

      <div style={{ marginTop: '1rem' }}>
        {order.lines.map((l) => (
          <div className="item" key={`${l.productId}-${l.size}`}>
            <div>
              <strong>{l.name}</strong>
              <small>
                {l.color} · {l.size} · Qty {l.quantity}
              </small>
            </div>
            <div>
              <b>{formatMoney(l.lineTotal)}</b>
            </div>
          </div>
        ))}
        <div className="line">
          <span>Delivery</span> Free
        </div>
        <div className="line">
          <span>Included GST</span>
          {formatMoney(order.gstIncluded)}
        </div>
        <div className="line price">
          Total <b>{formatMoney(order.total)}</b>
        </div>
      </div>
    </>
  );
};

export const ConfirmationPage: React.FC = () => {
  const { orderId = '' } = useParams();
  usePageMeta({
    title: 'Order Confirmation — Dayangaram',
    description: 'Your Dayangaram pre-booking order confirmation.',
    path: `/confirmation/${encodeURIComponent(orderId)}`,
    noIndex: true,
  });
  const accessProof = useOrderAccessProof(orderId);
  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const [status, setStatus] = useState<'loading' | 'confirmed' | 'pending' | 'unavailable'>('loading');
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setOrder(null);
    setMessage('');
    api
      .getOrderDetail(orderId, accessProof)
      .then((res) => {
        if (!active) return;
        if (res.orderId !== orderId) throw new Error('Order mismatch');
        setOrder(res);
        if (res.paymentState === 'paid') {
          setStatus('confirmed');
        } else {
          setStatus('pending');
          setMessage(
            res.paymentState === 'refund_pending' || res.paymentState === 'refunded'
              ? 'This payment arrived after the hold expired, and a refund is being processed by Tresora.'
              : 'Your payment is not confirmed yet. Check the latest status on your order page.'
          );
        }
      })
      .catch(() => {
        if (!active) return;
        setStatus('unavailable');
        setMessage(
          ENV.apiMode === 'live' && !accessProof
            ? 'For your privacy, order details clear after a page refresh. Enter your Order ID and mobile number on Track Order to view them again.'
            : 'We could not load this order. Verify it using your Order ID and mobile number.'
        );
      });
    return () => {
      active = false;
    };
  }, [orderId, accessProof]);

  const heading =
    status === 'confirmed'
      ? 'Order confirmed'
      : status === 'pending'
      ? 'Payment not confirmed yet'
      : status === 'unavailable'
      ? 'Order unavailable'
      : 'Checking your order…';

  return (
    <section className="page paper">
      <div className="content">
        <h1>{heading}</h1>
        {status === 'loading' && <p>Confirming payment and order details…</p>}
        {status === 'unavailable' && (
          <>
            <p>{message}</p>
            <div className="buyActions" style={{ marginTop: '1rem' }}>
              <Link to="/track" className="cta dark">
                Track order
              </Link>
              <Link to="/drop" className="cta outline">
                Back to store
              </Link>
            </div>
          </>
        )}
        {status === 'pending' && order && (
          <>
            <div className="dg-alert" role="status">
              {message}
            </div>
            <OrderSummaryCard order={order} />
            <div className="buyActions" style={{ marginTop: '1.5rem' }}>
              <Link to={`/payment/${encodeURIComponent(order.orderId)}`} className="cta dark">
                Check payment
              </Link>
              <Link to={`/orders/${encodeURIComponent(order.orderId)}`} className="cta outline">
                View order page
              </Link>
            </div>
          </>
        )}
        {status === 'confirmed' && order && (
          <>
            <OrderSummaryCard order={order} />
            <div className="buyActions" style={{ marginTop: '1.5rem' }}>
              <Link to={`/orders/${encodeURIComponent(order.orderId)}`} className="cta dark">
                View order page
              </Link>
              <Link to="/drop" className="cta outline">
                Back to store
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export const TrackOrderPage: React.FC = () => {
  const navigate = useNavigate();
  const setOrderAccessProof = useCartStore((s) => s.setOrderAccessProof);

  usePageMeta({
    title: 'Track Order — Dayangaram',
    description: 'Check the status of your Dayangaram pre-booking order.',
    path: '/track',
    noIndex: true,
  });

  const [orderId, setOrderId] = useState('');
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.lookupOrder(orderId, mobile);
      setOrderAccessProof(res.orderId, res.orderAccessProof);
      navigate(`/orders/${encodeURIComponent(res.orderId)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to find matching order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page paper">
      <div className="content">
        <h1>Track order</h1>
        <p>Enter your Order ID and the 10-digit mobile number used at checkout.</p>
        <form id="tracking" onSubmit={handleSubmit}>
          <label>
            Order ID
            <input
              name="id"
              required
              placeholder="DG-7F3A91C2"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
            />
          </label>
          <label>
            Mobile number
            <input
              name="mobile"
              type="tel"
              inputMode="numeric"
              pattern="[6-9][0-9]{9}"
              required
              placeholder="10 digits"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
            />
          </label>
          {error && (
            <p role="alert" id="error">
              {error}
            </p>
          )}
          <button type="submit" className="cta dark wide" disabled={loading}>
            {loading ? 'Searching…' : 'Find order'}
          </button>
        </form>
        {ENV.apiMode === 'mock' && (
          <p className="note" style={{ marginTop: '1rem' }}>
            Demo lookup: <code>DG-7F3A91C2</code> with mobile <code>9876543210</code>
          </p>
        )}
      </div>
    </section>
  );
};

export const OrderDetailPage: React.FC = () => {
  const { orderId = '' } = useParams();
  usePageMeta({
    title: 'Order Status — Dayangaram',
    description: 'Track the status of your Dayangaram pre-booking order.',
    path: `/orders/${encodeURIComponent(orderId)}`,
    noIndex: true,
  });
  const accessProof = useOrderAccessProof(orderId);
  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setOrder(null);
    setError(null);
    api
      .getOrderDetail(orderId, accessProof)
      .then((res) => {
        if (res.orderId !== orderId) throw new Error('Order mismatch');
        if (active) setOrder(res);
      })
      .catch(() => {
        if (active) setError('Unable to load order. Verify using Order ID + mobile number.');
      });
    return () => { active = false; };
  }, [orderId, accessProof]);

  return (
    <section className="page paper">
      <div className="content">
        <h1>Order status</h1>
        {error ? (
          <>
            <p>{error}</p>
            <Link to="/track" className="cta dark">
              Track order
            </Link>
          </>
        ) : order?.orderId === orderId ? (
          <OrderSummaryCard order={order} />
        ) : (
          <p>Loading order…</p>
        )}
      </div>
    </section>
  );
};
