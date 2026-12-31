import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';
import { ENV, formatIstDateTime, formatMoney } from '../../config';
import { usePageMeta } from '../../hooks/usePageMeta';
import type { PaymentState } from '../../types/domain';
import { useCartStore, useOrderAccessProof } from '../cart/cartStore';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const RAZORPAY_SDK_URL = 'https://checkout.razorpay.com/v1/checkout.js';
let razorpayLoadPromise: Promise<void> | null = null;

function loadRazorpaySdk(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayLoadPromise) {
    razorpayLoadPromise = new Promise<void>((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = RAZORPAY_SDK_URL;
      tag.async = true;
      tag.referrerPolicy = 'no-referrer';
      tag.onload = () => resolve();
      tag.onerror = () => {
        razorpayLoadPromise = null;
        reject(new Error('Unable to load Razorpay Checkout. Check your connection and retry.'));
      };
      document.head.appendChild(tag);
    });
  }
  return razorpayLoadPromise;
}

export const PaymentPage: React.FC = () => {
  const { orderId = '' } = useParams();
  const navigate = useNavigate();
  const orderInit = useCartStore((s) => s.pendingPayment?.orderId === orderId ? s.pendingPayment : null);

  usePageMeta({
    title: 'Payment — Dayangaram',
    description: 'Complete your prepaid Dayangaram order payment.',
    path: `/payment/${encodeURIComponent(orderId)}`,
    noIndex: true,
  });

  const clearCart = useCartStore((s) => s.clearCart);
  const accessProof = useOrderAccessProof(orderId);
  const needsLookup = ENV.apiMode === 'live' && !accessProof;

  const [paymentState, setPaymentState] = useState<PaymentState>('awaiting_payment');
  const [message, setMessage] = useState<string>('Complete your payment within the 5-minute stock hold.');
  const [retryEligible, setRetryEligible] = useState(true);
  const [polling, setPolling] = useState(false);
  const [openingCheckout, setOpeningCheckout] = useState(false);

  const checkStatus = useCallback(async () => {
    if (needsLookup) return;
    setPolling(true);
    try {
      const res = await api.getPaymentStatus(orderId, accessProof);
      if (ENV.apiMode === 'live' && useCartStore.getState().orderAccessProofs[orderId] !== accessProof) return;
      if (res.orderId !== orderId) {
        setPaymentState('awaiting_payment');
        setRetryEligible(false);
        setMessage('We could not match this payment to your order. Please check Track order.');
        return;
      }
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
  }, [orderId, accessProof, clearCart, navigate, needsLookup]);

  useEffect(() => {
    if (paymentState !== 'verifying' || needsLookup) return;
    const interval = setInterval(() => {
      void checkStatus();
    }, 2000);
    return () => clearInterval(interval);
  }, [paymentState, checkStatus, needsLookup]);

  if (needsLookup) {
    return (
      <section className="page paper">
        <div className="content">
          <h1>Check your payment</h1>
          <p>Your payment session has ended. Check order {orderId} before making another payment.</p>
          <Link to="/track" className="cta dark">Track order</Link>
        </div>
      </section>
    );
  }

  const openRazorpay = async () => {
    if (ENV.apiMode !== 'live') {
      setMessage('Select a sandbox outcome below to verify server-confirmed payment handling.');
      return;
    }
    if (!orderInit) {
      setMessage('Payment session details are unavailable after refresh. Check payment status or restart from your bag.');
      return;
    }
    const key = orderInit.razorpayKeyId || ENV.razorpayKeyId;
    if (!key) {
      setMessage('Payment gateway key is not configured. Please contact support.');
      return;
    }
    setOpeningCheckout(true);
    try {
      await loadRazorpaySdk();
      if (useCartStore.getState().pendingPayment !== orderInit) return;
      if (!window.Razorpay) {
        throw new Error('Payment checkout failed to initialize. Please retry.');
      }
      const rzp = new window.Razorpay({
        key,
        amount: orderInit.amount.amountPaise,
        currency: 'INR',
        name: 'Dayangaram · Tresora',
        description: `Order ${orderId}`,
        order_id: orderInit.razorpayOrderId,
        // Never treat client callback as proof of payment — always verify with server.
        handler: () => {
          setPaymentState('verifying');
          setMessage('Verifying payment with server…');
          void checkStatus();
        },
        modal: {
          ondismiss: () => {
            setMessage('Payment window closed. Checking the latest status with our server…');
            void checkStatus();
          },
        },
      });
      rzp.open();
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : 'Unable to open Razorpay Checkout. Please retry.'
      );
    } finally {
      setOpeningCheckout(false);
    }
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
          {retryEligible && (orderInit || ENV.apiMode === 'mock') && (
            <button
              type="button"
              className="cta dark"
              onClick={() => void openRazorpay()}
              disabled={openingCheckout}
            >
              {openingCheckout ? 'Opening checkout…' : 'Pay with Razorpay'}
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
