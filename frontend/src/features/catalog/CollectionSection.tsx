import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import { ButtonLink } from '../../components/ui/Button';
import { AlertBanner } from '../../components/ui/StatusBanner';
import { DEFAULT_PRODUCTS, formatIstDateTime, formatMoney } from '../../config';
import { PHASE_NOTICE, ROUTES } from '../../config/navigation';
import { usePublicSettings, usePublicStock } from '../../hooks/useStoreQueries';

const PIXEL_CELLS = 10;

const PixelStockMeter: React.FC<{ available?: number; cap: number; soldOut?: boolean }> = ({
  available,
  cap,
  soldOut,
}) => {
  if (soldOut) {
    return (
      <div className="dg-px-meter" aria-label="Sold out">
        <div className="dg-px-cells" aria-hidden="true">
          {Array.from({ length: PIXEL_CELLS }).map((_, i) => (
            <span key={i} className="is-empty" />
          ))}
        </div>
        <span className="dg-px-label">Sold out</span>
      </div>
    );
  }
  if (typeof available !== 'number' || cap <= 0) {
    return (
      <div className="dg-px-meter" aria-label="Checking live availability">
        <span className="dg-px-label">Checking live stock…</span>
      </div>
    );
  }
  const ratio = Math.max(0, Math.min(1, available / cap));
  const filled = Math.max(ratio > 0 ? 1 : 0, Math.round(ratio * PIXEL_CELLS));

  return (
    <div
      className="dg-px-meter"
      aria-label={`${available.toLocaleString('en-IN')} of ${cap.toLocaleString('en-IN')} available`}
    >
      <div className="dg-px-cells" aria-hidden="true">
        {Array.from({ length: PIXEL_CELLS }).map((_, i) => (
          <span key={i} className={i < filled ? 'is-on' : 'is-empty'} />
        ))}
      </div>
      <span className="dg-px-label">
        {available.toLocaleString('en-IN')} / {cap.toLocaleString('en-IN')} left
      </span>
    </div>
  );
};

export const CollectionSection: React.FC<{
  headingLevel?: 'h1' | 'h2';
  eagerImages?: boolean;
}> = ({
  headingLevel = 'h2',
  eagerImages = false,
}) => {
  const Heading = headingLevel;
  const CardHeading = headingLevel === 'h1' ? 'h2' : 'h3';
  const { data: settings } = usePublicSettings();
  const { data: stock, isError: stockError, refetch: refetchStock } = usePublicStock();

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const gstPercent = settings?.gstPercent ?? 5;
  const fan = products['fan-tee'];
  const limited = products['limited-edition'];
  const fanStock = stock?.products['fan-tee'];
  const limitedStock = stock?.products['limited-edition'];
  const phase = stock?.phase ?? 'OPEN';
  const diffPaise = Math.max(0, limited.pricePaise - fan.pricePaise);

  const canBuy = (soldOut?: boolean) =>
    phase === 'OPEN' || (phase === 'PRODUCT_SOLD_OUT' && !soldOut);

  const phaseLabel =
    phase === 'COMING_SOON'
      ? `Opens ${settings?.openAt ? formatIstDateTime(settings.openAt) : 'soon'}`
      : phase === 'CLOSED'
      ? 'Bookings closed'
      : phase === 'ALL_SOLD_OUT'
      ? 'Sold out'
      : stockError
      ? 'Stock unavailable'
      : 'Pre-booking open';

  return (
    <section id="shop" className="pad dg-px-page" aria-label="Choose your tee">
      <div className="dg-px-wrap">
        <div className="line dg-drop-head">
          <Heading>Choose your tee</Heading>
          <span className="meta">
            {phaseLabel}
            {stock?.asOf && !stockError && ` · Updated ${formatIstDateTime(stock.asOf)}`}
          </span>
        </div>

        {stockError && (
          <AlertBanner
            action={
              <button type="button" className="under" onClick={() => refetchStock()}>
                Retry
              </button>
            }
          >
            Unable to refresh live stock. Availability will be verified at checkout.
          </AlertBanner>
        )}

        {phase === 'COMING_SOON' && <AlertBanner>{PHASE_NOTICE.COMING_SOON}</AlertBanner>}

        {(phase === 'CLOSED' || phase === 'ALL_SOLD_OUT') && (
          <AlertBanner>{PHASE_NOTICE[phase]}</AlertBanner>
        )}

        <div className="dg-px-grid">
          {/* FAN TEE TICKET */}
          <article className="dg-ticket is-fan" aria-label={fan.name}>
            <div className="dg-ticket-main">
              <div className="dg-ticket-top">
                <span className="dg-px-stamp">PASS 01 · {fan.color.toUpperCase()}</span>
                <span className="dg-px-gst">Incl. {gstPercent}% GST</span>
              </div>

              <Link to={ROUTES.product('fan-tee')} viewTransition className="dg-ticket-media">
                <img
                  src={fan.images[0]}
                  alt={`${fan.name} — front view`}
                  loading={eagerImages ? 'eager' : 'lazy'}
                  fetchPriority={eagerImages ? 'high' : undefined}
                  decoding="async"
                  style={{ viewTransitionName: 'dg-product-fan-tee' }}
                />
                <span className="dg-print-curtain" aria-hidden="true" />
              </Link>

              <div className="dg-ticket-title">
                <CardHeading>{fan.name}</CardHeading>
                <strong className="dg-ticket-price">{formatMoney(fan.pricePaise)}</strong>
              </div>

              <p className="dg-ticket-desc">{fan.description}</p>

              <ul className="dg-ticket-list">
                <li>
                  <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                  <span>
                    {fan.color} {fan.material.toLowerCase()} tee
                  </span>
                </li>
                <li>
                  <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                  <span>Halftone shaka hand &amp; watch film artwork</span>
                </li>
                <li>
                  <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                  <span>Free tracked delivery across India</span>
                </li>
              </ul>

              <PixelStockMeter
                available={fanStock?.available}
                cap={fanStock?.cap ?? fan.cap}
                soldOut={fanStock?.soldOut}
              />
            </div>

            <div className="dg-ticket-stub">
              <span className="dg-stub-code" aria-hidden="true">
                ADMIT · OPEN RUN
              </span>
              {canBuy(fanStock?.soldOut) ? (
                <ButtonLink variant="dark" wide to={ROUTES.product('fan-tee')}>
                  Select {fan.name} <ArrowUpRight size={16} aria-hidden="true" />
                </ButtonLink>
              ) : (
                <span className="dg-px-closed">
                  {fanStock?.soldOut ? 'Sold out' : phase === 'COMING_SOON' ? 'Opens soon' : 'Closed'}
                </span>
              )}
            </div>
          </article>

          {/* LIMITED EDITION TICKET */}
          <article className="dg-ticket is-limited" aria-label={limited.name}>
            <div className="dg-ticket-main">
              <div className="dg-ticket-top">
                <span className="dg-px-stamp is-gold">
                  PASS 02 · COLLECTOR ({limited.cap.toLocaleString('en-IN')} MAX)
                </span>
                <span className="dg-px-gst">Incl. {gstPercent}% GST</span>
              </div>

              <Link
                to={ROUTES.product('limited-edition')}
                viewTransition
                className="dg-ticket-media"
              >
                <img
                  src={limited.images[0]}
                  alt={`${limited.name} — front view`}
                  loading={eagerImages ? 'eager' : 'lazy'}
                  decoding="async"
                  style={{ viewTransitionName: 'dg-product-limited-edition' }}
                />
                <span className="dg-print-curtain" aria-hidden="true" />
              </Link>

              <div className="dg-ticket-title">
                <CardHeading>{limited.name}</CardHeading>
                <strong className="dg-ticket-price">{formatMoney(limited.pricePaise)}</strong>
              </div>

              <p className="dg-ticket-desc">{limited.description}</p>

              <ul className="dg-ticket-list">
                <li>
                  <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                  <span>
                    {limited.color} {limited.material.toLowerCase()} numbered edition (0001–
                    {limited.cap})
                  </span>
                </li>
                <li>
                  <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                  <span>Printed VJ Siddhu signature on front hem</span>
                </li>
                <li>
                  <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                  <span>Hologram sticker with verifiable QR certificate</span>
                </li>
                {limited.perPhoneLimit !== null && (
                  <li>
                    <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                    <span>Limit {limited.perPhoneLimit} per mobile number</span>
                  </li>
                )}
              </ul>

              <PixelStockMeter
                available={limitedStock?.available}
                cap={limitedStock?.cap ?? limited.cap}
                soldOut={limitedStock?.soldOut}
              />
            </div>

            <div className="dg-ticket-stub">
              <span className="dg-stub-code" aria-hidden="true">
                {diffPaise > 0
                  ? `+${formatMoney(diffPaise)} FOR NUMBERED PROOF`
                  : 'NUMBERED COLLECTOR PASS'}
              </span>
              {canBuy(limitedStock?.soldOut) ? (
                <ButtonLink variant="dark" wide to={ROUTES.product('limited-edition')}>
                  Select {limited.name} <ArrowUpRight size={16} aria-hidden="true" />
                </ButtonLink>
              ) : (
                <span className="dg-px-closed">
                  {limitedStock?.soldOut
                    ? 'Sold out'
                    : phase === 'COMING_SOON'
                    ? 'Opens soon'
                    : 'Closed'}
                </span>
              )}
            </div>
          </article>
        </div>

        <aside className="dg-px-why" aria-label="Why Limited Edition costs more">
          <CardHeading>Why {formatMoney(diffPaise)} separates the two</CardHeading>
          <p>
            Both tees share Dayangaram’s cotton build, {gstPercent}% GST-inclusive pricing, and free
            India delivery. The Limited Edition adds serialized numbering (0001–{limited.cap}), the
            printed signature artwork, a tamper-evident hologram sticker, and online QR certificate
            verification.
          </p>
          <Link to={ROUTES.verify()} className="under">
            Verify a Limited Edition tee
          </Link>
        </aside>

        <div className="fine">
          All prices include {gstPercent}% GST · Free delivery across India · Prepaid only
        </div>
      </div>
    </section>
  );
};
