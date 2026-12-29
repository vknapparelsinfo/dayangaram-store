import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ASSET_PATHS } from '../../config';
import { useReducedMotion } from '../../hooks/useStoreQueries';
import { useCartStore } from '../cart/cartStore';
import { createIntroRenderer } from './introRenderer';
import { INTRO_MOTION } from './motionConfig';

const DURATION = INTRO_MOTION.fullDuration;
const SHORT_DURATION = INTRO_MOTION.shortDuration;

export const IntroCanvas: React.FC<{ isHomeRoute: boolean }> = ({ isHomeRoute }) => {
  const reducedMotion = useReducedMotion();
  const replayNonce = useCartStore((s) => s.replayNonce);
  const setIntroActive = useCartStore((s) => s.setIntroActive);

  const [visible, setVisible] = useState(false);
  const [done, setDone] = useState(false);
  const [isShortIntro, setIsShortIntro] = useState(false);
  const [muted, setMuted] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [progress, setProgress] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const activeRef = useRef(false);
  const dismissedRef = useRef(false);
  const mutedRef = useRef(false);
  const elapsedRef = useRef(0);

  const stopAudio = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    try {
      a.pause();
      a.currentTime = 0;
    } catch {
      // ignore
    }
  }, []);

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    activeRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopAudio();
    try {
      sessionStorage.setItem(INTRO_MOTION.storageKeys.sessionSeen, '1');
      localStorage.setItem(INTRO_MOTION.storageKeys.localSeen, '1');
    } catch {
      // ignore
    }
    document.body.classList.remove('vjs-loading');
    setDone(true);
    setIntroActive(false);
    setTimeout(() => {
      if (!activeRef.current) setVisible(false);
    }, INTRO_MOTION.dismissFadeMs);
  }, [setIntroActive, stopAudio]);

  // Auto-play full intro on open (new session), or short logo splash on reload
  useEffect(() => {
    if (!isHomeRoute || reducedMotion) return;
    let reloadedInSession: boolean;
    try {
      reloadedInSession = sessionStorage.getItem(INTRO_MOTION.storageKeys.sessionSeen) === '1';
    } catch {
      reloadedInSession = false;
    }
    dismissedRef.current = false;
    setIsShortIntro(reloadedInSession);
    setVisible(true);
    setDone(false);
    setIntroActive(true);
  }, [isHomeRoute, reducedMotion, setIntroActive]);

  // Replay trigger
  useEffect(() => {
    if (replayNonce > 0) {
      dismissedRef.current = false;
      setIsShortIntro(false);
      setVisible(true);
      setDone(false);
      setIntroActive(true);
    }
  }, [replayNonce, setIntroActive]);

  // Dismiss if navigating away from home
  useEffect(() => {
    if (!isHomeRoute && activeRef.current) {
      dismiss();
    }
  }, [isHomeRoute, dismiss]);

  useEffect(() => {
    if (!visible || dismissedRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const headImg = new Image();
    let headReady = false;
    headImg.onload = () => {
      headReady = true;
    };
    headImg.src = ASSET_PATHS.head;

    const audio = new Audio(ASSET_PATHS.introMp3);
    audio.preload = 'auto';
    audioRef.current = audio;

    let vw = window.innerWidth || 1280;
    let vh = window.innerHeight || 720;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      vw = window.innerWidth || 1280;
      vh = window.innerHeight || 720;
      dpr = Math.min(
        window.devicePixelRatio || 1,
        vw < INTRO_MOTION.mobileBreakpoint ? INTRO_MOTION.mobileDprCap : INTRO_MOTION.desktopDprCap
      );
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
    };
    resize();

    const activeDuration = isShortIntro ? SHORT_DURATION : DURATION;

    const renderFrame = createIntroRenderer(ctx, headImg, () => ({
      headReady,
      vw,
      vh,
      dpr,
      isMobilePortrait: vw < 860 && vw < vh,
      shortIntro: isShortIntro,
    }));

    activeRef.current = true;
    mutedRef.current = isShortIntro;
    setMuted(isShortIntro);
    setAutoplayBlocked(false);
    document.body.classList.add('vjs-loading');

    const tryPlay = () => {
      if (mutedRef.current || isShortIntro) return;
      audio.volume = 1;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => setAutoplayBlocked(false)).catch(() => setAutoplayBlocked(true));
      }
    };
    tryPlay();

    let startTs = 0;
    const tick = (now: number) => {
      if (!activeRef.current) return;
      if (!startTs) startTs = now;
      const elapsed = Math.max(0, (now - startTs) / 1000);
      elapsedRef.current = elapsed;
      const pct = Math.min(1, Math.max(0, elapsed / activeDuration));
      setProgress(Math.round(pct * 100));

      if (!mutedRef.current && !isShortIntro && elapsed > activeDuration - INTRO_MOTION.audioFadeTailSec) {
        try {
          audio.volume = Math.max(
            0,
            Math.min(1, (activeDuration - elapsed) / INTRO_MOTION.audioFadeTailSec)
          );
        } catch {
          // ignore
        }
      }

      const timelineT = isShortIntro
        ? Math.min(elapsed, activeDuration)
        : Math.min(
            elapsed * (INTRO_MOTION.rendererTimelineDuration / INTRO_MOTION.fullDuration),
            INTRO_MOTION.rendererTimelineDuration
          );
      renderFrame(timelineT);
      if (elapsed >= activeDuration) {
        dismiss();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    const onVis = () => {
      if (document.hidden && activeRef.current) {
        stopAudio();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeRef.current) dismiss();
    };
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    document.addEventListener('keydown', onKey);

    return () => {
      activeRef.current = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      stopAudio();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('vjs-loading');
    };
  }, [visible, replayNonce, isShortIntro, dismiss, stopAudio]);

  const toggleSound = () => {
    const audio = audioRef.current;
    if (autoplayBlocked && audio) {
      mutedRef.current = false;
      setMuted(false);
      audio.currentTime = Math.min(elapsedRef.current, DURATION - 0.2);
      audio.play().then(() => setAutoplayBlocked(false)).catch(() => setAutoplayBlocked(true));
      return;
    }
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setMuted(nextMuted);
    if (audio) {
      if (nextMuted) audio.pause();
      else {
        audio.currentTime = Math.min(elapsedRef.current, DURATION - 0.2);
        audio.play().catch(() => {});
      }
    }
  };

  if (!visible) return null;

  return (
    <div
      id="vjs-loader"
      className={`${done ? 'vjs-done ' : ''}${isShortIntro ? 'short-intro' : ''}`.trim()}
      role="dialog"
      aria-label="VJ Siddhu Vlogs intro"
      aria-modal="true"
    >
      <canvas ref={canvasRef} id="vjs-canvas" />
      {isShortIntro && (
        <div className="vjs-reload-logo">
          <img src={ASSET_PATHS.vlogs} alt="VJ Siddhu Vlogs" />
        </div>
      )}
      <div className="vjs-hud">
        {!isShortIntro && (
          <button
            type="button"
            id="vjs-sound"
            className={`vjs-pill ${autoplayBlocked && !muted ? 'vjs-pulse' : ''}`}
            aria-label="Toggle intro sound"
            onClick={toggleSound}
          >
            {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
            <span id="vjs-sound-txt">
              {autoplayBlocked && !muted ? 'Tap for Sound' : muted ? 'Muted' : 'Sound On'}
            </span>
          </button>
        )}

        <button
          type="button"
          id="vjs-skip"
          className="vjs-pill"
          aria-label="Skip intro"
          onClick={dismiss}
        >
          Skip Intro ›
        </button>
      </div>

      <div className="vjs-progress-wrap">
        <div className="vjs-progress-meta">
          <span>Loading Store</span>
          <span id="vjs-pct">{progress}%</span>
        </div>
        <div className="vjs-progress-track">
          <div id="vjs-bar-fill" className="vjs-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
};
