import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';
import { ENV, formatIstDateTime, formatMoney } from '../../config';
import type { CreateOrderResponse, PaymentState } from '../../types/domain';
import { useCartStore } from '../cart/cartStore';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export const PaymentPage: React.FC = () => {
  const { orderId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const orderInit = (location.state as { orderInit?: CreateOrderResponse } | null)?.orderInit;

  const clearCart = useCartStore((s) => s.clearCart);
  const accessProof = useCartStore((s) => s.orderAccessProofs[orderId] ?? orderInit?.orderAccessProof ?? '');

  const [paymentState, setPaymentState] = useState<PaymentState>('awaiting_payment');
  const [message, setMessage] = useState<string>('Complete your payment within the 5-minute stock hold.');
  const [retryEligible, setRetryEligible] = useState(true);
  const [polling, setPolling] = useState(false);

  const checkStatus = useCallback(async () => {
    setPolling(true);
    try {
      const res = await api.getPaymentStatus(orderId, accessProof);
      setPaymentState(res.paymentState);
      setRetryEligible(res.retryEligible);
      if (res.message) setMessage(res.message);
      if (res.paymentState === 'paid') {
        clearCart();
        navigate(`/confirmation/${encodeURIComponent(orderId)}`, { replace: true });
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to check payment status.');
    } finally {
      setPolling(false);
    }
  }, [orderId, accessProof, clearCart, navigate]);

  useEffect(() => {
    if (paymentState !== 'verifying') return;
    const interval = setInterval(() => {
      void checkStatus();
    }, 2000);
    return () => clearInterval(interval);
  }, [paymentState, checkStatus]);

  const openRazorpay = () => {
    if (ENV.apiMode === 'live' && window.Razorpay && orderInit) {
      const rzp = new window.Razorpay({
        key: orderInit.razorpayKeyId || ENV.razorpayKeyId,
        amount: orderInit.amount.amountPaise,
        currency: 'INR',
        name: 'Dayangaram · Tresora',
        description: `Order ${orderId}`,
        order_id: orderInit.razorpayOrderId,
        handler: () => {
          setPaymentState('verifying');
          setMessage('Verifying payment with server…');
        },
        modal: {
          ondismiss: () => {
            void checkStatus();
          },
        },
      });
      rzp.open();
      return;
    }
    setMessage('Select a sandbox outcome below to verify server-confirmed payment handling.');
  };

  const handleMockOutcome = async (outcome: 'paid' | 'failed' | 'late_refund') => {
    setPaymentState('verifying');
    setMessage('Verifying payment…');
    try {
      const res = await api.simulateMockPayment(orderId, outcome);
      setPaymentState(res.paymentState);
      setRetryEligible(res.retryEligible);
      if (res.message) setMessage(res.message);
      if (res.paymentState === 'paid') {
        clearCart();
        navigate(`/confirmation/${encodeURIComponent(orderId)}`, { replace: true });
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  return (
    <section className="page paper">
      <div className="content">
        <h1>Payment</h1>
        <p>
          Order <strong>{orderId}</strong> · State: <strong>{paymentState.replace('_', ' ')}</strong>
        </p>

        {orderInit && (
          <p className="note">
            Amount: <strong>{formatMoney(orderInit.amount)}</strong> · Stock hold expires{' '}
            {formatIstDateTime(orderInit.holdExpiresAt)}
          </p>
        )}

        <div className="dg-alert" role="status">
          {message}
        </div>

        <div className="buyActions" style={{ marginTop: '1.25rem' }}>
          {retryEligible && (
            <button type="button" className="cta dark" onClick={openRazorpay}>
              Pay with Razorpay
            </button>
          )}
          <button type="button" className="cta outline" onClick={checkStatus} disabled={polling}>
            {polling ? 'Checking…' : 'Check payment status'}
          </button>
        </div>

        {ENV.apiMode !== 'live' && (
          <div className="dg-sandbox-panel">
            <h3>Sandbox Payment Simulator (Mock API Mode)</h3>
            <p>
              In live mode this opens Razorpay Checkout. Here you can test every server-verified payment transition:
            </p>
            <div className="buyActions">
              <button
                type="button"
                className="cta dark"
                onClick={() => handleMockOutcome('paid')}
              >
                Simulate Paid &amp; Verify
              </button>
              <button
                type="button"
                className="cta outline"
                onClick={() => handleMockOutcome('failed')}
              >
                Simulate Failed
              </button>
              <button
                type="button"
                className="cta outline"
                onClick={() => handleMockOutcome('late_refund')}
              >
                Simulate Late Payment Refund
              </button>
            </div>
          </div>
        )}

        <p style={{ marginTop: '1.5rem' }}>
          <Link to="/track" className="under">
            Track order later
          </Link>
        </p>
      </div>
    </section>
  );
};
