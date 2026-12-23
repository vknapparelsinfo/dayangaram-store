import React from 'react';
import type { ProductMeta, ProductSlug, StorePhase } from '../../types/domain';

export function getStockBadgeText(
  phase: StorePhase,
  slug: ProductSlug,
  item: ProductMeta,
  available?: number,
  soldOut?: boolean
): string {
  if (phase === 'COMING_SOON') return 'Coming soon';
  if (phase === 'CLOSED') return 'Closed';
  if (soldOut) return 'Sold out';
  const count = (available ?? item.cap).toLocaleString('en-IN');
  return slug === 'limited-edition' ? `${count} left` : `${count} left · Fan collection`;
}

export const StockBadge: React.FC<{
  phase: StorePhase;
  slug: ProductSlug;
  item: ProductMeta;
  available?: number;
  soldOut?: boolean;
}> = ({ phase, slug, item, available, soldOut }) => (
  <span className="badge">{getStockBadgeText(phase, slug, item, available, soldOut)}</span>
);
