import { useEffect } from 'react';

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    THREE?: any;
    VANTA?: { DOTS?: (opts: Record<string, unknown>) => { destroy: () => void } };
  }
}

const scriptCache = new Map<string, Promise<void>>();
function loadCdnScript(path: string): Promise<void> {
  if (!scriptCache.has(path)) {
    scriptCache.set(
      path,
      new Promise((resolve, reject) => {
        const tag = document.createElement('script');
        tag.src = `https://cdn.jsdelivr.net/npm/${path}`;
        tag.async = true;
        tag.onload = () => resolve();
        tag.onerror = () => reject(new Error(`Failed to load ${path}`));
        document.head.appendChild(tag);
      })
    );
  }
  return scriptCache.get(path)!;
}

const limit = (x: number) => Math.max(0, Math.min(1, x));

export function bindDepthSurface(surface: HTMLElement | null): () => void {
  if (!surface) return () => {};
  const enabled = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
  );
  let raf = 0;
  let x = 0;
  let y = 0;

  const reset = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    surface.style.removeProperty('--turn-x');
    surface.style.removeProperty('--turn-y');
    surface.style.removeProperty('--light-x');
    surface.style.removeProperty('--light-y');
    surface.style.removeProperty('--lift');
  };

  const onMove = (e: PointerEvent) => {
    if (!enabled.matches || e.pointerType === 'touch' || e.buttons) return;
    x = e.clientX;
    y = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = surface.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const u = limit((x - r.left) / r.width);
      const v = limit((y - r.top) / r.height);
      surface.style.setProperty('--turn-x', `${((0.5 - v) * 8).toFixed(2)}deg`);
      surface.style.setProperty('--turn-y', `${((u - 0.5) * 11).toFixed(2)}deg`);
      surface.style.setProperty('--light-x', `${(20 + u * 60).toFixed(1)}%`);
      surface.style.setProperty('--light-y', `${(15 + v * 70).toFixed(1)}%`);
      surface.style.setProperty('--lift', '7px');
    });
  };

  surface.addEventListener('pointermove', onMove, { passive: true });
  surface.addEventListener('pointerleave', reset);
  surface.addEventListener('pointercancel', reset);
  surface.addEventListener('blur', reset);

  return () => {
    reset();
    surface.removeEventListener('pointermove', onMove);
    surface.removeEventListener('pointerleave', reset);
    surface.removeEventListener('pointercancel', reset);
    surface.removeEventListener('blur', reset);
  };
}

export function bindDesktopParallax(
  pin: HTMLElement,
  getActiveChapter: () => number,
  reducedMotion: boolean
): () => void {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const coarse = window.matchMedia('(pointer: coarse)');
  if (reducedMotion || coarse.matches || !fine.matches) return () => {};

  const q = <T extends HTMLElement>(sel: string) => pin.querySelector<T>(sel);
  const wall = q('.wall');
  const rightNote = q('.rightNote');
  const ticket = q('.ticket');
  const gangWall = q('.gangWall');
  const gangBeams = q('.gangBeams');
  const gangCopy = q('.gangCopy');
  const cardA = q('.gangCard.backA');
  const cardB = q('.gangCard.backB');
  const rig = q('.depthRig');
  const stillImg = q('.gang .stillImage');
  const shakaHandWrap = q('.shakaHandWrap');
  const shakaBolts = q('.shakaBolts');

  let x = 0;
  let y = 0;
  let raf = 0;

  const reset = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    for (const el of [
      wall,
      rightNote,
      ticket,
      gangWall,
      gangBeams,
      gangCopy,
      cardA,
      cardB,
      rig,
      shakaHandWrap,
      shakaBolts,
    ]) {
      if (el) el.style.removeProperty('translate');
    }
    if (rig) rig.style.removeProperty('transform');
    if (stillImg) {
      stillImg.style.removeProperty('--glint-x');
      stillImg.style.removeProperty('--glint-y');
    }
  };

  const paint = () => {
    raf = 0;
    const w = pin.clientWidth;
    const h = pin.clientHeight;
    const active = getActiveChapter();
    if (!w || !h || active > 1) return;
    const dx = 2 * limit(x / w) - 1;
    const dy = 2 * limit(y / h) - 1;
    const move = (el: HTMLElement | null, u: number, v: number) => {
      if (el) el.style.translate = `${(dx * u).toFixed(2)}px ${(dy * v).toFixed(2)}px`;
    };
    if (active === 0) {
      move(wall, -24, -14);
      move(ticket, 13, 9);
      move(rightNote, 7, 5);
      move(shakaHandWrap, 10, 6);
      move(shakaBolts, -16, -10);
    } else if (active === 1) {
      move(gangWall, -42, -24);
      move(gangBeams, -26, -16);
      move(cardA, -18, -14);
      move(rig, 12, 8);
      move(cardB, 24, 16);
      move(gangCopy, 16, 10);
      if (rig) {
        rig.style.transform = `perspective(1500px) rotateX(${(-3.6 * dy).toFixed(2)}deg) rotateY(${(5.2 * dx).toFixed(2)}deg)`;
      }
      if (stillImg) {
        stillImg.style.setProperty('--glint-x', `${(50 + dx * 38).toFixed(1)}%`);
        stillImg.style.setProperty('--glint-y', `${(45 + dy * 34).toFixed(1)}%`);
      }
    }
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || e.buttons || getActiveChapter() > 1) return;
    x = e.clientX;
    y = e.clientY;
    if (!raf) raf = requestAnimationFrame(paint);
  };

  pin.addEventListener('pointermove', onMove, { passive: true });
  pin.addEventListener('pointerleave', reset);
  pin.addEventListener('pointercancel', reset);

  return () => {
    reset();
    pin.removeEventListener('pointermove', onMove);
    pin.removeEventListener('pointerleave', reset);
    pin.removeEventListener('pointercancel', reset);
  };
}

export function initJourney3DAndVanta(
  canvas: HTMLCanvasElement | null,
  skyEl: HTMLElement | null,
  getState: () => { activeChapter: number; isWhite: boolean },
  reducedMotion: boolean
): { burst: () => void; syncDots: () => void; dispose: () => void } {
  const coarse = window.matchMedia('(pointer: coarse)');
  const wide = window.matchMedia('(min-width: 960px)');
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

  if (!canvas || reducedMotion || coarse.matches || !wide.matches || saveData) {
    return { burst: () => {}, syncDots: () => {}, dispose: () => {} };
  }

  // Preflight WebGL support so headless/software browsers without WebGL skip CDN Three.js/Vanta cleanly
  const canUseWebGL = (() => {
    try {
      const probe = document.createElement('canvas');
      const gl = (probe.getContext('webgl2') ||
        probe.getContext('webgl') ||
        probe.getContext('experimental-webgl')) as WebGLRenderingContext | null;
      if (!gl) return false;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    } catch {
      return false;
    }
  })();

  if (!canUseWebGL) {
    return { burst: () => {}, syncDots: () => {}, dispose: () => {} };
  }

  let disposed = false;
  let burstVal = 0;
  let raf = 0;
  let vantaFx: { destroy: () => void } | null = null;
  let threeCleanup: (() => void) | null = null;

  const syncDots = () => {
    if (disposed || !skyEl) return;
    const { activeChapter } = getState();
    const shouldShow = activeChapter === 0 && !document.hidden && window.innerWidth >= 960;
    if (!shouldShow) {
      if (vantaFx) {
        vantaFx.destroy();
        vantaFx = null;
      }
      return;
    }
    if (vantaFx || !window.VANTA?.DOTS || !window.THREE) return;
    try {
      vantaFx = window.VANTA.DOTS({
        el: skyEl,
        THREE: window.THREE,
        mouseControls: true,
        touchControls: false,
        gyroControls: false,
        scale: 2,
        backgroundAlpha: 0,
        backgroundColor: 0xffedd0,
        color: 0xbf3a0b,
        color2: 0xef4d23,
        size: 2.5,
        spacing: 32,
        showLines: false,
      });
    } catch {
      // ignore Vanta init errors
    }
  };

  loadCdnScript('three@0.134.0/build/three.min.js')
    .then(() => {
      if (disposed || !window.THREE) return;
      const THREE = window.THREE;
      let renderer: ReturnType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: false,
          powerPreference: 'high-performance',
        });
      } catch {
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(58, 1, 1, 1000);
      camera.position.z = 240;

      const count = 190;
      const pos = new Float32Array(count * 3);
      const vel = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 460;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 300;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 320;
        vel[i] = 0.35 + Math.random() * 0.85;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        size: 3.4,
        color: 0xe9481a,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      });
      const pts = new THREE.Points(geo, mat);
      scene.add(pts);

      const palette = [0xd9480f, 0x38bdf8, 0xffaf37, 0x932109];
      let mx = 0;
      let my = 0;

      const resize = () => {
        if (!canvas.clientWidth || !canvas.clientHeight) return;
        renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
        camera.aspect = canvas.clientWidth / canvas.clientHeight;
        camera.updateProjectionMatrix();
      };
      resize();

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'touch') {
          mx = (e.clientX / window.innerWidth - 0.5) * 2;
          my = (e.clientY / window.innerHeight - 0.5) * 2;
        }
      };

      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('resize', resize);

      const loop = () => {
        if (disposed) return;
        raf = requestAnimationFrame(loop);
        if (document.hidden || document.body.classList.contains('vjs-loading')) return;
        const { activeChapter, isWhite } = getState();
        const act = Math.max(0, activeChapter);
        const targetCol = act === 2 && isWhite ? 0x64748b : palette[act] ?? palette[0];
        mat.color.lerp(new THREE.Color(targetCol), 0.06);
        mat.opacity = act === 0 ? 0.28 : act === 2 ? 0.34 : 0.56;
        burstVal *= 0.92;
        const arr = geo.attributes.position.array as Float32Array;
        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          arr[idx + 2] += vel[i] * (0.45 + burstVal * 4.2);
          if (arr[idx + 2] > 190) arr[idx + 2] = -160;
        }
        geo.attributes.position.needsUpdate = true;
        pts.rotation.y += 0.0012 + burstVal * 0.028;
        pts.rotation.x += (my * 0.18 - pts.rotation.x) * 0.04;
        camera.position.x += (mx * 22 - camera.position.x) * 0.04;
        renderer.render(scene, camera);
      };
      loop();

      threeCleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('resize', resize);
        geo.dispose();
        mat.dispose();
        renderer.dispose();
      };

      return loadCdnScript('vanta@0.5.24/dist/vanta.dots.min.js');
    })
    .then(() => {
      syncDots();
    })
    .catch(() => {
      // Non-critical visual enhancement; silently degrade
    });

  return {
    burst: () => {
      burstVal = 1;
    },
    syncDots,
    dispose: () => {
      disposed = true;
      vantaFx?.destroy();
      vantaFx = null;
      threeCleanup?.();
      threeCleanup = null;
    },
  };
}

export function useProductCardHoverZoom(): void {
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let activeCard: Element | null = null;
    let activeZoom: Element | null = null;

    const clearHover = () => {
      if (activeZoom) {
        activeZoom.classList.remove('zooming');
        const zi = activeZoom.querySelector('img');
        if (zi) zi.style.transformOrigin = '';
        activeZoom = null;
      }
      if (activeCard) {
        activeCard.classList.remove('tilting');
        const bx = activeCard.querySelector<HTMLElement>('.productImg');
        if (bx) bx.style.transform = '';
        activeCard = null;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !fine.matches || reduced.matches) return;
      if (document.body.classList.contains('vjs-loading')) return;
      const target = e.target as HTMLElement | null;

      const big = target?.closest?.('.detail .big') ?? null;
      if (big) {
        const img = big.querySelector('img');
        if (img) {
          const r = big.getBoundingClientRect();
          const px = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
          const py = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
          img.style.transformOrigin = `${px.toFixed(1)}% ${py.toFixed(1)}%`;
          big.classList.add('zooming');
          activeZoom = big;
        }
      } else if (activeZoom) {
        activeZoom.classList.remove('zooming');
        const zi = activeZoom.querySelector('img');
        if (zi) zi.style.transformOrigin = '';
        activeZoom = null;
      }

      const card = target?.closest?.('.product') ?? null;
      if (card !== activeCard && activeCard) {
        activeCard.classList.remove('tilting');
        const oldBox = activeCard.querySelector<HTMLElement>('.productImg');
        if (oldBox) oldBox.style.transform = '';
        activeCard = null;
      }
      if (card) {
        const box = card.querySelector<HTMLElement>('.productImg');
        if (box) {
          const r = card.getBoundingClientRect();
          const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
          const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
          box.style.transform = `perspective(900px) rotateX(${(-ny * 5.5).toFixed(2)}deg) rotateY(${(nx * 6.5).toFixed(2)}deg) scale(1.015)`;
          box.style.setProperty('--sx', `${((nx + 0.5) * 100).toFixed(1)}%`);
          box.style.setProperty('--sy', `${((ny + 0.5) * 100).toFixed(1)}%`);
          card.classList.add('tilting');
          activeCard = card;
        }
      }
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', clearHover);
    document.addEventListener('click', clearHover, true);
    window.addEventListener('scroll', clearHover, { passive: true });
    window.addEventListener('blur', clearHover);

    return () => {
      clearHover();
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', clearHover);
      document.removeEventListener('click', clearHover, true);
      window.removeEventListener('scroll', clearHover);
      window.removeEventListener('blur', clearHover);
    };
  }, []);
}
