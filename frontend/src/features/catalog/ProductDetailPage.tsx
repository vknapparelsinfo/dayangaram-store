import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { Button, ButtonLink } from '../../components/ui/Button';
import { ProductGallery } from '../../components/ui/ProductGallery';
import { AlertBanner, Skeleton } from '../../components/ui/StatusBanner';
import { DEFAULT_PRODUCTS, SIZES, formatMoney } from '../../config';
import { ROUTES, SIZE_GUIDE_ROWS } from '../../config/navigation';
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
  const { slug = 'fan-tee' } = useParams();
  const navigate = useNavigate();
  const resolvedSlug: ProductSlug = SLUG_MAP[slug] ?? 'fan-tee';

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
  const item = products[resolvedSlug];
  const prodStock = stock?.products[resolvedSlug];
  const phase = stock?.phase ?? 'OPEN';
  const isLimited = resolvedSlug === 'limited-edition';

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
  const productImage = item.images[0] ?? '/assets/poster.webp';
  const productAvailability = prodStock?.soldOut
    ? 'https://schema.org/OutOfStock'
    : 'https://schema.org/PreOrder';

  const productJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `${brandName} ${item.name}`,
      description: item.description,
      image: productImage,
      brand: {
        '@type': 'Brand',
        name: brandName,
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: (item.pricePaise / 100).toFixed(2),
        availability: productAvailability,
      },
    }),
    [brandName, item.description, item.name, item.pricePaise, productAvailability, productImage]
  );

  usePageMeta({
    title: `${item.name} — ${brandName}`,
    description: item.description,
    image: productImage,
    path: ROUTES.product(resolvedSlug),
    type: 'product',
    jsonLd: productJsonLd,
  });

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

        <p className="note">Free India delivery · Prepaid via Razorpay · Sold by Tresora</p>
      </div>
    </section>
  );
};
