import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { DEFAULT_PRODUCTS, formatMoney } from '../../config';
import { ROUTES } from '../../config/navigation';
import { usePublicSettings, usePublicStock } from '../../hooks/useStoreQueries';

export const EmptyDropCatalog: React.FC<{
  compact?: boolean;
  onNavigate?: () => void;
}> = ({ compact = false, onNavigate }) => {
  const { data: settings } = usePublicSettings();
  const { data: stock } = usePublicStock();
  const products = settings?.products ?? DEFAULT_PRODUCTS;

  return (
    <div
      className={`dg-empty-drop ${compact ? 'is-compact' : ''}`}
      aria-label="Available tees"
    >
      {(['fan-tee', 'limited-edition'] as const).map((slug) => {
        const item = products[slug];
        const prodStock = stock?.products[slug];
        const availability = prodStock?.soldOut
          ? 'Sold out'
          : typeof prodStock?.available === 'number'
          ? `${prodStock.available.toLocaleString('en-IN')} left`
          : item.color;
        return (
          <Link
            key={slug}
            to={ROUTES.product(slug)}
            className="dg-empty-card"
            onClick={onNavigate}
          >
            <img src={item.images[0]} alt={item.name} loading="lazy" />
            <div className="dg-empty-meta">
              <strong>{item.name}</strong>
              <span>
                {formatMoney(item.pricePaise)} · {availability}
              </span>
            </div>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        );
      })}
    </div>
  );
};
