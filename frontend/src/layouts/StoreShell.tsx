import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ShoppingBag, X } from 'lucide-react';
import { TitleArt } from '../components/TitleArt';
import { ModalDialog } from '../components/ModalDialog';
import { PeekingFooter } from '../components/PeekingFooter';
import { FullScreenMenu } from '../components/FullScreenMenu';
import { RETURN_BAR_LINKS } from '../config/navigation';
import { BagDrawer } from '../features/cart/BagDrawer';
import { useCartStore } from '../features/cart/cartStore';
import { IntroCanvas } from '../features/cinematic/IntroCanvas';
import { INTRO_MOTION } from '../features/cinematic/motionConfig';
import { useProductCardHoverZoom } from '../features/cinematic/useInteractiveEffects';
import { useReducedMotion } from '../hooks/useStoreQueries';

export const StoreShell: React.FC = () => {
  useProductCardHoverZoom();
  const location = useLocation();
  const reducedMotion = useReducedMotion();
  const lines = useCartStore((s) => s.lines);
  const setBagOpen = useCartStore((s) => s.setBagOpen);
  const flashMessage = useCartStore((s) => s.flashMessage);
  const triggerReplayIntro = useCartStore((s) => s.triggerReplayIntro);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const [returnBarDismissed, setReturnBarDismissed] = useState(false);
  const [showReturnBar, setShowReturnBar] = useState(false);
  const [hideReturnBarInStory, setHideReturnBarInStory] = useState(false);
  const [inHeroTop, setInHeroTop] = useState(true);

  const bagCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const prevBagCountRef = useRef(bagCount);
  const [bagBumpKey, setBagBumpKey] = useState(0);

  useEffect(() => {
    if (bagCount !== prevBagCountRef.current) {
      prevBagCountRef.current = bagCount;
      setBagBumpKey((k) => k + 1);
    }
  }, [bagCount]);
  const isHome = location.pathname === '/';
  const hideReturnBar =
    location.pathname.startsWith('/products') ||
    location.pathname.startsWith('/cart') ||
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/payment') ||
    location.pathname.startsWith('/waiting-room');

  useEffect(() => {
    if (location.hash === '#shop') {
      const target = document.getElementById('shop');
      if (target) {
        const timer = window.setTimeout(() => {
          target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        }, 60);
        return () => window.clearTimeout(timer);
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    let seen: boolean;
    try {
      seen = localStorage.getItem(INTRO_MOTION.storageKeys.localSeen) === '1';
    } catch {
      seen = false;
    }
    if (seen && !returnBarDismissed) {
      const t = setTimeout(() => setShowReturnBar(true), 380);
      return () => clearTimeout(t);
    }
  }, [location.pathname, location.hash, returnBarDismissed, reducedMotion]);

  useEffect(() => {
    if (!isHome) {
      setHideReturnBarInStory(false);
      setInHeroTop(false);
      return;
    }
    const updateScrollState = () => {
      const story = document.querySelector<HTMLElement>('.story');
      if (!story) {
        setHideReturnBarInStory(false);
        setInHeroTop(true);
        return;
      }
      const travel = Math.max(1, story.offsetHeight - window.innerHeight);
      const y = window.scrollY;
      setInHeroTop(y <= 80);
      // Hide floating quick bar while scrolling through Act 2 & Act 3 so it never overlaps the Act 3 shirt switcher.
      setHideReturnBarInStory(y > 80 && y < travel - 40);
    };
    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [isHome]);

  const returnBarVisible = showReturnBar && !returnBarDismissed && !hideReturnBar && !hideReturnBarInStory;

  useEffect(() => {
    document.body.classList.toggle('dg-return-bar-open', returnBarVisible);
    document.body.classList.toggle('dg-home-hero', isHome && inHeroTop);
    return () => {
      document.body.classList.remove('dg-return-bar-open');
      document.body.classList.remove('dg-home-hero');
    };
  }, [returnBarVisible, isHome, inHeroTop]);

  return (
    <>
      <IntroCanvas isHomeRoute={isHome} />
      <a href="#main" className="skip">
        Skip to content
      </a>

      <header className={isHome ? '' : 'solid'}>
        <div className="head-left">
          <Link to="/" className="vjs-mini" aria-label="VJS — VJ Siddhu Vlogs home">
            VJS
          </Link>
        </div>

        <Link to="/" className="brand" aria-label="Dayangaram home">
          <TitleArt />
        </Link>

        <div className="tools head-right">
          <button
            type="button"
            aria-label="Open bag"
            className="bag"
            onClick={() => setBagOpen(true)}
          >
            <ShoppingBag size={20} strokeWidth={1.8} aria-hidden="true" />
            <span>Bag</span> (
            <b id="count" key={bagBumpKey} className={bagBumpKey > 0 ? 'dg-bag-bump' : undefined}>
              {bagCount}
            </b>
            )
          </button>

          <button
            ref={menuTriggerRef}
            type="button"
            className="burger"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="dg-fullscreen-menu"
            onClick={() => setMenuOpen(true)}
          >
            <i aria-hidden="true" />
            <i aria-hidden="true" />
          </button>
        </div>
      </header>

      <FullScreenMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpenBag={() => setBagOpen(true)}
        bagCount={bagCount}
        triggerRef={menuTriggerRef}
      />

      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>

      <PeekingFooter />

      <BagDrawer />
      <ModalDialog />

      <div id="flash" role="status" className={flashMessage ? 'on' : ''}>
        {flashMessage ?? ''}
      </div>

      <aside
        id="returnBar"
        className={returnBarVisible ? 'show' : ''}
        aria-label="Quick jump for returning visitors"
      >
        <span className="rb-tag">Welcome back</span>
        {RETURN_BAR_LINKS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={item.mobileKeep ? undefined : 'rb-desk-only'}
            onClick={(e) => {
              if (item.to === '/drop' && isHome) {
                const shop = document.getElementById('shop');
                if (shop) {
                  e.preventDefault();
                  shop.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
                }
              }
            }}
          >
            <span className="rb-label-desk">{item.label}</span>
            <span className="rb-label-mob">{item.mobileLabel}</span>
          </Link>
        ))}
        <button
          type="button"
          className="rb-btn"
          id="rb-replay"
          onClick={() => {
            setShowReturnBar(false);
            triggerReplayIntro();
          }}
        >
          <span className="rb-label-desk">Replay Intro</span>
          <span className="rb-label-mob">Replay</span>
        </button>
        <button
          type="button"
          className="rb-close"
          id="rb-close"
          aria-label="Dismiss quick bar"
          onClick={() => setReturnBarDismissed(true)}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </aside>
    </>
  );
};
