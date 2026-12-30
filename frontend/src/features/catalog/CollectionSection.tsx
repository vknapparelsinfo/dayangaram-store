import React from 'react';
import { AlertBanner } from '../../components/ui/StatusBanner';
import { ProductCard } from '../../components/ui/ProductCard';
import { DEFAULT_PRODUCTS, formatIstDateTime } from '../../config';
import { PHASE_NOTICE } from '../../config/navigation';
import { usePublicSettings, usePublicStock } from '../../hooks/useStoreQueries';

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
