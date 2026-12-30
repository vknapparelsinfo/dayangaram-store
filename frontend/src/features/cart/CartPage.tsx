import React from 'react';
import { Link } from 'react-router-dom';
import { EmptyDropCatalog } from '../../components/ui/EmptyDropCatalog';
import { DEFAULT_PRODUCTS, formatMoney } from '../../config';
import { usePublicSettings, usePublicStock } from '../../hooks/useStoreQueries';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useCartStore } from './cartStore';

export const CartPage: React.FC = () => {
  const lines = useCartStore((s) => s.lines);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeLine = useCartStore((s) => s.removeLine);
  const showFlash = useCartStore((s) => s.showFlash);

  const { data: settings } = usePublicSettings();
  const { data: stock } = usePublicStock();

  usePageMeta({
    title: 'Your Bag — Dayangaram',
    description: 'Review your selected Dayangaram tees before checkout.',
    path: '/cart',
    noIndex: true,
  });

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const gstPercent = settings?.gstPercent ?? 5;
  const totalPaise = lines.reduce(
    (sum, l) => sum + (products[l.productId]?.pricePaise ?? 0) * l.quantity,
    0
  );
  const gstPaise = Math.round((totalPaise * gstPercent) / (100 + gstPercent));

  return (
    <section className="page paper">
      <div className="content">
        <h1>Your bag</h1>
        {lines.length === 0 ? (
          <div className="dg-empty-page">
            <p>Your bag is empty.</p>
            <EmptyDropCatalog />
            <Link to="/drop" className="cta dark" style={{ marginTop: '1rem' }}>
              Shop the drop
            </Link>
          </div>
        ) : (
          <>
            {lines.map((line, i) => {
              const meta = products[line.productId];
              if (!meta) return null;
              return (
                <div className="item" key={`${line.productId}-${line.size}`}>
                  <img src={meta.images[0]} alt={meta.name} />
                  <div>
                    <strong>{meta.name}</strong>
                    <small>
                      {meta.color} · {line.size}
                    </small>
                    {line.productId === 'fan-tee' ? (
                      <div className="step">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => {
                            const err = updateQty(i, -1, stock?.products[line.productId]?.available);
                            if (err) showFlash(err);
                          }}
                        >
                          −
                        </button>
                        <span>{line.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => {
                            const err = updateQty(i, 1, stock?.products[line.productId]?.available);
                            if (err) showFlash(err);
                          }}
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <small>Qty 1</small>
                    )}
                  </div>
                  <div>
                    <b>{formatMoney(meta.pricePaise * line.quantity)}</b>
                    <button type="button" className="under" onClick={() => removeLine(i)}>
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="line">
              <span>Delivery</span> Free
            </div>
            <div className="line">
              <span>Included GST ({gstPercent}%)</span>
              {formatMoney(gstPaise)}
            </div>
            <div className="line price">
              Total <b>{formatMoney(totalPaise)}</b>
            </div>

            <div className="checkoutArea" style={{ marginTop: '1.5rem' }}>
              <Link to="/checkout" className="cta dark wide">
                Proceed to checkout
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
};
