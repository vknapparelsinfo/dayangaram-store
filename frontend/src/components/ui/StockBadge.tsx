import React from 'react';
import type { ProductMeta, ProductSlug, StorePhase } from '../../types/domain';
import { getStockBadgeText } from './stockBadgeText';

export const StockBadge: React.FC<{
  phase: StorePhase;
  slug: ProductSlug;
  item: ProductMeta;
  available?: number;
  soldOut?: boolean;
}> = ({ phase, slug, item, available, soldOut }) => (
  <span className="badge">{getStockBadgeText(phase, slug, item, available, soldOut)}</span>
);
