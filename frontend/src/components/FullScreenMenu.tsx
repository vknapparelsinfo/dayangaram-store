import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ShoppingBag, X } from 'lucide-react';
import { ASSET_PATHS } from '../config';
import { ROUTES } from '../config/navigation';
import { useReducedMotion } from '../hooks/useStoreQueries';
import { TitleArt } from './TitleArt';

interface MenuItem {
  num: string;
  label: string;
  sub: string;
  to: string;
  action?: 'story' | 'shop';
  image: string;
  alt: string;
}

const MENU_ITEMS: MenuItem[] = [
  {
    num: '01',
    label: 'Home',
    sub: 'Opening frame & featured drop',
    to: ROUTES.home,
    action: 'story',
    image: ASSET_PATHS.vjlight,
    alt: 'VJ Siddhu portrait on warm cream poster background',
  },
  {
    num: '02',
    label: 'Story',
    sub: 'Three-act cinematic journey',
    to: ROUTES.home,
    action: 'story',
    image: ASSET_PATHS.shaka,
    alt: 'Iconic shaka hand and watch artwork',
  },
  {
    num: '03',
    label: 'Shop the Drop',
    sub: 'Fan Tee & numbered Limited Edition',
    to: `${ROUTES.home}#shop`,
    action: 'shop',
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

interface FullScreenMenuProps {
  open: boolean;
  onClose: () => void;
  onOpenBag: () => void;
  bagCount: number;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

export const FullScreenMenu: React.FC<FullScreenMenuProps> = ({
  open,
  onClose,
  onOpenBag,
  bagCount,
  triggerRef,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(2);
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        triggerRef.current?.focus();
        return;
      }
      if (e.key === 'Tab' && overlayRef.current) {
        const focusable = Array.from(
          overlayRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, triggerRef]);

  if (!open) return null;

  const activeItem = MENU_ITEMS[activeIdx] ?? MENU_ITEMS[0];

  const handleCloseAndRestore = () => {
    onClose();
    triggerRef.current?.focus();
  };

  const handleJump = (e: React.MouseEvent, action?: 'story' | 'shop') => {
    if (action === 'shop') {
      e.preventDefault();
      onClose();
      if (location.pathname === '/') {
        const el = document.getElementById('shop');
        if (el) {
          el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
          return;
        }
      }
      navigate(`${ROUTES.home}#shop`);
      return;
    }
    if (action === 'story') {
      e.preventDefault();
      onClose();
      if (location.pathname === '/') {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      } else {
        navigate(ROUTES.home);
      }
      return;
    }
    onClose();
  };

  return (
    <div
      id="dg-fullscreen-menu"
      ref={overlayRef}
      className="dg-menu-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
    >
      <div className="dg-menu-bar">
        <span className="dg-menu-vjs">VJ Siddhu Vlogs</span>
        <Link
          to={ROUTES.home}
          className="dg-menu-brand"
          aria-label="Dayangaram home"
          onClick={(e) => handleJump(e, 'story')}
        >
          <TitleArt />
        </Link>
        <div className="dg-menu-bar-right">
          <button
            type="button"
            className="dg-menu-icon-link"
            aria-label={`Open bag (${bagCount} items)`}
            onClick={() => {
              onClose();
              onOpenBag();
            }}
          >
            <ShoppingBag size={18} strokeWidth={1.9} aria-hidden="true" />
            <span>Bag ({bagCount})</span>
          </button>
          <button
            ref={closeRef}
            type="button"
            className="dg-menu-close"
            aria-label="Close menu"
            onClick={handleCloseAndRestore}
          >
            <X size={20} strokeWidth={2.2} aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>
      </div>

      <div className="dg-menu-body">
        <nav aria-label="Main navigation" className="dg-menu-nav">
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
                    onClick={(e) => handleJump(e, item.action)}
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
        <span>Official Dayangaram Film Merchandise · Press Esc to close</span>
        <Link
          to={`${ROUTES.home}#shop`}
          className="dg-menu-shop-cta"
          onClick={(e) => handleJump(e, 'shop')}
        >
          Shop the Drop <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
};
