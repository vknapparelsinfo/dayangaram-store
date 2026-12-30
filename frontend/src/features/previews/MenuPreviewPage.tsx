import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Menu, ShoppingBag, X } from 'lucide-react';
import { TitleArt } from '../../components/TitleArt';
import { ASSET_PATHS } from '../../config';
import { ROUTES } from '../../config/navigation';
import { usePageMeta } from '../../hooks/usePageMeta';
import './previews.css';

interface MenuItem {
  num: string;
  label: string;
  sub: string;
  to: string;
  image: string;
  alt: string;
}

const MENU_ITEMS: MenuItem[] = [
  {
    num: '01',
    label: 'Home',
    sub: 'Opening frame & featured drop',
    to: ROUTES.home,
    image: ASSET_PATHS.vjlight,
    alt: 'VJ Siddhu portrait on warm cream poster background',
  },
  {
    num: '02',
    label: 'Story',
    sub: 'Three-act cinematic journey',
    to: ROUTES.home,
    image: ASSET_PATHS.shaka,
    alt: 'Iconic shaka hand and watch artwork',
  },
  {
    num: '03',
    label: 'Shop the Drop',
    sub: 'Fan Tee & numbered Limited Edition',
    to: ROUTES.drop,
    image: ASSET_PATHS.pair,
    alt: 'Black Fan Tee and White Limited Edition tee side by side',
  },
  {
    num: '04',
    label: 'Film',
    sub: 'Teaser, cast & official credits',
    to: ROUTES.film,
    image: ASSET_PATHS.poster,
    alt: 'Dayangaram title poster artwork',
  },
  {
    num: '05',
    label: 'Gallery',
    sub: 'First look, on-set & behind the scenes',
    to: ROUTES.gallery,
    image: ASSET_PATHS.crew,
    alt: 'Adavadi gang behind the scenes photo',
  },
  {
    num: '06',
    label: 'Track Order',
    sub: 'Live status with Order ID & mobile',
    to: ROUTES.track,
    image: ASSET_PATHS.first,
    alt: 'Dayangaram first look film poster',
  },
  {
    num: '07',
    label: 'Verify a Tee',
    sub: 'Limited Edition hologram & QR proof',
    to: ROUTES.verify(),
    image: ASSET_PATHS.limited,
    alt: 'Limited Edition tee with signature and numbered patch',
  },
];

export const MenuPreviewPage: React.FC = () => {
  const [open, setOpen] = useState(true);
  const [activeIdx, setActiveIdx] = useState(2);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  usePageMeta({
    title: 'Preview: Full-Screen Menu — Dayangaram',
    description: 'Isolated preview concept for the Dayangaram full-screen cinematic navigation menu.',
    path: '/preview/menu',
    type: 'website',
    noIndex: true,
  });

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const activeItem = MENU_ITEMS[activeIdx] ?? MENU_ITEMS[0];

  return (
    <section className="page paper dg-preview-shell">
      <div className="content dg-preview-intro">
        <span className="dg-preview-pill">Isolated preview · Not active on live header</span>
        <h1>Full-Screen Menu Concept</h1>
        <p>
          Standalone navigation concept preserving Dayangaram’s minimal top bar while giving
          returning fans and quick buyers one-tap access to every storefront route.
        </p>
        <div className="dg-preview-actions">
          <button
            ref={triggerRef}
            type="button"
            className="cta dark"
            aria-expanded={open}
            aria-controls="dg-menu-preview-overlay"
            onClick={() => setOpen(true)}
          >
            <Menu size={18} strokeWidth={2} aria-hidden="true" />
            <span>Open menu preview</span>
          </button>
          <Link to={ROUTES.home} className="cta outline">
            Back to live homepage
          </Link>
        </div>
      </div>

      {open && (
        <div
          id="dg-menu-preview-overlay"
          className="dg-menu-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Dayangaram full-screen navigation preview"
        >
          <div className="dg-menu-bar">
            <span className="dg-menu-vjs">VJS · Concept</span>
            <Link
              to={ROUTES.home}
              className="dg-menu-brand"
              aria-label="Dayangaram home"
              onClick={() => setOpen(false)}
            >
              <TitleArt />
            </Link>
            <div className="dg-menu-bar-right">
              <Link
                to={ROUTES.cart}
                className="dg-menu-icon-link"
                aria-label="Go to shopping bag"
                onClick={() => setOpen(false)}
              >
                <ShoppingBag size={18} strokeWidth={1.9} aria-hidden="true" />
                <span>Bag</span>
              </Link>
              <button
                ref={closeRef}
                type="button"
                className="dg-menu-close"
                aria-label="Close menu preview"
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <X size={20} strokeWidth={2.2} aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>
          </div>

          <div className="dg-menu-body">
            <nav aria-label="Full-screen menu preview links" className="dg-menu-nav">
              <ul>
                {MENU_ITEMS.map((item, idx) => {
                  const isActive = idx === activeIdx;
                  return (
                    <li key={item.num}>
                      <Link
                        to={item.to}
                        className={`dg-menu-link ${isActive ? 'is-active' : ''}`}
                        onMouseEnter={() => setActiveIdx(idx)}
                        onFocus={() => setActiveIdx(idx)}
                        onClick={() => setOpen(false)}
                      >
                        <span className="dg-menu-num" aria-hidden="true">
                          {item.num}
                        </span>
                        <span className="dg-menu-copy">
                          <strong>{item.label}</strong>
                          <small>{item.sub}</small>
                        </span>
                        <ArrowUpRight size={22} strokeWidth={2} aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <aside className="dg-menu-stage" aria-hidden="true">
              <div className="dg-menu-frame">
                <img src={activeItem.image} alt="" />
                <div className="dg-menu-caption">
                  <span>{activeItem.num} / 07</span>
                  <strong>{activeItem.label}</strong>
                </div>
              </div>
            </aside>
          </div>

          <div className="dg-menu-foot">
            <span>Preview only · Press Esc to close</span>
            <Link to={ROUTES.drop} className="dg-menu-shop-cta" onClick={() => setOpen(false)}>
              Shop the Drop <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
};
