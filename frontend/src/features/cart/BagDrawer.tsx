import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, X } from 'lucide-react';
import { ButtonLink } from '../../components/ui/Button';
import { EmptyDropCatalog } from '../../components/ui/EmptyDropCatalog';
import { EmptyState } from '../../components/ui/StatusBanner';
import { DEFAULT_PRODUCTS, formatMoney } from '../../config';
import { ROUTES } from '../../config/navigation';
import { usePublicSettings, usePublicStock } from '../../hooks/useStoreQueries';
import { useCartStore } from './cartStore';

export const BagDrawer: React.FC = () => {
  const bagOpen = useCartStore((s) => s.bagOpen);
  const setBagOpen = useCartStore((s) => s.setBagOpen);
  const lines = useCartStore((s) => s.lines);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeLine = useCartStore((s) => s.removeLine);
  const showFlash = useCartStore((s) => s.showFlash);

  const { data: settings } = usePublicSettings();
  const { data: stock } = usePublicStock();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (bagOpen && !el.open) {
      lastFocusRef.current = document.activeElement as HTMLElement | null;
      el.showModal();
    } else if (!bagOpen) {
      if (el.open) el.close();
      // Restore focus on Escape/backdrop close too (browser closes <dialog> before effect runs).
      const prev = lastFocusRef.current;
      lastFocusRef.current = null;
      if (prev && prev.isConnected) prev.focus();
    }
  }, [bagOpen]);

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const gstPercent = settings?.gstPercent ?? 5;
  const totalPaise = lines.reduce(
    (sum, l) => sum + (products[l.productId]?.pricePaise ?? 0) * l.quantity,
    0
  );
  const gstPaise = Math.round((totalPaise * gstPercent) / (100 + gstPercent));

  const handleDelta = (index: number, delta: number, productId: keyof typeof products) => {
    const avail = stock?.products[productId]?.available;
    const err = updateQty(index, delta, avail);
    if (err) showFlash(err);
  };

  return (
    <dialog
      ref={dialogRef}
      className="drawer"
      aria-labelledby="bag-dialog-title"
      onClose={() => setBagOpen(false)}
      onClick={(e) => {
        if (e.target === dialogRef.current) setBagOpen(false);
      }}
    >
      <div className="line cap">
        <h3 id="bag-dialog-title">Your bag</h3>
        <button
          type="button"
          className="x"
          aria-label="Close"
          onClick={() => setBagOpen(false)}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {lines.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag size={40} strokeWidth={1.5} aria-hidden="true" />}
          message="Your bag is empty."
          action={
            <>
              <EmptyDropCatalog compact onNavigate={() => setBagOpen(false)} />
              <ButtonLink variant="dark" wide to={ROUTES.drop} onClick={() => setBagOpen(false)}>
                Shop the drop
              </ButtonLink>
            </>
          }
        />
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
                        onClick={() => handleDelta(i, -1, line.productId)}
                      >
                        −
                      </button>
                      <span>{line.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => handleDelta(i, 1, line.productId)}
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
                  <button
                    type="button"
                    className="under"
                    onClick={() => removeLine(i)}
                  >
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

          <div className="checkoutArea">
            <Link
              to="/checkout"
              className="cta dark wide"
              onClick={() => setBagOpen(false)}
            >
              Checkout
            </Link>
          </div>
          <Link
            to="/cart"
            className="under"
            onClick={() => setBagOpen(false)}
            style={{ display: 'inline-block', marginRight: '1rem' }}
          >
            Full bag view
          </Link>
          <button
            type="button"
            className="under"
            onClick={() => setBagOpen(false)}
          >
            Continue browsing
          </button>
          <p className="note">Final stock &amp; GST confirmed by server at checkout</p>
        </>
      )}
    </dialog>
  );
};
