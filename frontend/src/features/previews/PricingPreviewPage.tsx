import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Ticket } from 'lucide-react';
import { ButtonLink } from '../../components/ui/Button';
import { DEFAULT_PRODUCTS, formatMoney } from '../../config';
import { ROUTES } from '../../config/navigation';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePublicSettings, usePublicStock } from '../../hooks/useStoreQueries';
import './previews.css';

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

export const PricingPreviewPage: React.FC = () => {
  const { data: settings } = usePublicSettings();
  const { data: stock } = usePublicStock();

  usePageMeta({
    title: 'Preview: 1-Bit Ticket Comparison — Dayangaram',
    description:
      'Isolated preview concept comparing the Dayangaram Fan Tee and numbered Limited Edition tee as retro cinema tickets.',
    path: '/preview/pricing',
    type: 'website',
    noIndex: true,
  });

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const gstPercent = settings?.gstPercent ?? 5;
  const fan = products['fan-tee'];
  const limited = products['limited-edition'];
  const fanStock = stock?.products['fan-tee'];
  const limitedStock = stock?.products['limited-edition'];
  const phase = stock?.phase ?? 'OPEN';
  const diffPaise = Math.max(0, limited.pricePaise - fan.pricePaise);

  const canBuy = (soldOut?: boolean) => phase === 'OPEN' || (phase === 'PRODUCT_SOLD_OUT' && !soldOut);

  return (
    <section className="page dg-px-page">
      <div className="dg-px-wrap">
        <div className="dg-px-head">
          <span className="dg-preview-pill">
            <Ticket size={14} strokeWidth={2.2} aria-hidden="true" />
            Isolated preview · Not on live timeline
          </span>
          <h1>Choose your pass</h1>
          <p>
            Cinema-ticket edition comparison blending Dayangaram’s poster palette with subtle 1-bit
            pixel cues. Prices, stock, and availability come straight from live catalog settings.
          </p>
        </div>

        <div className="dg-px-grid">
          {/* FAN TEE TICKET */}
          <article className="dg-ticket is-fan" aria-label={fan.name}>
            <div className="dg-ticket-main">
              <div className="dg-ticket-top">
                <span className="dg-px-stamp">PASS 01 · {fan.color.toUpperCase()}</span>
                <span className="dg-px-gst">Incl. {gstPercent}% GST</span>
              </div>

              <div className="dg-ticket-media">
                <img src={fan.images[0]} alt={`${fan.name} — front view`} />
              </div>

              <div className="dg-ticket-title">
                <h2>{fan.name}</h2>
                <strong className="dg-ticket-price">{formatMoney(fan.pricePaise)}</strong>
              </div>

              <p className="dg-ticket-desc">{fan.description}</p>

              <ul className="dg-ticket-list">
                <li>
                  <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                  <span>{fan.color} {fan.material.toLowerCase()} tee</span>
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

              <div className="dg-ticket-media">
                <img src={limited.images[0]} alt={`${limited.name} — front view`} />
              </div>

              <div className="dg-ticket-title">
                <h2>{limited.name}</h2>
                <strong className="dg-ticket-price">{formatMoney(limited.pricePaise)}</strong>
              </div>

              <p className="dg-ticket-desc">{limited.description}</p>

              <ul className="dg-ticket-list">
                <li>
                  <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                  <span>{limited.color} {limited.material.toLowerCase()} numbered edition (0001–{limited.cap})</span>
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
                  {limitedStock?.soldOut ? 'Sold out' : phase === 'COMING_SOON' ? 'Opens soon' : 'Closed'}
                </span>
              )}
            </div>
          </article>
        </div>

        <aside className="dg-px-why" aria-label="Why Limited Edition costs more">
          <h3>Why {formatMoney(diffPaise)} separates the two</h3>
          <p>
            Both tees share Dayangaram’s cotton build, {gstPercent}% GST-inclusive pricing, and free
            India delivery. The Limited Edition adds serialized numbering (0001–{limited.cap}), the
            printed signature artwork, a tamper-evident hologram sticker, and a dedicated online QR
            certificate verification page.
          </p>
          <div className="dg-preview-actions">
            <Link to={ROUTES.drop} className="cta outline">
              Open live drop page
            </Link>
            <Link to={ROUTES.verify()} className="under">
              Try certificate verification
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
};
