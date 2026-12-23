import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ShoppingBag, X } from 'lucide-react';
import { TitleArt } from '../components/TitleArt';
import { ModalDialog } from '../components/ModalDialog';
import { FOOTER_NAV, RETURN_BAR_LINKS } from '../config/navigation';
import { BagDrawer } from '../features/cart/BagDrawer';
import { useCartStore } from '../features/cart/cartStore';
import { IntroCanvas } from '../features/cinematic/IntroCanvas';
import { INTRO_MOTION } from '../features/cinematic/motionConfig';
import { useProductCardHoverZoom } from '../features/cinematic/useInteractiveEffects';

export const StoreShell: React.FC = () => {
  useProductCardHoverZoom();
  const location = useLocation();
  const lines = useCartStore((s) => s.lines);
  const setBagOpen = useCartStore((s) => s.setBagOpen);
  const flashMessage = useCartStore((s) => s.flashMessage);
  const triggerReplayIntro = useCartStore((s) => s.triggerReplayIntro);

  const [returnBarDismissed, setReturnBarDismissed] = useState(false);
  const [showReturnBar, setShowReturnBar] = useState(false);

  const bagCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const isHome = location.pathname === '/';
  const hideReturnBar =
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/payment') ||
    location.pathname.startsWith('/waiting-room');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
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
  }, [location.pathname, returnBarDismissed]);

  return (
    <>
      <IntroCanvas isHomeRoute={isHome} />
      <a href="#main" className="skip">
        Skip to content
      </a>

      <header className={isHome ? '' : 'solid'}>
        <div className="head-left">
          <Link to="/" className="vjs-mini" aria-label="VJ Siddhu Vlogs">
            VJS
          </Link>
        </div>

        <Link to="/" className="brand" aria-label="Dayangaram home">
          <TitleArt />
        </Link>

        <button
          type="button"
          aria-label="Open bag"
          className="bag"
          onClick={() => setBagOpen(true)}
        >
          <ShoppingBag size={20} strokeWidth={1.8} aria-hidden="true" />
          <span>Bag</span> (<b id="count">{bagCount}</b>)
        </button>
      </header>

      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>

      <footer>
        <nav aria-label="Footer navigation">
          {FOOTER_NAV.map((item) => (
            <Link key={item.to} to={item.to}>
              {item.label}
            </Link>
          ))}
        </nav>
        <Link to="/" aria-label="Dayangaram home">
          <TitleArt />
        </Link>
        <div className="foot">
          <span>© Dayangaram · Official Film Merchandise</span>
          <span>Sold by Tresora · Operated by VKN Apparels</span>
          <span>
            Website by VKN Nextgen ·{' '}
            <Link to="/staff/login" style={{ textDecoration: 'underline' }}>
              Staff Portal
            </Link>
          </span>
        </div>
      </footer>

      <BagDrawer />
      <ModalDialog />

      <div id="flash" role="status" className={flashMessage ? 'on' : ''}>
        {flashMessage ?? ''}
      </div>

      <aside
        id="returnBar"
        className={showReturnBar && !returnBarDismissed && !hideReturnBar ? 'show' : ''}
        aria-label="Quick jump for returning visitors"
      >
        <span className="rb-tag">Welcome back</span>
        {RETURN_BAR_LINKS.map((item) => (
          <Link key={item.to} to={item.to}>
            {item.label}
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
          Replay Intro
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
