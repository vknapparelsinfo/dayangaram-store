import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { Button, ButtonLink } from '../../components/ui/Button';
import { EmptyDropCatalog } from '../../components/ui/EmptyDropCatalog';
import { ProductGallery } from '../../components/ui/ProductGallery';
import { AlertBanner, Skeleton } from '../../components/ui/StatusBanner';
import { DEFAULT_PRODUCTS, SIZES, formatMoney } from '../../config';
import { ROUTES, SIZE_GUIDE_ROWS } from '../../config/navigation';
import {
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_ALT,
  buildBreadcrumbJsonLd,
  buildGraphJsonLd,
  buildProductJsonLd,
  normalizeSiteOrigin,
} from '../../config/seo';
import { usePageMeta } from '../../hooks/usePageMeta';
import { usePublicSettings, usePublicStock } from '../../hooks/useStoreQueries';
import type { ProductSlug, SizeCode } from '../../types/domain';
import { useCartStore } from '../cart/cartStore';

const SLUG_MAP: Record<string, ProductSlug> = {
  'fan-tee': 'fan-tee',
  fan: 'fan-tee',
  'limited-edition': 'limited-edition',
  limited: 'limited-edition',
};

export const ProductDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const resolvedSlug: ProductSlug | null = SLUG_MAP[slug] ?? null;

  const { data: settings } = usePublicSettings();
  const { data: stock, isLoading: stockLoading } = usePublicStock();

  const addItem = useCartStore((s) => s.addItem);
  const setBagOpen = useCartStore((s) => s.setBagOpen);
  const showFlash = useCartStore((s) => s.showFlash);
  const openModal = useCartStore((s) => s.openModal);

  const [selectedSize, setSelectedSize] = useState<SizeCode | ''>('');
  const [qty, setQty] = useState(1);
  const [thumbIdx, setThumbIdx] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedSize('');
    setQty(1);
    setThumbIdx(0);
    setError('');
  }, [resolvedSlug]);

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const activeSlug: ProductSlug = resolvedSlug ?? 'fan-tee';
  const item = products[activeSlug];
  const prodStock = stock?.products[activeSlug];
  const phase = stock?.phase ?? 'OPEN';
  const isLimited = activeSlug === 'limited-edition';

  const purchaseDisabledReason =
    phase === 'COMING_SOON'
      ? 'Pre-booking opens soon.'
      : phase === 'CLOSED'
      ? 'Pre-booking is closed.'
      : prodStock?.soldOut
      ? isLimited
        ? 'Limited Edition is sold out. Fan Tee may still be available.'
        : 'Fan Tee is sold out.'
      : null;

  const brandName = settings?.brandName ?? 'Dayangaram';
  const gstPercent = settings?.gstPercent ?? 5;
  const productImage = item.images[0] ?? DEFAULT_OG_IMAGE;
  const seoOrigin = normalizeSiteOrigin(import.meta.env.VITE_SITE_ORIGIN);

  const productJsonLd = useMemo(
    () =>
      resolvedSlug
        ? buildGraphJsonLd([
            buildProductJsonLd({
              origin: seoOrigin,
              brandName,
              slug: resolvedSlug,
              product: item,
              phase,
              soldOut: prodStock?.soldOut,
            }),
            buildBreadcrumbJsonLd(seoOrigin, [
              { name: 'Home', path: '/' },
              { name: 'The Drop', path: '/drop' },
              { name: item.name, path: ROUTES.product(resolvedSlug) },
            ]),
          ])
        : undefined,
    [brandName, item, phase, prodStock?.soldOut, resolvedSlug, seoOrigin]
  );

  usePageMeta({
    title: resolvedSlug ? `${item.name} — ${brandName}` : `Product not found — ${brandName}`,
    description: resolvedSlug
      ? item.description
      : 'We could not find that product. Browse the official Dayangaram Fan Tee and Limited Edition tee.',
    image: resolvedSlug ? productImage : DEFAULT_OG_IMAGE,
    imageAlt: resolvedSlug ? `${brandName} ${item.name} — front view` : DEFAULT_OG_IMAGE_ALT,
    path: resolvedSlug ? ROUTES.product(resolvedSlug) : `/products/${encodeURIComponent(slug)}`,
    type: resolvedSlug ? 'product' : 'website',
    noIndex: !resolvedSlug,
    jsonLd: productJsonLd,
  });

  if (resolvedSlug && slug !== resolvedSlug) {
    return <Navigate to={ROUTES.product(resolvedSlug)} replace />;
  }

  if (!resolvedSlug) {
    return (
      <section className="page paper">
        <div className="content">
          <h1>Product not found</h1>
          <p>
            We couldn’t find a tee matching <code>{slug}</code>. Choose one of the official
            Dayangaram editions below:
          </p>
          <EmptyDropCatalog />
          <div className="buyActions" style={{ marginTop: '1.25rem' }}>
            <ButtonLink variant="dark" to={ROUTES.drop}>
              Back to the drop
            </ButtonLink>
            <ButtonLink variant="outline" to={ROUTES.home}>
              Home
            </ButtonLink>
          </div>
        </div>
      </section>
    );
  }

  const handleAdd = (goCheckout: boolean) => {
    if (purchaseDisabledReason) {
      setError(purchaseDisabledReason);
      return;
    }
    if (!selectedSize) {
      setError('Please choose a size first.');
      return;
    }
    const err = addItem(resolvedSlug, selectedSize, isLimited ? 1 : qty, prodStock?.available);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    if (goCheckout) {
      navigate('/checkout');
    } else {
      showFlash(`Added ${item.name} (${selectedSize}) to bag`);
      setBagOpen(true);
    }
  };

  return (
    <section className="detail paper" data-route={isLimited ? 'limited' : 'fan'}>
      <ProductGallery
        slug={resolvedSlug}
        name={item.name}
        images={item.images}
        isLimited={isLimited}
        thumbIdx={thumbIdx}
        onSelectThumb={setThumbIdx}
        onEnlarge={(src) =>
          openModal({
            title: item.name,
            className: 'zoom',
            kind: 'art',
            imageSrc: src,
            imageAlt: item.name,
          })
        }
      />

      <div className="options">
        <Link to={ROUTES.drop} className="under">
          The drop
        </Link>
        <h1>{item.name}</h1>
        <div className="price">
          {formatMoney(item.pricePaise)} <small>GST included</small>
        </div>
        <p>{item.description}</p>
        <div className="meta">
          {item.color} · {item.material} ·{' '}
          {stockLoading && !prodStock ? (
            <span className="dg-stock-skeleton" aria-label="Checking stock">
              <Skeleton width={88} height={14} />
            </span>
          ) : prodStock ? (
            `${prodStock.available.toLocaleString('en-IN')} available`
          ) : (
            'Checking stock'
          )}
        </div>

        {isLimited && (
          <p className="note">
            Includes numbered piece (0001–{item.cap}), printed signature, and hologram with secret QR certificate.
          </p>
        )}

        <details className="chart">
          <summary>Size guide (inches)</summary>
          <table>
            <thead>
              <tr>
                <th>Size</th>
                <th>Chest</th>
                <th>Length</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_GUIDE_ROWS.map((row) => (
                <tr key={row.size}>
                  <td>{row.size}</td>
                  <td>{row.chestInches}</td>
                  <td>{row.lengthInches}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Measure a tee you like flat from armpit to armpit and double it.</p>
        </details>

        <div className="line">
          <b>Choose size</b>
          <span className="meta" aria-live="polite">
            {selectedSize ? `Selected: ${selectedSize}` : 'Select a size'}
          </span>
        </div>
        <div className="sizes">
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={selectedSize === s}
              disabled={Boolean(purchaseDisabledReason)}
              onClick={() => {
                setSelectedSize(s);
                setError('');
              }}
            >
              {s}
            </button>
          ))}
        </div>

        {!isLimited && (
          <div className="line">
            <b>Quantity</b>
            <div className="step">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span>{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  setQty((q) => Math.min(prodStock?.available ?? 99, q + 1))
                }
              >
                +
              </button>
            </div>
          </div>
        )}

        <p role="alert" id="error">
          {error}
        </p>

        {purchaseDisabledReason ? (
          <AlertBanner
            action={
              <ButtonLink variant="link" to={ROUTES.drop}>
                View all products
              </ButtonLink>
            }
          >
            {purchaseDisabledReason}
          </AlertBanner>
        ) : (
          <div className="buyActions">
            <Button
              variant="dark"
              wide
              className="cta-bag"
              onClick={() => handleAdd(false)}
            >
              <ShoppingBag size={19} strokeWidth={1.9} aria-hidden="true" />
              <span>Add to bag</span>
            </Button>
            <Button variant="outline" wide onClick={() => handleAdd(true)}>
              Buy now
            </Button>
          </div>
        )}

        <ul className="dg-trust-list" aria-label="Order and seller details">
          <li>
            <strong>Pre-booking:</strong> Printed after bookings close and shipped together once
            packed.
          </li>
          <li>
            <strong>Delivery:</strong> Free tracked delivery across India (prepaid only; no COD).
          </li>
          <li>
            <strong>Seller &amp; GST:</strong> {gstPercent}% GST included · Sold by Tresora ·
            Fulfilled by VKN Apparels.
          </li>
          <li>
            <strong>Exchange:</strong> Damaged or misprinted tees are eligible for exchange in the
            same size.
          </li>
          <li>
            <strong>Payments:</strong> Secure prepaid checkout via Razorpay, verified server-side.
          </li>
        </ul>
      </div>
    </section>
  );
};
