import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '../../api';
import { ApiRequestError } from '../../api/client';
import { Button, ButtonLink } from '../../components/ui/Button';
import { EmptyDropCatalog } from '../../components/ui/EmptyDropCatalog';
import { FormField } from '../../components/ui/FormField';
import { AlertBanner } from '../../components/ui/StatusBanner';
import { DEFAULT_PRODUCTS, ENV, formatIstDateTime, formatMoney } from '../../config';
import { ROUTES } from '../../config/navigation';
import { usePublicSettings, usePublicStock } from '../../hooks/useStoreQueries';
import { usePageMeta } from '../../hooks/usePageMeta';
import type { Quote } from '../../types/domain';
import { useCartStore } from '../cart/cartStore';
import { checkoutSchema, type CheckoutFormValues } from './checkoutSchema';
import { TurnstileWidget } from './TurnstileWidget';

function remainingQuoteMs(expiresAt: string) {
  const expires = Date.parse(expiresAt);
  return Number.isFinite(expires) ? Math.max(0, expires - Date.now()) : 0;
}

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const lines = useCartStore((s) => s.lines);
  const admissionPass = useCartStore((s) => s.admissionPass);
  const beginPayment = useCartStore((s) => s.beginPayment);
  const setBagOpen = useCartStore((s) => s.setBagOpen);

  const { data: settings } = usePublicSettings();
  const { data: stock } = usePublicStock();

  usePageMeta({
    title: 'Checkout — Dayangaram',
    description: 'Guest pre-booking checkout for official Dayangaram merchandise.',
    path: '/checkout',
    noIndex: true,
  });

  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoteExpired, setQuoteExpired] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [challengeAttempt, setChallengeAttempt] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState(
    ENV.apiMode === 'mock' ? 'mock-turnstile-token' : ''
  );

  const linesKey = useMemo(
    () => lines.map((l) => `${l.productId}:${l.size}:${l.quantity}`).join('|'),
    [lines]
  );
  const idempotencyKey = useMemo(
    () => (linesKey ? crypto.randomUUID() : ''),
    [linesKey]
  );

  const refreshQuote = () => {
    if (!lines.length) return;
    setQuoteError(null);
    setQuoteExpired(false);
    api
      .createQuote(lines)
      .then((q) => setQuote(q))
      .catch((err) => {
        setQuote(null);
        setQuoteError(
          err instanceof Error
            ? err.message
            : 'Unable to calculate your total right now. Please try again.'
        );
      });
  };

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    mode: 'onSubmit',
  });

  // Fetch authoritative server quote whenever cart changes
  useEffect(() => {
    let cancelled = false;
    if (!lines.length) {
      setQuote(null);
      setQuoteExpired(false);
      return;
    }
    setQuoteError(null);
    setQuoteExpired(false);
    api
      .createQuote(lines)
      .then((q) => {
        if (!cancelled) setQuote(q);
      })
      .catch((err) => {
        if (!cancelled) {
          setQuote(null);
          setQuoteError(
            err instanceof Error
              ? err.message
              : 'Unable to calculate your total right now. Please try again.'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [lines]);

  // Mark quote expired when its server TTL elapses
  useEffect(() => {
    if (!quote?.expiresAt) return;
    const ms = remainingQuoteMs(quote.expiresAt);
    if (ms <= 0) {
      setQuoteExpired(true);
      return;
    }
    const t = setTimeout(() => setQuoteExpired(true), ms);
    return () => clearTimeout(t);
  }, [quote]);

  // Redirect to waiting room if queue is enabled and user has no admission pass
  useEffect(() => {
    if (settings?.queueEnabled && !admissionPass && lines.length > 0) {
      navigate('/waiting-room', { replace: true });
    }
  }, [settings?.queueEnabled, admissionPass, lines.length, navigate]);

  // Focus first invalid field on validation error
  useEffect(() => {
    const firstKey = Object.keys(errors)[0] as keyof CheckoutFormValues | undefined;
    if (firstKey) setFocus(firstKey);
  }, [errors, setFocus]);

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const phase = stock?.phase ?? 'OPEN';

  if (!lines.length || phase === 'COMING_SOON' || phase === 'CLOSED' || phase === 'ALL_SOLD_OUT') {
    return (
      <section className="page paper">
        <div className="content">
          <h1>Checkout</h1>
          <p>
            {phase === 'COMING_SOON'
              ? 'Pre-booking opens soon.'
              : phase === 'CLOSED'
              ? 'Pre-booking is closed.'
              : phase === 'ALL_SOLD_OUT'
              ? 'All items are currently sold out.'
              : 'Your bag is empty. Pick a tee to continue to checkout:'}
          </p>
          {!lines.length && phase !== 'CLOSED' && phase !== 'ALL_SOLD_OUT' && (
            <EmptyDropCatalog />
          )}
          <ButtonLink variant="dark" to={ROUTES.drop}>
            The drop
          </ButtonLink>
        </div>
      </section>
    );
  }

  const onSubmit = async (values: CheckoutFormValues) => {
    if (submitting || !quote) return;
    if (quoteExpired || remainingQuoteMs(quote.expiresAt) === 0) {
      setQuoteExpired(true);
      return;
    }
    if (ENV.apiMode === 'live' && !turnstileToken) {
      setSubmitError('Please complete the security check before continuing to payment.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await api.createOrder({
        quoteId: quote.quoteId,
        delivery: values,
        admissionPass: admissionPass ?? undefined,
        turnstileToken,
        idempotencyKey,
      });
      // Browser history can outlive the current tab's in-memory session.
      beginPayment(res);
      navigate(`/payment/${encodeURIComponent(res.orderId)}`);
    } catch (err) {
      // A failed request may already have consumed this single-use token.
      if (ENV.apiMode === 'live') {
        setTurnstileToken('');
        setChallengeAttempt((attempt) => attempt + 1);
      }
      if (err instanceof ApiRequestError) {
        if (err.fieldErrors) {
          for (const [k, msg] of Object.entries(err.fieldErrors)) {
            setError(k as keyof CheckoutFormValues, { message: msg });
          }
        }
        setSubmitError(err.message);
      } else {
        setSubmitError('Unable to create order. Please retry.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page paper">
      <div className="content">
        <h1>Checkout</h1>
        <p>
          Guest pre-booking checkout. Prices include {settings?.gstPercent ?? 5}% GST with free India delivery.
        </p>

        {quoteError && (
          <AlertBanner
            tone="alert"
            action={
              <button type="button" className="under" onClick={refreshQuote}>
                Refresh total
              </button>
            }
          >
            {quoteError}
          </AlertBanner>
        )}

        {quoteExpired && !quoteError && (
          <AlertBanner
            action={
              <button type="button" className="under" onClick={refreshQuote}>
                Refresh total
              </button>
            }
          >
            Your price and stock hold expired. Refresh to see the latest total before paying.
          </AlertBanner>
        )}

        <div className="checkout">
          <form id="order" onSubmit={handleSubmit(onSubmit)} noValidate>
            <h3>Delivery details</h3>

            <FormField label="Full name" {...register('name')} autoComplete="name" maxLength={120} error={errors.name?.message} />

            <FormField
              label="Mobile number"
              {...register('mobile')}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="10 digits"
              maxLength={10}
              error={errors.mobile?.message}
            />

            <FormField
              label="Email address"
              {...register('email')}
              type="email"
              autoComplete="email"
              maxLength={120}
              error={errors.email?.message}
            />

            <FormField
              label="House, street and area"
              {...register('address')}
              autoComplete="street-address"
              maxLength={200}
              error={errors.address?.message}
            />

            <FormField
              label="City"
              {...register('city')}
              autoComplete="address-level2"
              maxLength={80}
              error={errors.city?.message}
            />

            <FormField
              label="State or union territory"
              {...register('state')}
              autoComplete="address-level1"
              maxLength={80}
              error={errors.state?.message}
            />

            <FormField
              label="PIN code"
              {...register('pin')}
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              placeholder="6 digits"
              error={errors.pin?.message}
            />

            <TurnstileWidget key={challengeAttempt} onToken={setTurnstileToken} />

            {submitError && (
              <div id="error" role="alert">
                {submitError}
              </div>
            )}

            <Button
              type="submit"
              variant="dark"
              wide
              disabled={submitting || !quote || quoteExpired || (ENV.apiMode === 'live' && !turnstileToken)}
            >
              {submitting ? 'Reserving stock…' : quoteExpired ? 'Refresh quote to continue' : 'Continue to payment'}
            </Button>
          </form>

          <div>
            <h3>Order summary</h3>
            {lines.map((l) => {
              const meta = products[l.productId];
              if (!meta) return null;
              return (
                <div className="item" key={`${l.productId}-${l.size}`}>
                  <img src={meta.images[0]} alt={meta.name} />
                  <div>
                    <strong>{meta.name}</strong>
                    <small>
                      {meta.color} · {l.size} · Qty {l.quantity}
                    </small>
                  </div>
                  <div>
                    <b>{formatMoney(meta.pricePaise * l.quantity)}</b>
                  </div>
                </div>
              );
            })}

            <div className="line">
              <span>Delivery</span> Free
            </div>
            <div className="line">
              <span>Included GST ({settings?.gstPercent ?? 5}%)</span>
              {quote ? formatMoney(quote.gstIncluded) : 'Calculating…'}
            </div>
            <div className="line price">
              Total <b>{quote ? formatMoney(quote.total) : 'Calculating…'}</b>
            </div>
            {quote && (
              <p className="note">Quote valid until {formatIstDateTime(quote.expiresAt)}</p>
            )}
            <button type="button" className="under" onClick={() => setBagOpen(true)}>
              Edit bag
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
