import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { ASSET_PATHS } from '../config';
import {
  FOOTER_NAV,
  PEEK_FOOTER_COPY,
  PEEK_FOOTER_QUIPS,
  ROUTES,
} from '../config/navigation';
import { PEEK_FOOTER_MOTION } from '../features/cinematic/motionConfig';
import { useCartStore } from '../features/cart/cartStore';
import { useReducedMotion } from '../hooks/useStoreQueries';
import { TitleArt } from './TitleArt';

export const PeekingFooter: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const showFlash = useCartStore((s) => s.showFlash);

  const footerRef = useRef<HTMLElement>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const waveTimerRef = useRef<number | null>(null);

  const [revealed, setRevealed] = useState(false);
  const [excited, setExcited] = useState(false);
  const [waving, setWaving] = useState(false);
  const [quipIdx, setQuipIdx] = useState(0);
  const [bubbleOpen, setBubbleOpen] = useState(false);

  // Reveal VJ & the shaka hand smoothly as soon as the footer enters view
  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    if (reducedMotion) {
      el.style.setProperty('--peek-p', '1');
      setRevealed(true);
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      el.style.setProperty('--peek-p', '1');
      setRevealed(true);
      return;
    }

    let rafId = 0;
    const updateScrollProgress = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 720;
      // Map footer entry from bottom of viewport -> 75% visible into [0, 1]
      const raw = (vh - rect.top) / Math.max(220, rect.height * 0.72);
      const clamped = Math.max(0, Math.min(1, raw));
      // Smoothstep easing for buttery organic peek
      const eased = clamped * clamped * (3 - 2 * clamped);
      el.style.setProperty('--peek-p', eased.toFixed(3));
      if (clamped >= PEEK_FOOTER_MOTION.revealThreshold) {
        setRevealed(true);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScrollProgress);
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          setRevealed(true);
          onScroll();
        }
      },
      { threshold: [0, PEEK_FOOTER_MOTION.revealThreshold, 0.35] }
    );

    io.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateScrollProgress();

    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Cleanup interaction timers on unmount
  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
      if (waveTimerRef.current !== null) window.clearTimeout(waveTimerRef.current);
    };
  }, []);

  // Direct DOM CSS-variable parallax — zero React re-renders on pointer move
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const el = footerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    el.style.setProperty('--peek-mx', `${(nx * PEEK_FOOTER_MOTION.maxParallaxX).toFixed(2)}px`);
    el.style.setProperty('--peek-rot', `${(nx * PEEK_FOOTER_MOTION.maxTiltDeg).toFixed(2)}deg`);
    el.style.setProperty('--peek-sun-x', `${(nx * PEEK_FOOTER_MOTION.sunParallaxX).toFixed(2)}px`);
  };

  const handlePointerLeave = () => {
    const el = footerRef.current;
    if (el) {
      el.style.setProperty('--peek-mx', '0px');
      el.style.setProperty('--peek-rot', '0deg');
      el.style.setProperty('--peek-sun-x', '0px');
    }
    setExcited(false);
  };

  const scheduleBubbleHide = () => {
    if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => {
      setBubbleOpen(false);
    }, PEEK_FOOTER_MOTION.bubbleAutoHideMs);
  };

  const handleVjClick = () => {
    setQuipIdx((prev) => (bubbleOpen ? (prev + 1) % PEEK_FOOTER_QUIPS.length : prev));
    setBubbleOpen(true);
    setExcited(true);
    scheduleBubbleHide();
  };

  const handleShakaClick = () => {
    setWaving(false);
    window.requestAnimationFrame(() => setWaving(true));
    if (waveTimerRef.current !== null) window.clearTimeout(waveTimerRef.current);
    waveTimerRef.current = window.setTimeout(() => setWaving(false), PEEK_FOOTER_MOTION.waveDurationMs);
    showFlash(PEEK_FOOTER_COPY.shakaFlash);
  };

  const handleBackToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const activeQuip = PEEK_FOOTER_QUIPS[quipIdx];

  return (
    <footer
      ref={footerRef}
      className={`dg-peek-footer ${revealed ? 'is-revealed' : ''} ${excited ? 'is-excited' : ''}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="dg-peek-arch" aria-hidden="true" />
      <div className="dg-peek-top">
        <nav aria-label="Footer navigation">
          {FOOTER_NAV.map((item) => (
            <Link key={item.to} to={item.to}>
              {item.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          className="dg-peek-top-btn"
          onClick={handleBackToTop}
          aria-label="Scroll back to top"
        >
          <ArrowUp size={15} strokeWidth={2.4} aria-hidden="true" />
          <span>{PEEK_FOOTER_COPY.backToTopLabel}</span>
        </button>
      </div>

      <div className="dg-peek-stage">
        <div
          className={`dg-peek-bubble ${bubbleOpen || excited ? 'is-open' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span>{activeQuip.text}</span>
          {activeQuip.to && activeQuip.ctaLabel && (
            <Link
              to={activeQuip.to}
              className="dg-peek-bubble-link"
              onClick={() => setBubbleOpen(false)}
            >
              {activeQuip.ctaLabel}
              <ArrowUpRight size={13} strokeWidth={2.4} aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="dg-peek-window">
          <div className="dg-peek-sun" aria-hidden="true" />
          <div className="dg-peek-orbit" aria-hidden="true" />

          <button
            type="button"
            className="dg-peek-vj"
            aria-label={PEEK_FOOTER_COPY.vjAriaLabel}
            onMouseEnter={() => {
              setExcited(true);
              setBubbleOpen(true);
              scheduleBubbleHide();
            }}
            onMouseLeave={() => setExcited(false)}
            onFocus={() => {
              setExcited(true);
              setBubbleOpen(true);
            }}
            onBlur={() => setExcited(false)}
            onClick={handleVjClick}
          >
            <picture>
              <source
                media="(max-width:860px)"
                srcSet={`${ASSET_PATHS.leadThumb} 580w, ${ASSET_PATHS.lead} 1220w`}
                sizes="(max-width:860px) 289px, 490px"
              />
              <img
                src={ASSET_PATHS.vjlight}
                alt="VJ Siddhu peeking over the Dayangaram title"
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </picture>
          </button>

          <button
            type="button"
            className={`dg-peek-shaka ${waving ? 'is-waving' : ''}`}
            aria-label={PEEK_FOOTER_COPY.shakaAriaLabel}
            onClick={handleShakaClick}
          >
            <span className="dg-peek-glint" aria-hidden="true" />
            <img
              src={ASSET_PATHS.shakaThumb}
              srcSet={`${ASSET_PATHS.shakaThumb} 240w, ${ASSET_PATHS.shaka} 360w`}
              sizes="(max-width:860px) 80px, 120px"
              alt="Adavadi shaka hand with red watch"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </button>
        </div>

        <div className="dg-peek-ledge">
          <Link to={ROUTES.home} className="dg-peek-wordmark" aria-label="Dayangaram home">
            <TitleArt />
          </Link>
        </div>
      </div>

      <div className="foot">
        <span>{PEEK_FOOTER_COPY.copyright}</span>
        <span>{PEEK_FOOTER_COPY.seller}</span>
        <span>
          {PEEK_FOOTER_COPY.creditPrefix}
          <Link to={ROUTES.staffLogin} className="dg-peek-staff-link">
            {PEEK_FOOTER_COPY.staffLabel}
          </Link>
        </span>
      </div>
    </footer>
  );
};
