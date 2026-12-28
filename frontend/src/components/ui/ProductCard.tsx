import React from 'react';
import { Link } from 'react-router-dom';
import { formatMoney } from '../../config';
import { ROUTES } from '../../config/navigation';
import type { ProductMeta, ProductSlug, StorePhase } from '../../types/domain';
import { StockBadge } from './StockBadge';

export const ProductCard: React.FC<{
  slug: ProductSlug;
  item: ProductMeta;
  phase: StorePhase;
  available?: number;
  soldOut?: boolean;
}> = ({ slug, item, phase, available, soldOut }) => (
  <Link to={ROUTES.product(slug)} viewTransition className="product">
    <div className="productImg">
      <img
        src={item.images[0]}
        alt={item.name}
        loading="lazy"
        style={{ viewTransitionName: `dg-product-${slug}` }}
      />
      <span className="dg-print-curtain" aria-hidden="true" />
      <StockBadge phase={phase} slug={slug} item={item} available={available} soldOut={soldOut} />
      <i className="plus" aria-hidden="true">
        +
      </i>
    </div>
    <div className="line">
      <h3>{item.name}</h3>
      <b>{formatMoney(item.pricePaise)}</b>
    </div>
    <div className="meta">
      {item.color} · {item.material}
      {slug === 'limited-edition' ? ' · Numbered · Hologram QR' : ''}
    </div>
  </Link>
);
