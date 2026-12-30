import React, { useRef } from 'react';
import { AlertBanner } from '../../components/ui/StatusBanner';
import { ProductCard } from '../../components/ui/ProductCard';
import { ASSET_PATHS, DEFAULT_PRODUCTS, FAQ_ITEMS, PARTNERS, formatIstDateTime, formatMoney } from '../../config';
import { PHASE_NOTICE } from '../../config/navigation';
import { usePublicSettings, usePublicStock, useReducedMotion } from '../../hooks/useStoreQueries';
import { StoryStage } from '../cinematic/StoryStage';
import { useSectionTransitions } from '../cinematic/useSectionTransitions';
import { usePageMeta } from '../../hooks/usePageMeta';

export const CollectionSection: React.FC<{ headingLevel?: 'h1' | 'h2' }> = ({
  headingLevel = 'h2',
}) => {
  const Heading = headingLevel;
  const { data: settings } = usePublicSettings();
  const { data: stock, isError: stockError, refetch: refetchStock } = usePublicStock();

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const phase = stock?.phase ?? 'OPEN';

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
    <section id="shop" className="pad paper">
      <div className="line dg-drop-head">
        <Heading>The drop</Heading>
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

      <div className="grid">
        {(['fan-tee', 'limited-edition'] as const).map((slug) => {
          const item = products[slug];
          const prodStock = stock?.products[slug];
          return (
            <ProductCard
              key={slug}
              slug={slug}
              item={item}
              phase={phase}
              available={prodStock?.available}
              soldOut={prodStock?.soldOut}
              headingLevel={headingLevel === 'h1' ? 'h2' : 'h3'}
            />
          );
        })}
      </div>
      <div className="fine">
        All prices include 5% GST · Free delivery across India · Prepaid only
      </div>
    </section>
  );
};

export const HomePage: React.FC = () => {
  const { data: settings } = usePublicSettings();
  const reducedMotion = useReducedMotion();
  const pageRef = useRef<HTMLDivElement>(null);
  useSectionTransitions(pageRef, reducedMotion);

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const brandName = settings?.brandName ?? 'Dayangaram';

  usePageMeta({
    title: `${brandName} — Official Film Merchandise · VJ Siddhu`,
    description:
      'Official Dayangaram film merchandise featuring VJ Siddhu. Pre-book the Fan Tee and numbered Limited Edition tee with GST included and free India delivery.',
    image: '/assets/poster.webp',
    path: '/',
    type: 'website',
  });

  const marqueeTags = [
    'DAYANGARAM',
    'VJ SIDDHU',
    'ADAVADI GANG',
    `FAN TEE ${formatMoney(products['fan-tee'].pricePaise)}`,
    `LIMITED EDITION ${formatMoney(products['limited-edition'].pricePaise)}`,
    `${products['limited-edition'].cap.toLocaleString('en-IN')} NUMBERED PIECES`,
    'VELS FILM INTERNATIONAL',
  ];

  return (
    <div ref={pageRef} className="dg-home-flow">
      <StoryStage />
      <div className="dg-marquee-shell">
        <div className="marqueeBand" aria-hidden="true">
          <div className="marqueeTrack">
            {[...marqueeTags, ...marqueeTags].map((tag, i) => (
              <span className="marqueeItem" key={`${tag}-${i}`}>
                {tag}
                <i />
              </span>
            ))}
          </div>
        </div>
      </div>

      <CollectionSection />

      <section className="pad faq">
        <h2>Pre-booking</h2>
        <div>
          {FAQ_ITEMS.map(([q, a]) => (
            <div key={q} className="dg-faq-row">
              <details className="dg-faq-item">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
              <span className="dg-faq-rule" aria-hidden="true" />
            </div>
          ))}
        </div>
      </section>

      <section className="partners">
        <div className="meta">Brought to you by</div>
        <div>
          {PARTNERS.map((p) => (
            <img key={p.key} src={ASSET_PATHS[p.key]} alt={p.name} loading="lazy" />
          ))}
        </div>
      </section>
    </div>
  );
};

export const DropPage: React.FC = () => {
  const { data: settings } = usePublicSettings();
  const reducedMotion = useReducedMotion();
  const pageRef = useRef<HTMLDivElement>(null);
  useSectionTransitions(pageRef, reducedMotion);

  const brandName = settings?.brandName ?? 'Dayangaram';
  usePageMeta({
    title: `The Drop — ${brandName}`,
    description:
      'Shop the official Dayangaram Fan Tee and numbered Limited Edition tee. Pre-booking open with free delivery across India.',
    image: '/assets/pair.webp',
    path: '/drop',
    type: 'website',
  });

  return (
    <div ref={pageRef} className="dg-drop-flow">
      <CollectionSection headingLevel="h1" />
      <section className="pad faq">
        <h2>Pre-booking</h2>
        <div>
          {FAQ_ITEMS.map(([q, a]) => (
            <div key={q} className="dg-faq-row">
              <details className="dg-faq-item">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
              <span className="dg-faq-rule" aria-hidden="true" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
