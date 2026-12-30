import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ASSET_PATHS, DEFAULT_PRODUCTS } from '../../config';
import { usePublicSettings, useReducedMotion } from '../../hooks/useStoreQueries';
import { useCartStore } from '../cart/cartStore';
import { ActOne } from './ActOne';
import { ActTwo } from './ActTwo';
import { ActThree } from './ActThree';
import { StoryTransition } from './StoryTransition';
import { STORY_MOTION } from './motionConfig';
import { clamp01, fadeEl, lerpNum, limit, shift, smooth, transformEl } from './storyMath';
import {
  bindDepthSurface,
  bindDesktopParallax,
  initJourney3DAndVanta,
} from './useInteractiveEffects';

gsap.registerPlugin(ScrollTrigger);

const CHAPTER_TIMES = STORY_MOTION.chapterTimes;
const DURATION = STORY_MOTION.duration;
const ACTS = STORY_MOTION.acts;
const JOURNEY_LABELS = ['01 · The Spark', '02 · Adavadi Gang', '03 · Wear the Film'] as const;

export const StoryStage: React.FC = () => {
  const { data: settings } = usePublicSettings();
  const reducedMotion = useReducedMotion();
  const openModal = useCartStore((s) => s.openModal);

  const products = settings?.products ?? DEFAULT_PRODUCTS;
  const fanItem = products['fan-tee'];
  const limitedItem = products['limited-edition'];

  const [activeChapter, setActiveChapter] = useState(0);
  const [ratio, setRatio] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [whisper, setWhisper] = useState<string>(STORY_MOTION.whispers.spark);

  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const manualRef = useRef(false);
  const ratioRef = useRef(0);
  const spinRigRef = useRef<HTMLDivElement>(null);
  const dressRef = useRef<HTMLDivElement>(null);
  const flavorWheelRef = useRef<HTMLDivElement>(null);
  const flavorWordRef = useRef<HTMLDivElement>(null);
  const spinTweenRef = useRef<gsap.core.Tween | null>(null);
  const activeChapterRef = useRef(0);
  const whisperRef = useRef<string>(STORY_MOTION.whispers.spark);
  const journeyFxRef = useRef<ReturnType<typeof initJourney3DAndVanta> | null>(null);

  const isLimited = ratio >= 0.5;
  const activeProduct = isLimited ? limitedItem : fanItem;

  const paintRatio = (p: number) => {
    const clamped = limit(p);
    if (Math.abs(ratioRef.current - clamped) < STORY_MOTION.ratioEpsilon) return;
    ratioRef.current = clamped;
    setRatio(clamped);
  };

  const triggerSpin = (target: number) => {
    spinTweenRef.current?.kill();
    manualRef.current = true;
    setShowBack(false);

    if (reducedMotion) {
      paintRatio(target);
      return;
    }

    const origin = ratioRef.current;
    const dir = target >= origin ? 1 : -1;
    setSpinning(true);
    journeyFxRef.current?.burst();
    let swapped = false;
    const state = { u: 0 };

    spinTweenRef.current = gsap.to(state, {
      u: 1,
      duration: STORY_MOTION.spinDurationSec,
      ease: 'none',
      onUpdate: () => {
        const u = state.u;
        let tx: number, ty: number, tz = 0, ry: number, rz: number, sc: number;
        if (u < 0.12) {
          const a = smooth(u / 0.12);
          ry = -dir * 16 * a;
          rz = dir * 4.5 * a;
          sc = 1 - 0.045 * a;
          ty = 6 * a;
          tx = -dir * 12 * a;
        } else if (u < 0.5) {
          const a = smooth((u - 0.12) / 0.38);
          ry = dir * (-16 + 106 * a);
          rz = dir * (4.5 - 13.5 * a);
          sc = 0.955 + 0.125 * a;
          ty = 6 - 28 * a;
          tx = dir * (-12 + 54 * a);
          tz = 40 * a;
        } else {
          if (!swapped) {
            swapped = true;
            paintRatio(target);
          }
          const raw = (u - 0.5) / 0.5;
          const spring = raw < 1 ? 1 - Math.pow(2, -9 * raw) * Math.cos(raw * Math.PI * 1.65) : 1;
          ry = dir * (-90 * (1 - spring));
          rz = dir * (9 * (1 - spring));
          sc = 1.08 - 0.08 * spring;
          ty = -22 * (1 - spring);
          tx = dir * (-52 * (1 - spring));
          tz = 40 * (1 - spring);
        }

        if (spinRigRef.current) {
          spinRigRef.current.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,${tz.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        }
        if (flavorWheelRef.current) {
          flavorWheelRef.current.style.transform = `rotate(${(origin * 180 + dir * 180 * u).toFixed(1)}deg) scale(${(1 + Math.sin(Math.PI * u) * 0.11).toFixed(3)})`;
        }
        if (flavorWordRef.current) {
          const wordShift = u < 0.5 ? dir * -90 * smooth(u / 0.5) : dir * 90 * (1 - smooth((u - 0.5) / 0.5));
          const wordOp = u < 0.5 ? 1 - smooth(u / 0.45) : smooth((u - 0.52) / 0.48);
          flavorWordRef.current.style.transform = `translate(calc(-50% + ${wordShift.toFixed(1)}px),-52%) scale(${(0.96 + 0.06 * wordOp).toFixed(3)})`;
          flavorWordRef.current.style.opacity = String(wordOp.toFixed(3));
        }
      },
      onComplete: () => {
        setSpinning(false);
        if (spinRigRef.current) {
          spinRigRef.current.style.transform = 'translate3d(0,0,0) rotateY(0deg) rotateZ(0deg) scale(1)';
        }
        if (flavorWordRef.current) {
          flavorWordRef.current.style.transform = 'translate(-50%,-52%) scale(1)';
          flavorWordRef.current.style.opacity = '1';
        }
        paintRatio(target);
      },
    });
  };

  const handleSlideRatio = (nextRatio: number) => {
    manualRef.current = true;
    setShowBack(false);
    paintRatio(nextRatio);
  };

  const jumpToShop = () => {
    const shop = document.getElementById('shop');
    if (!shop) return;
    if (reducedMotion) {
      shop.scrollIntoView({ behavior: 'auto', block: 'start' });
      return;
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(shop, { offset: -84, duration: 0.95 });
    } else {
      shop.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const jumpToChapter = (idx: number) => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    if (!section || !pin) return;
    const travel = Math.max(1, section.offsetHeight - pin.clientHeight);
    const targetY = (travel * CHAPTER_TIMES[idx]) / DURATION;
    if (reducedMotion) {
      window.scrollTo({ top: targetY, behavior: 'instant' });
      return;
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 0.95 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    if (!section || !pin) return;

    const head = document.querySelector('header');
    let rafId = 0;
    let currentT = 0;
    let lastTs = 0;

    const ctx = gsap.context(() => {
      if (!reducedMotion && window.scrollY < 12) {
        gsap.from('.wall text', {
          xPercent: (i: number) => (i ? 9 : -9),
          duration: 1.14,
          ease: 'power3.out',
          stagger: 0.08,
          clearProps: 'transform',
        });
        gsap.from('.sun', { scale: 0.72, duration: 1.1, ease: 'power3.out', clearProps: 'transform' });
        gsap.from('.card-stock,.rightNote h1,.stroke', {
          y: 32,
          opacity: 0.25,
          duration: 0.72,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }
    }, section);

    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    let tickerFn: ((time: number) => void) | null = null;

    if (!reducedMotion && !isCoarse) {
      const lenis = new Lenis({
        ...STORY_MOTION.lenis,
        prevent: (el) => el.tagName === 'DIALOG',
      });
      lenisRef.current = lenis;
      tickerFn = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tickerFn);
      lenis.on('scroll', () => ScrollTrigger.update());
    }

    const updateFrame = (now: number) => {
      rafId = 0;
      const travel = Math.max(1, section.offsetHeight - pin.clientHeight);
      const target = reducedMotion ? 0 : DURATION * limit(window.scrollY / travel);
      const dt = lastTs ? Math.min(STORY_MOTION.maxFrameDtMs, Math.max(1, now - lastTs)) : 16;
      const dist = target - currentT;
      const pastStoryViewport = window.scrollY >= travel + pin.clientHeight * 0.35;
      if (!lastTs || Math.abs(dist) < 0.001 || pastStoryViewport) {
        currentT = target;
      } else {
        const follow =
          1 - Math.exp(-dt / (isCoarse ? STORY_MOTION.scrollFollowMs.coarse : STORY_MOTION.scrollFollowMs.fine));
        const rate = isCoarse ? STORY_MOTION.maxScrollRate.coarse : STORY_MOTION.maxScrollRate.fine;
        const maxStep = Math.min((dt / 1000) * rate, STORY_MOTION.maxFrameStep);
        const rawStep = lenisRef.current ? dist : dist * follow;
        const clampedStep = Math.sign(rawStep) * Math.min(Math.abs(rawStep), maxStep);
        currentT += clampedStep;
      }
      lastTs = now;

      const ch =
        currentT < STORY_MOTION.chapterThresholds.act1End
          ? 0
          : currentT < STORY_MOTION.chapterThresholds.act2End
          ? 1
          : 2;
      if (ch !== activeChapterRef.current) {
        activeChapterRef.current = ch;
        setActiveChapter(ch);
        journeyFxRef.current?.syncDots();
      }
      const nextWhisper =
        ch === 0
          ? currentT < 0.38
            ? STORY_MOTION.whispers.spark
            : STORY_MOTION.whispers.transition
          : ch === 1
          ? currentT < 1.05
            ? STORY_MOTION.whispers.transition
            : STORY_MOTION.whispers.gang
          : ratioRef.current < 0.5
          ? STORY_MOTION.whispers.fanTee
          : STORY_MOTION.whispers.limitedTee;
      if (nextWhisper !== whisperRef.current) {
        whisperRef.current = nextWhisper;
        setWhisper(nextWhisper);
      }

      if (head) {
        head.classList.toggle('ink', ch === 0 || ch === 2);
        head.classList.toggle('solid', window.scrollY > travel + 3);
      }
      pin.classList.toggle('light', ch === 0 || ch === 2);

      const w = pin.clientWidth;
      const h = pin.clientHeight;
      const mobile = w < 860 && h > w;
      const t = currentT;

      const q = <T extends HTMLElement>(sel: string) => pin.querySelector<T>(sel);
      const leadEl = q('.lead');
      const gangEl = q('.gang');
      const finaleEl = q('.finale');
      const meterEl = q('.progress i');
      const curtainTop = q('.cinemaCurtain i:first-child');
      const curtainBot = q('.cinemaCurtain i:last-child');
      const shakaBridge = q('.shakaBridge');
      const shakaHandWrap = q('.shakaHandWrap');
      const shakaAura = q('.shakaAura');
      const shakaWatchGlint = q('.shakaWatchGlint');
      const shakaRing = q('.shakaRing');
      const shakaBolts = pin.querySelector<SVGSVGElement>('.shakaBolts');
      const shakaBoltPaths = Array.from(pin.querySelectorAll<SVGPathElement>('.shakaBolts path'));

      transformEl(meterEl, `scaleX(${(t / DURATION).toFixed(5)})`);

      const intoGang = smooth((t - 0.28) / 0.78);
      const intoDrop = smooth((t - 1.76) / 0.84);
      const bridge = Math.max(Math.sin(Math.PI * intoGang) * 0.34, Math.sin(Math.PI * intoDrop) * 0.42);
      if (curtainTop && curtainBot) {
        const cs = bridge.toFixed(3);
        transformEl(curtainTop, `scaleY(${cs})`);
        transformEl(curtainBot, `scaleY(${cs})`);
      }

      if (shakaBridge) {
        const sbActive = t > 0.08 && t < 1.16;
        if (sbActive) {
          const sIn = smooth((t - 0.12) / 0.36);
          const sPeak = Math.sin(Math.PI * limit((t - 0.14) / 0.94));
          const sOut = smooth((t - 0.62) / 0.46);
          const sVis = clamp01(sIn * (1 - sOut * 1.04));
          shakaBridge.style.visibility = 'visible';
          fadeEl(shakaBridge, sVis > 0.002 ? 1 : 0);

          const hx = (mobile ? -8 : -14) * sOut;
          const hy = lerpNum(76, 2, sIn) + sOut * (mobile ? 26 : 20);
          const hScale = lerpNum(0.74, 1.05, sIn) - sOut * 0.42;
          const hRot = lerpNum(-11, 0, sIn) - sOut * 8;
          transformEl(
            shakaHandWrap,
            `translate3d(calc(-50% + ${hx.toFixed(2)}vw),${hy.toFixed(2)}vh,0) scale(${hScale.toFixed(3)}) rotate(${hRot.toFixed(2)}deg)`
          );
          fadeEl(shakaHandWrap, clamp01(sIn * 1.35) * (1 - smooth((t - 0.72) / 0.34)));

          if (shakaAura) {
            const aScale = 0.45 + sIn * 0.68 + sOut * 0.45;
            transformEl(
              shakaAura,
              `translate(-50%,-50%) scale(${aScale.toFixed(3)}) rotate(${(sIn * 18 + sOut * 24).toFixed(1)}deg)`
            );
            fadeEl(shakaAura, sPeak * 0.82);
          }

          if (shakaWatchGlint) {
            const wg = Math.sin(Math.PI * limit((t - 0.34) / 0.48));
            transformEl(shakaWatchGlint, `translate(-50%,-50%) scale(${(0.4 + wg * 1.25).toFixed(3)})`);
            fadeEl(shakaWatchGlint, wg * 0.92);
          }

          if (shakaRing) {
            const rp = smooth((t - 0.36) / 0.58);
            const rScale = 0.18 + rp * 3.4;
            transformEl(shakaRing, `translate(-50%,-50%) scale(${rScale.toFixed(3)})`);
            fadeEl(shakaRing, Math.sin(Math.PI * rp) * 0.88);
          }

          if (shakaBolts) {
            const bp = limit((t - 0.28) / 0.62);
            const bAlpha = Math.sin(Math.PI * bp);
            const dash = Math.round(620 * (1 - smooth(bp * 1.25)));
            shakaBolts.style.opacity = String(Math.round(bAlpha * 0.95 * 1000) / 1000);
            shakaBolts.style.transform = `scale(${(0.92 + bp * 0.18).toFixed(3)})`;
            for (const path of shakaBoltPaths) {
              path.style.strokeDashoffset = String(dash);
            }
          }
        } else {
          shakaBridge.style.visibility = 'hidden';
          fadeEl(shakaBridge, 0);
        }
      }

      const p1Dim = smooth((t - 0.08) / 0.68);
      const p1Exit = smooth((t - 0.42) / 0.56);
      const p2In = smooth((t - 0.2) / 0.76);
      if (leadEl) {
        const a = 1 - p1Exit;
        fadeEl(leadEl, a);
        leadEl.style.visibility = a > 0.002 ? 'visible' : 'hidden';
      }
      fadeEl(q('.leadDim'), p1Dim * 0.94);
      if (t < 1.12) {
        const turn = smooth((t - 0.02) / 0.9);
        const notes = 1 - smooth(t / 0.38);
        fadeEl(q('.leftNote'), notes);
        fadeEl(q('.rightNote'), notes);
        fadeEl(q('.scrollcue'), notes);
        fadeEl(q('.mast'), 1 - smooth((t - 0.16) / 0.52));
        transformEl(q('.wall'), `${shift(-0.03 * w * turn, -0.04 * h * turn)} scale(${(1 + turn * 0.13).toFixed(3)})`);
        transformEl(q('.lead .portrait'), `translateX(-50%) scale(${(1 + turn * 0.11).toFixed(3)})`);
        transformEl(q('.lead .sun'), `scale(${(1 + turn * 0.32).toFixed(3)})`);
        transformEl(q('.rightNote'), shift(0, -h * 0.045 * smooth(t / 0.48)));
        fadeEl(q('.ticket'), 1 - smooth((t - 0.48) / 0.38));
        transformEl(
          q('.ticket'),
          `${shift(w * (mobile ? 0.2 : 0.44) * turn, -h * (mobile ? 0.14 : 0.04) * turn)} scale(${(1 + turn * 1.35).toFixed(3)})`
        );
        transformEl(
          q('.hinge'),
          `perspective(1400px) rotateZ(${(-6 + 6 * turn).toFixed(2)}deg) rotateY(${(-5 + 16 * turn).toFixed(2)}deg)`
        );
      }

      // Overlap gangOut (1.80→2.28) and finaleIn (1.88→2.32) to prevent any blank frame,
      // while clearing .gangCopy before .campaign/.edition enter to eliminate overlapping text.
      const gangOut = smooth((t - 1.8) / 0.48);
      const finaleIn = smooth((t - 1.88) / 0.44);
      const gangCopyFade = 1 - smooth((t - 1.66) / 0.28);
      const finaleTextIn = smooth((t - 2.02) / 0.3);
      const gangAlpha = p2In * (1 - gangOut);
      if (gangEl) {
        fadeEl(gangEl, gangAlpha);
        gangEl.style.visibility = gangAlpha > 0.002 ? 'visible' : 'hidden';
      }
      if (t < 2.68) {
        const drift = limit((t - 0.4) / 1.85) - 0.5;
        const kb = limit((t - 0.24) / 2.1);
        transformEl(
          q('.gangBackdrop img'),
          `scale(${(1.16 - kb * 0.11).toFixed(3)}) translate3d(0,${((0.5 - kb) * 18).toFixed(1)}px,0)`
        );
        fadeEl(q('.gangCopy'), p2In * gangCopyFade);
        transformEl(q('.gangCopy'), shift(0, (1 - p2In) * 0.05 * h - gangOut * 0.05 * h - drift * h * 0.025));
        const gScale = (0.94 + p2In * 0.06 + gangOut * 0.04).toFixed(3);
        transformEl(
          q('.stillFrame'),
          `${shift((1 - p2In) * w * 0.045, -drift * h * 0.035)} perspective(1550px) rotateY(${((1 - p2In) * -6 + gangOut * 5).toFixed(2)}deg) scale(${gScale})`
        );
        transformEl(
          q('.gangWall'),
          `translate(calc(-50% + ${(drift * -84).toFixed(1)}px),calc(-50% + ${(drift * 38).toFixed(1)}px)) skewX(-6deg) scale(${(1 + gangOut * 0.1).toFixed(3)})`
        );
        transformEl(q('.gangBeams'), `translate3d(${(drift * 64).toFixed(1)}px,${(drift * -28).toFixed(1)}px,0)`);
        transformEl(
          q('.gangCard.backA'),
          `translate3d(${((1 - p2In) * -36 - drift * 30).toFixed(1)}px,${(drift * -62).toFixed(1)}px,0) rotate(${(-7 + drift * 7).toFixed(2)}deg)`
        );
        transformEl(
          q('.gangCard.backB'),
          `translate3d(${((1 - p2In) * 36 + drift * 34).toFixed(1)}px,${(drift * 56).toFixed(1)}px,0) rotate(${(5 - drift * 6).toFixed(2)}deg)`
        );
      }

      if (finaleEl) {
        fadeEl(finaleEl, finaleIn);
        finaleEl.style.visibility = finaleIn > 0.002 ? 'visible' : 'hidden';
      }
      if (t > 1.76) {
        const arrival = smooth((t - 1.88) / 0.78);
        transformEl(
          dressRef.current,
          `${shift(0, (1 - arrival) * h * 0.28)} perspective(1450px) rotateX(${((1 - arrival) * 12).toFixed(2)}deg) rotateY(${((1 - arrival) * -46).toFixed(2)}deg) rotateZ(${((1 - arrival) * -11).toFixed(2)}deg) scale(${(1 + 0.36 * (1 - arrival)).toFixed(3)})`
        );
        fadeEl(q('.campaign'), finaleTextIn);
        fadeEl(q('.edition'), finaleTextIn);
        transformEl(q('.campaign'), shift(-w * 0.1 * (1 - arrival), 0));
        transformEl(q('.edition'), shift(w * 0.09 * (1 - arrival), 0));
        if (!manualRef.current) {
          const sp = smooth((t - 2.88) / 0.78);
          paintRatio(sp);
          const arc = Math.sin(Math.PI * sp);
          const twist = -28 * arc;
          transformEl(
            spinRigRef.current,
            `translate3d(${(-18 * arc).toFixed(1)}px,${(-10 * arc).toFixed(1)}px,0) rotateY(${twist.toFixed(2)}deg) rotateZ(${(4.5 * arc).toFixed(2)}deg) scale(${(1 + 0.07 * arc).toFixed(3)})`
          );
          transformEl(flavorWheelRef.current, `rotate(${(sp * 180).toFixed(1)}deg)`);
          transformEl(flavorWordRef.current, `translate(calc(-50% + ${((sp - 0.5) * -50).toFixed(1)}px),-52%)`);
          fadeEl(flavorWordRef.current, 1);
        }
      }

      if (Math.abs(target - currentT) > 0.001) {
        rafId = requestAnimationFrame(updateFrame);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateFrame);
    };

    updateFrame(performance.now());
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    const cleanupParallax = bindDesktopParallax(pin, () => activeChapterRef.current, reducedMotion);
    const cleanupTicketDepth = bindDepthSurface(pin.querySelector<HTMLElement>('.ticket'));
    const cleanupGarmentDepth = bindDepthSurface(pin.querySelector<HTMLElement>('.garment'));
    const journeyFx = initJourney3DAndVanta(
      pin.querySelector<HTMLCanvasElement>('#journey3d'),
      pin.querySelector<HTMLElement>('.skyDots'),
      () => ({ activeChapter: activeChapterRef.current, isWhite: ratioRef.current >= 0.5 }),
      reducedMotion
    );
    journeyFxRef.current = journeyFx;

    return () => {
      cleanupParallax();
      cleanupTicketDepth();
      cleanupGarmentDepth();
      journeyFx.dispose();
      journeyFxRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      spinTweenRef.current?.kill();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (tickerFn) gsap.ticker.remove(tickerFn);
      lenisRef.current?.destroy();
      lenisRef.current = null;
      ctx.revert();
      if (head) {
        head.classList.remove('ink');
      }
    };
  }, [reducedMotion]);

  return (
    <section ref={sectionRef} className="story" aria-label="Dayangaram film and merchandise">
      <div ref={pinRef} className="pin light">
        <canvas id="journey3d" aria-hidden="true" />
        <div className="cinemaCurtain" aria-hidden="true">
          <i />
          <i />
        </div>
        <div
          className="filmGrain"
          style={{ backgroundImage: `url(${ASSET_PATHS.grain})` }}
          aria-hidden="true"
        />
        <div className="actTag" aria-live="polite">
          <i aria-hidden="true" />
          <span className="actNum">{ACTS[activeChapter][0]}</span>
          <em>/</em>
          <span>03</span>
          <em>·</em>
          <span className="actName">{ACTS[activeChapter][1]}</span>
        </div>

        <ActOne
          active={activeChapter === 0}
          onExplore={() => jumpToChapter(1)}
          onShop={jumpToShop}
          onOpenModal={openModal}
        />

        <StoryTransition />

        <ActTwo active={activeChapter === 1} onOpenModal={openModal} />

        <ActThree
          active={activeChapter === 2}
          ratio={ratio}
          isLimited={isLimited}
          spinning={spinning}
          showBack={showBack}
          activeProduct={activeProduct}
          dressRef={dressRef}
          spinRigRef={spinRigRef}
          flavorWheelRef={flavorWheelRef}
          flavorWordRef={flavorWordRef}
          onTriggerSpin={triggerSpin}
          onSlideRatio={handleSlideRatio}
          onToggleBack={() => setShowBack((b) => !b)}
          onShop={jumpToShop}
          onOpenModal={openModal}
        />

        <div className="chapterWhisper" aria-live="polite">
          {whisper}
        </div>
        <nav className="journeyNav" aria-label="Story chapters">
          {JOURNEY_LABELS.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              aria-current={activeChapter === i ? 'step' : 'false'}
              onClick={() => jumpToChapter(i)}
            >
              0{i + 1}
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="progress" aria-hidden="true">
          <i />
        </div>
      </div>
    </section>
  );
};
