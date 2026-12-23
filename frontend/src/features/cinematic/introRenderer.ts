// @ts-nocheck
export function createIntroRenderer(ctx: CanvasRenderingContext2D, headImg: HTMLImageElement, getState: () => { headReady: boolean; vw: number; vh: number; dpr: number; isMobilePortrait: boolean; shortIntro?: boolean }) {
  let vw = 1280, vh = 720, dpr = 1, isMobilePortrait = false;
  const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
  function lerp(a, b, t){ return a + (b - a) * t; }
  function invLerp(a, b, v){ return clamp((v - a) / (b - a), 0, 1); }
  function easeOutCubic(t){ return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t){ return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2; }
  function easeOutBack(t, s){
    s = s || 1.70158;
    const u = t - 1;
    return 1 + (s + 1)*u*u*u + s*u*u;
  }

  // Deterministic pseudo-random generator
  function mulberry32(seed){
    return function(){
      let t = seed += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(20260303);

  // Pre-generated clouds
  const clouds = [
    { x: 120, y: 120, s: 1.15, sp: 14, a: 0.78 },
    { x: 460, y: 85,  s: 0.95, sp: 10, a: 0.68 },
    { x: 910, y: 110, s: 1.25, sp: 12, a: 0.75 },
    { x: 1180,y: 230, s: 1.0,  sp: 16, a: 0.72 },
    { x: 240, y: 290, s: 0.85, sp: 18, a: 0.65 },
    { x: 760, y: 270, s: 0.90, sp: 11, a: 0.55 },
    { x: 1050,y: 430, s: 1.1,  sp: 15, a: 0.52 },
    { x: 150, y: 470, s: 1.05, sp: 13, a: 0.50 }
  ];

  // Pre-generated confetti particles for Phase 3 (burst at t = 3.55s)
  const confettiColors = ['#ef4444','#facc15','#22c55e','#38bdf8','#f97316','#ec4899','#a855f7','#ffffff'];
  const confetti = [];
  for (let i = 0; i < 82; i++){
    const ang = rng() * Math.PI * 2;
    const spd = 190 + rng() * 440;
    confetti.push({
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 150 - rng() * 140,
      w: 7 + rng() * 9,
      h: 4 + rng() * 6,
      rot: rng() * Math.PI * 2,
      vrot: (rng() - 0.5) * 11,
      flip: rng() * Math.PI * 2,
      vflip: 5 + rng() * 9,
      color: confettiColors[i % confettiColors.length],
      delay: rng() * 0.25,
      drift: (rng() - 0.5) * 45
    });
  }

  // Pre-generated rhythmic cyan-white starburst fireworks (matching video beats)
  const fireworks = [
    { t0: 4.18, x: 1045, y: 215, r: 165, count: 28, seed: 11 },
    { t0: 4.86, x: 235,  y: 200, r: 155, count: 26, seed: 22 },
    { t0: 5.55, x: 1070, y: 310, r: 145, count: 24, seed: 33 },
    { t0: 6.18, x: 215,  y: 265, r: 165, count: 28, seed: 44 },
    { t0: 6.82, x: 1030, y: 195, r: 170, count: 30, seed: 55 },
    { t0: 7.25, x: 255,  y: 185, r: 150, count: 26, seed: 66 }
  ].map(function(fw){
    const fr = mulberry32(fw.seed * 97);
    const rays = [];
    for (let i = 0; i < fw.count; i++){
      const baseAng = (i / fw.count) * Math.PI * 2 + (fr() - 0.5) * 0.14;
      rays.push({
        ang: baseAng,
        spd: 0.65 + fr() * 0.45,
        len: 14 + fr() * 20,
        twinkle: fr() * Math.PI * 2
      });
    }
    fw.rays = rays;
    return fw;
  });

  // === DRAWING HELPERS ===
  function drawSkyAndClouds(t){
    // Bright turquoise-cyan sky gradient across full viewport
    const sky = ctx.createRadialGradient(vw*0.5, vh*0.38, Math.min(vw,vh)*0.05, vw*0.5, vh*0.5, Math.max(vw,vh)*0.82);
    sky.addColorStop(0, '#7dd3fc');
    sky.addColorStop(0.38, '#22d3ee');
    sky.addColorStop(0.75, '#0ea5e9');
    sky.addColorStop(1, '#0284c7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    // Soft atmospheric sunbeams (single fill pass â€” zero per-frame gradient allocations)
    ctx.save();
    ctx.translate(vw * 0.5, vh * 0.42);
    ctx.rotate(t * 0.05);
    const beamLen = Math.max(vw, vh) * 0.78;
    ctx.fillStyle = 'rgba(224,242,254,0.075)';
    for (let i = 0; i < 10; i++){
      ctx.rotate(Math.PI / 5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(beamLen, -42);
      ctx.lineTo(beamLen, 42);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Soft drifting cumulus clouds
    const sx = vw / 1280;
    const sy = vh / 720;
    for (let i = 0; i < clouds.length; i++){
      const c = clouds[i];
      const cx = ((c.x + t * c.sp) % 1480) - 100;
      const cy = c.y;
      drawCloud(cx * sx, cy * sy, c.s * Math.min(sx, sy), c.a);
    }
  }

  function drawCloud(x, y, s, alpha){
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.globalAlpha = alpha;
    const grad = ctx.createLinearGradient(0, -35, 0, 35);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.7, '#e0f2fe');
    grad.addColorStop(1, '#bae6fd');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(-52, 8, 28, 0, Math.PI * 2);
    ctx.arc(-20, -10, 38, 0, Math.PI * 2);
    ctx.arc(24, -14, 34, 0, Math.PI * 2);
    ctx.arc(58, 6, 26, 0, Math.PI * 2);
    ctx.arc(10, 14, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawElectricBorder(t){
    ctx.save();
    const bw = Math.max(8, Math.min(vw, vh) * 0.014);
    const pulse = 0.78 + 0.22 * Math.sin(t * 7.5);
    ctx.strokeStyle = 'rgba(56,189,248,' + (0.32 * pulse) + ')';
    ctx.lineWidth = bw * 2.2;
    ctx.strokeRect(bw * 0.5, bw * 0.5, vw - bw, vh - bw);
    ctx.strokeStyle = 'rgba(186,230,253,' + (0.85 * pulse) + ')';
    ctx.lineWidth = bw;
    ctx.strokeRect(bw * 0.5, bw * 0.5, vw - bw, vh - bw);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.65 * pulse) + ')';
    ctx.lineWidth = 2;
    ctx.strokeRect(bw + 2, bw + 2, vw - (bw + 2) * 2, vh - (bw + 2) * 2);
    ctx.restore();
  }

  // === PHASE 1 LANDMARKS (anchored on 3D globe horizon) ===
  function drawTempleGopuram(){
    // South Indian terracotta stepped tower
    ctx.save();
    const tiers = [
      { w: 72, h: 18, y: 0 },
      { w: 62, h: 16, y: -18 },
      { w: 52, h: 15, y: -34 },
      { w: 42, h: 14, y: -49 },
      { w: 32, h: 13, y: -63 },
      { w: 22, h: 11, y: -76 }
    ];
    for (let i = 0; i < tiers.length; i++){
      const tr = tiers[i];
      const g = ctx.createLinearGradient(-tr.w/2, tr.y - tr.h, tr.w/2, tr.y);
      g.addColorStop(0, '#c2693a');
      g.addColorStop(0.55, '#9a4320');
      g.addColorStop(1, '#6b2912');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#431407';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-tr.w/2, tr.y);
      ctx.lineTo(-tr.w/2 + 4, tr.y - tr.h);
      ctx.lineTo(tr.w/2 - 4, tr.y - tr.h);
      ctx.lineTo(tr.w/2, tr.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ornate gold cornice dots
      ctx.fillStyle = '#fbbf24';
      const n = Math.max(3, Math.floor(tr.w / 10));
      for (let k = 0; k < n; k++){
        const px = lerp(-tr.w/2 + 6, tr.w/2 - 6, n === 1 ? 0.5 : k / (n - 1));
        ctx.fillRect(px - 1.5, tr.y - tr.h + 2, 3, 4);
      }
    }
    // Archway door
    ctx.fillStyle = '#2a0f06';
    ctx.beginPath();
    ctx.arc(0, -10, 9, Math.PI, 0);
    ctx.lineTo(9, 0);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    // Barrel roof + golden kalasams
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(0, -87, 13, 6, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    [-7, 0, 7].forEach(function(kx){
      ctx.beginPath();
      ctx.arc(kx, -94, 2.6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawSailboat(){
    ctx.save();
    // Hull
    const hg = ctx.createLinearGradient(-44, -18, 44, 0);
    hg.addColorStop(0, '#92400e');
    hg.addColorStop(0.5, '#78350f');
    hg.addColorStop(1, '#451a03');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-44, -15);
    ctx.lineTo(48, -17);
    ctx.quadraticCurveTo(36, 2, 22, 2);
    ctx.lineTo(-28, 2);
    ctx.quadraticCurveTo(-40, 0, -44, -15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-40, -11);
    ctx.lineTo(42, -13);
    ctx.stroke();

    // Mast
    ctx.strokeStyle = '#3f2305';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(0, -108);
    ctx.stroke();

    // Main white sail
    const sg = ctx.createLinearGradient(0, -100, 42, -20);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(3, -102);
    ctx.quadraticCurveTo(44, -64, 42, -20);
    ctx.lineTo(3, -22);
    ctx.closePath();
    ctx.fill();

    // Front jib sail
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-3, -95);
    ctx.quadraticCurveTo(-34, -55, -36, -21);
    ctx.lineTo(-3, -23);
    ctx.closePath();
    ctx.fill();

    // Red pennant flag
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(0, -108);
    ctx.lineTo(18, -103);
    ctx.lineTo(0, -98);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawEiffelTower(){
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.fillStyle = '#475569';
    ctx.lineWidth = 2.4;
    // Left & right sweeping legs
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.quadraticCurveTo(-14, -46, -5, -124);
    ctx.lineTo(5, -124);
    ctx.quadraticCurveTo(14, -46, 34, 0);
    ctx.lineTo(19, 0);
    ctx.quadraticCurveTo(10, -24, 0, -24);
    ctx.quadraticCurveTo(-10, -24, -19, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cutout sky triangles for lattice look
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-10, -34);
    ctx.lineTo(10, -34);
    ctx.lineTo(6, -64);
    ctx.lineTo(-6, -64);
    ctx.closePath();
    ctx.fill();

    // Observation decks
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-24, -36, 48, 5);
    ctx.fillRect(-15, -68, 30, 5);
    ctx.fillRect(-7, -124, 14, 4);
    // Spire
    ctx.beginPath();
    ctx.moveTo(0, -124);
    ctx.lineTo(0, -142);
    ctx.stroke();
    ctx.restore();
  }

  function drawRedSportsCar(){
    ctx.save();
    // Ground shadow
    ctx.fillStyle = 'rgba(15,23,42,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 54, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sleek crimson body
    const cg = ctx.createLinearGradient(-56, -34, 56, 0);
    cg.addColorStop(0, '#dc2626');
    cg.addColorStop(0.45, '#ef4444');
    cg.addColorStop(1, '#991b1b');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-54, -6);
    ctx.lineTo(-50, -20);
    ctx.lineTo(-26, -24);
    ctx.quadraticCurveTo(-6, -42, 20, -38);
    ctx.lineTo(44, -22);
    ctx.quadraticCurveTo(58, -18, 56, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Gloss highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-40, -18);
    ctx.lineTo(44, -18);
    ctx.stroke();

    // Tinted cabin windshield
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-20, -23);
    ctx.quadraticCurveTo(-3, -36, 17, -34);
    ctx.lineTo(32, -22);
    ctx.closePath();
    ctx.fill();

    // Headlight glow
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(51, -13, 5, 2.8, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Alloy wheels
    [-31, 31].forEach(function(wx){
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(wx, -6, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(wx, -6, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(wx, -6, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawWoodenHouse(){
    ctx.save();
    // Cabin body
    const wg = ctx.createLinearGradient(-42, -52, 42, 0);
    wg.addColorStop(0, '#94a3b8');
    wg.addColorStop(0.5, '#64748b');
    wg.addColorStop(1, '#475569');
    ctx.fillStyle = wg;
    ctx.fillRect(-40, -52, 80, 52);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-40, -52, 80, 52);

    // Timber plank lines
    ctx.strokeStyle = 'rgba(30,41,59,0.35)';
    ctx.lineWidth = 1;
    for (let y = -42; y < 0; y += 10){
      ctx.beginPath();
      ctx.moveTo(-40, y);
      ctx.lineTo(40, y);
      ctx.stroke();
    }

    // Chimney
    ctx.fillStyle = '#475569';
    ctx.fillRect(16, -86, 13, 28);

    // Pitched slate roof
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-50, -50);
    ctx.lineTo(0, -88);
    ctx.lineTo(50, -50);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Warm glowing windows & door
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-29, -38, 16, 16);
    ctx.fillRect(13, -38, 16, 16);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-29, -38, 16, 16);
    ctx.strokeRect(13, -38, 16, 16);

    ctx.fillStyle = '#78350f';
    ctx.fillRect(-9, -30, 18, 30);
    ctx.restore();
  }

  function drawCommercialJet(x, y, scale, angle){
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Subtle contrail
    const tg = ctx.createLinearGradient(-220, 0, -50, 0);
    tg.addColorStop(0, 'rgba(255,255,255,0)');
    tg.addColorStop(1, 'rgba(255,255,255,0.45)');
    ctx.strokeStyle = tg;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-210, 6);
    ctx.lineTo(-48, 3);
    ctx.stroke();

    // Far wing
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(-46, -42);
    ctx.lineTo(-28, -42);
    ctx.lineTo(16, -4);
    ctx.closePath();
    ctx.fill();

    // Blue tailfin
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(-64, -4);
    ctx.lineTo(-82, -38);
    ctx.lineTo(-64, -38);
    ctx.lineTo(-42, -6);
    ctx.closePath();
    ctx.fill();

    // Fuselage
    const fg = ctx.createLinearGradient(0, -14, 0, 14);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.6, '#e2e8f0');
    fg.addColorStop(1, '#94a3b8');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-72, -2);
    ctx.quadraticCurveTo(-30, -16, 56, -11);
    ctx.quadraticCurveTo(86, -6, 88, 2);
    ctx.quadraticCurveTo(82, 11, 52, 11);
    ctx.lineTo(-66, 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Cockpit + passenger windows
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(64, -8);
    ctx.lineTo(78, -5);
    ctx.lineTo(75, -1);
    ctx.lineTo(62, -3);
    ctx.closePath();
    ctx.fill();
    for (let wx = -44; wx <= 46; wx += 9){
      ctx.fillRect(wx, -6, 4.5, 3.5);
    }

    // Near wing + red engine nacelle
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(14, 4);
    ctx.lineTo(-34, 48);
    ctx.lineTo(-14, 48);
    ctx.lineTo(34, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.stroke();

    // Red engine nacelle
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-10, 14, 24, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(14, 19, 2.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPhase1Globe(t){
    // Globe enters 0.0 -> 0.48, rotates 0.48 -> 2.65, drops below bottom 3.05 -> 3.45
    const enterP = easeOutBack(invLerp(0.0, 0.48, t), 1.1);
    const dropP  = easeInOutCubic(invLerp(3.02, 3.45, t));

    const r  = lerp(48, 535, enterP);
    const cx = 640;
    const cy = lerp(240, 965, enterP) + dropP * 460;
    const rot = -0.55 + t * 0.62;

    ctx.save();
    // Atmospheric glow behind 3D Earth
    const glow = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.14);
    glow.addColorStop(0, 'rgba(186,230,253,0.75)');
    glow.addColorStop(0.5, 'rgba(56,189,248,0.32)');
    glow.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.14, 0, Math.PI * 2);
    ctx.fill();

    // Clipped 3D shaded Earth sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const og = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.62, r * 0.12, cx, cy, r);
    og.addColorStop(0, '#38bdf8');
    og.addColorStop(0.45, '#0284c7');
    og.addColorStop(0.85, '#1e3a8a');
    og.addColorStop(1, '#0f172a');
    ctx.fillStyle = og;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Shaded rotating continents on 3D globe
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const patches = [
      { a: -1.8, dist: 0.78, rx: 145, ry: 72, c: '#22c55e' },
      { a: -1.1, dist: 0.84, rx: 120, ry: 60, c: '#4ade80' },
      { a: -0.4, dist: 0.72, rx: 160, ry: 78, c: '#16a34a' },
      { a: 0.35, dist: 0.82, rx: 130, ry: 58, c: '#22c55e' },
      { a: 1.15, dist: 0.76, rx: 150, ry: 70, c: '#4ade80' },
      { a: 2.1,  dist: 0.80, rx: 140, ry: 64, c: '#15803d' }
    ];
    for (let i = 0; i < patches.length; i++){
      const p = patches[i];
      ctx.save();
      ctx.rotate(p.a);
      ctx.translate(0, -r * p.dist);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx * (r / 535), p.ry * (r / 535), 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Spherical shading overlay
    const shade = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.7, r * 0.1, cx, cy, r);
    shade.addColorStop(0, 'rgba(255,255,255,0.22)');
    shade.addColorStop(0.55, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(2,6,23,0.45)');
    ctx.fillStyle = shade;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    // Landmarks riding the rotating globe horizon (only once globe opens up)
    if (enterP > 0.35){
      const lmScale = clamp((enterP - 0.35) / 0.65, 0, 1);
      const landmarks = [
        { baseAng: -0.22, fn: drawEiffelTower,   sc: 1.05 },
        { baseAng: -0.52, fn: drawSailboat,      sc: 1.05 },
        { baseAng: -0.84, fn: drawTempleGopuram, sc: 1.15 },
        { baseAng: -1.32, fn: drawRedSportsCar,  sc: 1.12 },
        { baseAng: -1.68, fn: drawWoodenHouse,   sc: 1.15 }
      ];
      for (let i = 0; i < landmarks.length; i++){
        const lm = landmarks[i];
        const ang = lm.baseAng + rot; // 0 is top-center (12 o'clock)
        if (ang > -1.25 && ang < 1.25){
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(ang);
          ctx.translate(0, -r + 4);
          ctx.scale(lm.sc * lmScale, lm.sc * lmScale);
          lm.fn();
          ctx.restore();
        }
      }
    }

    // Commercial Jet banking over the grey house & red car (1.45s -> 2.75s)
    if (t > 1.35 && t < 2.95){
      const jp = invLerp(1.35, 2.85, t);
      const jx = lerp(-120, 1360, easeInOutCubic(jp));
      const jy = 330 - Math.sin(jp * Math.PI) * 145;
      const jang = lerp(-0.22, 0.16, jp);
      drawCommercialJet(jx, jy, 1.12, jang);
    }
    ctx.restore();
  }

  // === PHASE 2: INTERSECTING ASPHALT HIGHWAYS X-WIPE & CHEVRON SPLIT ===
  function drawHighwayStrip(cx, cy, angle, length, width){
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Drop shadow
    ctx.fillStyle = 'rgba(2,6,23,0.42)';
    ctx.fillRect(-length/2, -width/2 + 8, length, width);

    // Dark grainy asphalt surface
    const ag = ctx.createLinearGradient(0, -width/2, 0, width/2);
    ag.addColorStop(0, '#1e293b');
    ag.addColorStop(0.5, '#334155');
    ag.addColorStop(1, '#1e293b');
    ctx.fillStyle = ag;
    ctx.fillRect(-length/2, -width/2, length, width);

    // Asphalt curb borders
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-length/2, -width/2, length, 8);
    ctx.fillRect(-length/2, width/2 - 8, length, 8);

    // Golden-yellow solid shoulder lines
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-length/2, -width/2 + 16, length, 7);
    ctx.fillRect(-length/2, width/2 - 23, length, 7);

    // Dashed crisp white centerline
    ctx.fillStyle = '#f8fafc';
    for (let dx = -length/2; dx < length/2; dx += 78){
      ctx.fillRect(dx, -4, 42, 8);
    }
    ctx.restore();
  }

  function drawPhase2Highways(t){
    if (t < 2.50 || t > 3.62) return;
    const inP    = easeOutCubic(invLerp(2.52, 3.08, t));
    const splitP = easeInOutCubic(invLerp(3.12, 3.58, t));

    const len = 1850;
    const w   = 168;
    const ang = 0.56; // ~32 deg

    // Highway 1 (top-left to bottom-right) slides in from top-left, then splits right/up
    const h1x = lerp(-560, 640, inP) + splitP * 920;
    const h1y = lerp(-260, 360, inP) - splitP * 140;
    // Highway 2 (bottom-left to top-right) slides in from bottom-left, then splits left/up
    const h2x = lerp(1840, 640, inP) - splitP * 920;
    const h2y = lerp(-260, 360, inP) - splitP * 140;

    drawHighwayStrip(h1x, h1y, ang, len, w);
    drawHighwayStrip(h2x, h2y, -ang, len, w);
  }

  // === PHASE 3: FLAT VECTOR GLOBE + ORBITING MINI LANDMARKS + VJ SIDDHU + 3D TEXT + CONFETTI + FIREWORKS ===
  function drawMiniLandmark(type){
    ctx.save();
    if (type === 'pyramid'){
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-34, 0); ctx.lineTo(0, -54); ctx.lineTo(34, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(0, -54); ctx.lineTo(34, 0); ctx.lineTo(10, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.4;
      for (let y = -10; y > -48; y -= 8){
        const hw = (1 + y/54) * 32;
        ctx.beginPath(); ctx.moveTo(-hw, y); ctx.lineTo(hw, y); ctx.stroke();
      }
    } else if (type === 'torii'){
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-20, -40, 6, 40);
      ctx.fillRect(14, -40, 6, 40);
      ctx.fillRect(-26, -32, 52, 6);
      ctx.beginPath();
      ctx.moveTo(-32, -42); ctx.quadraticCurveTo(0, -34, 32, -42);
      ctx.lineTo(30, -48); ctx.quadraticCurveTo(0, -40, -30, -48); ctx.closePath(); ctx.fill();
    } else if (type === 'balloon'){
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(-4, -2); ctx.moveTo(6, -12); ctx.lineTo(4, -2); ctx.stroke();
      ctx.fillStyle = '#92400e'; ctx.fillRect(-6, -4, 12, 7);
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath(); ctx.arc(0, -28, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(0, -28, 7, 16, 0, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'opera'){
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2;
      [[-24, 24], [-8, 34], [10, 28]].forEach(function(s){
        ctx.beginPath();
        ctx.moveTo(s[0], 0);
        ctx.quadraticCurveTo(s[0] + 6, -s[1], s[0] + 24, -s[1] * 0.72);
        ctx.quadraticCurveTo(s[0] + 18, -8, s[0] + 20, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
    } else if (type === 'tower'){
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-10, -48, 20, 48);
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.5;
      for (let y = -10; y >= -42; y -= 8){
        ctx.beginPath(); ctx.moveTo(-10, y); ctx.lineTo(10, y); ctx.stroke();
      }
    } else if (type === 'boat'){
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(18, -6); ctx.lineTo(12, 0); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(14, -8); ctx.lineTo(0, -8); ctx.closePath(); ctx.fill();
    } else if (type === 'eiffel'){
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-14, 0); ctx.lineTo(-3, -48); ctx.lineTo(3, -48); ctx.lineTo(14, 0);
      ctx.lineTo(6, 0); ctx.lineTo(0, -14); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
    } else if (type === 'liberty'){
      ctx.fillStyle = '#14b8a6';
      ctx.fillRect(-7, -34, 14, 34);
      ctx.beginPath(); ctx.arc(0, -40, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#14b8a6'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(6, -28); ctx.lineTo(12, -52); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(12, -55, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawFlatVectorGlobe(t){
    if (t < 3.22) return;
    const zoomP = easeOutBack(invLerp(3.25, 4.02, t), 1.35);
    const popLm = easeOutBack(invLerp(3.88, 4.48, t), 1.6);

    const cx = 640;
    const cy = 425;
    const r  = lerp(22, 248, zoomP);
    const spin = (t - 3.25) * 0.14;

    ctx.save();
    // Orbiting mini landmarks behind the globe rim
    if (popLm > 0.01){
      const miniList = [
        { a: -1.18, type: 'boat' },
        { a: -0.78, type: 'torii' },
        { a: -0.52, type: 'balloon' },
        { a: -0.28, type: 'tower' },
        { a: 0.28,  type: 'pyramid' },
        { a: 0.68,  type: 'opera' },
        { a: 1.08,  type: 'liberty' },
        { a: 1.48,  type: 'eiffel' }
      ];
      for (let i = 0; i < miniList.length; i++){
        const m = miniList[i];
        const a = m.a + spin * 0.55;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.translate(0, -(r - 6) * popLm);
        ctx.scale(popLm * 1.05, popLm * 1.05);
        drawMiniLandmark(m.type);
        ctx.restore();
      }
    }

    // Soft outer halo
    ctx.shadowColor = 'rgba(15,23,42,0.28)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#1e40af';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Clipped flat vector Earth
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Royal blue flat ocean
    const fg = ctx.createRadialGradient(cx - r*0.25, cy - r*0.25, r*0.1, cx, cy, r);
    fg.addColorStop(0, '#2563eb');
    fg.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = fg;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Bright lime-green flat vector continents rotating gently
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    ctx.fillStyle = '#4ade80';
    // Continent 1 (Americas-like left)
    ctx.beginPath();
    ctx.moveTo(-r*0.78, -r*0.35);
    ctx.bezierCurveTo(-r*0.55, -r*0.65, -r*0.18, -r*0.55, -r*0.25, -r*0.12);
    ctx.bezierCurveTo(-r*0.32, r*0.18, -r*0.12, r*0.38, -r*0.38, r*0.65);
    ctx.bezierCurveTo(-r*0.68, r*0.55, -r*0.86, r*0.1, -r*0.78, -r*0.35);
    ctx.fill();
    // Continent 2 (Eurasia/Africa-like right)
    ctx.beginPath();
    ctx.moveTo(r*0.08, -r*0.58);
    ctx.bezierCurveTo(r*0.52, -r*0.72, r*0.85, -r*0.28, r*0.72, r*0.18);
    ctx.bezierCurveTo(r*0.56, r*0.58, r*0.18, r*0.52, r*0.12, r*0.12);
    ctx.bezierCurveTo(r*0.02, -r*0.15, -r*0.05, -r*0.38, r*0.08, -r*0.58);
    ctx.fill();
    // Island patch
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(r*0.52, r*0.58, r*0.22, r*0.12, -0.3, 0, Math.PI*2);
    ctx.fill();

    // Dotted curved flight path
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 7]);
    ctx.beginPath();
    ctx.arc(r * 0.25, r * 0.2, r * 0.72, -2.2, -0.2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Tiny white vector airplane on globe
    ctx.save();
    ctx.translate(r * 0.52, -r * 0.34);
    ctx.rotate(0.55);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(3.5, -4); ctx.lineTo(14, 2); ctx.lineTo(14, 5);
    ctx.lineTo(3.5, 3); ctx.lineTo(3, 10); ctx.lineTo(7, 13); ctx.lineTo(7, 15);
    ctx.lineTo(0, 13); ctx.lineTo(-7, 15); ctx.lineTo(-7, 13); ctx.lineTo(-3, 10);
    ctx.lineTo(-3.5, 3); ctx.lineTo(-14, 5); ctx.lineTo(-14, 2); ctx.lineTo(-3.5, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // White teardrop map pin on lower-left
    ctx.save();
    ctx.translate(-r * 0.52, r * 0.32);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -12, 10, Math.PI, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(0, -12, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore(); // end spin
    ctx.restore(); // end clip
    ctx.restore();
  }

  function drawVJSiddhuCaricature(t){
    if (t < 3.95) return;
    const pop = easeOutBack(invLerp(3.98, 4.52, t), 1.55);
    const bob = Math.sin((t - 4.5) * 3.8) * 4.5 * clamp((t - 4.4) / 0.4, 0, 1);

    ctx.save();
    ctx.translate(640, 396 + bob);
    ctx.scale(pop, pop);

    // === GoPro Selfie Stick + Right Arm (extending up-left) ===
    ctx.save();
    // Telescopic dark stick
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-102, -46);
    ctx.lineTo(-175, -242);
    ctx.stroke();
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-104, -46);
    ctx.lineTo(-177, -242);
    ctx.stroke();

    // GoPro Camera at tip
    ctx.save();
    ctx.translate(-177, -252);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-22, -16, 40, 26, 4);
    ctx.fill();
    ctx.stroke();
    // Lens + mini blue screen
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(-8, -3, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(3, -10, 11, 10);
    ctx.restore();

    // Left sleeve (viewer's left) holding stick
    ctx.fillStyle = '#27203b';
    ctx.strokeStyle = '#110d1c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-66, -78);
    ctx.quadraticCurveTo(-118, -36, -124, -84);
    ctx.lineTo(-102, -96);
    ctx.quadraticCurveTo(-92, -62, -52, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Double grey cuff stripes on left arm
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-88, -56); ctx.lineTo(-68, -42);
    ctx.moveTo(-82, -64); ctx.lineTo(-62, -50);
    ctx.stroke();

    // Hand gripping selfie stick
    ctx.fillStyle = '#f5b895';
    ctx.strokeStyle = '#9a5a3a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-126, -118, 28, 34, 8);
    ctx.fill();
    ctx.stroke();
    // Finger creases
    for (let fy = -110; fy <= -92; fy += 7){
      ctx.beginPath();
      ctx.moveTo(-124, fy);
      ctx.lineTo(-100, fy - 2);
      ctx.stroke();
    }
    ctx.restore();

    // === Hoodie Torso & Right Arm ===
    ctx.save();
    // Right arm bent on hip
    ctx.fillStyle = '#27203b';
    ctx.strokeStyle = '#110d1c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(54, -84);
    ctx.quadraticCurveTo(132, -38, 112, 16);
    ctx.lineTo(66, 32);
    ctx.lineTo(54, 4);
    ctx.quadraticCurveTo(86, -10, 48, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Double grey stripes on right sleeve
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(76, -54); ctx.lineTo(96, -34);
    ctx.moveTo(68, -46); ctx.lineTo(88, -26);
    ctx.stroke();

    // Main hoodie torso
    const hg = ctx.createLinearGradient(-68, -96, 68, 42);
    hg.addColorStop(0, '#31264a');
    hg.addColorStop(0.55, '#241c38');
    hg.addColorStop(1, '#161124');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-58, -90);
    ctx.quadraticCurveTo(0, -106, 58, -90);
    ctx.lineTo(74, 38);
    ctx.lineTo(-74, 38);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f0b1a';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Orange-yellow triangle motifs scattered on hoodie (matching video)
    const tris = [
      { x: -46, y: -64, r: 0.3 }, { x: 42, y: -74, r: -0.4 },
      { x: 64, y: -56, r: 0.8 },  { x: -102, y: -68, r: -0.5 },
      { x: -84, y: -22, r: 0.4 }, { x: 102, y: -4, r: -0.6 },
      { x: 74, y: 12, r: 0.2 }
    ];
    for (let i = 0; i < tris.length; i++){
      const tr = tris[i];
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.r);
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(0, -9); ctx.lineTo(9, 7); ctx.lineTo(-9, 7); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -5); ctx.lineTo(5, 4); ctx.lineTo(-5, 4); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Hoodie collar & neck
    ctx.fillStyle = '#f2b08a';
    ctx.beginPath();
    ctx.ellipse(0, -94, 24, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hoodie drawstrings
    ctx.strokeStyle = '#c2693a';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -82); ctx.quadraticCurveTo(-22, -48, -20, -24);
    ctx.moveTo(18, -82);  ctx.quadraticCurveTo(22, -48, 20, -24);
    ctx.stroke();

    // Bold white chest typography: EAT / SLEEP / TRAVEL / REPEAT
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 29px Impact, "Arial Black", sans-serif';
    ctx.fillText('EAT', 0, -56);
    ctx.font = '900 28px Impact, "Arial Black", sans-serif';
    ctx.fillText('SLEEP', 0, -28);
    ctx.font = '900 20px Impact, "Arial Black", sans-serif';
    ctx.fillText('TRAVEL', 0, -4);
    ctx.font = '800 14px Impact, "Arial Black", sans-serif';
    ctx.fillText('REPEAT', 0, 14);
    ctx.restore();

    // === Exact VJ Siddhu Caricature Head Sprite ===
    if (getState().headReady){
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.42)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      const hw = 152;
      const hh = 186;
      ctx.drawImage(headImg, -hw / 2 + 2, -264, hw, hh);
      ctx.restore();
    }

    ctx.restore();
  }

  function draw3DText(text, x, y, fontSize, tilt, fillTop, fillMid, fillBot, extrudeColor, outlineColor, extrudeDepth){
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.font = '900 ' + fontSize + 'px "Anton", Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    // 3D solid block extrusion layers
    for (let d = extrudeDepth; d >= 1; d--){
      ctx.fillStyle = d > extrudeDepth - 3 ? '#082f49' : extrudeColor;
      ctx.strokeStyle = d > extrudeDepth - 3 ? '#082f49' : extrudeColor;
      ctx.lineWidth = 14;
      ctx.strokeText(text, d * 0.45, d * 1.05);
      ctx.fillText(text, d * 0.45, d * 1.05);
    }

    // Thick dark outline
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 13;
    ctx.strokeText(text, 0, 0);

    // Glossy gradient face
    const tg = ctx.createLinearGradient(0, -fontSize * 0.45, 0, fontSize * 0.45);
    tg.addColorStop(0, fillTop);
    tg.addColorStop(0.52, fillMid);
    tg.addColorStop(1, fillBot);
    ctx.fillStyle = tg;
    ctx.fillText(text, 0, 0);

    // Specular inner rim highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 2;
    ctx.strokeText(text, 0, -1.5);
    ctx.restore();
  }

  function drawTitleReveal(t){
    if (t < 4.10) return;
    const p1 = easeOutBack(invLerp(4.12, 4.62, t), 1.7);
    const p2 = easeOutBack(invLerp(4.28, 4.78, t), 1.8);

    // "VJ SIDDHU" bold gold-orange 3D text
    ctx.save();
    ctx.translate(640, 488);
    ctx.scale(p1, p1);
    draw3DText('VJ SIDDHU', 0, 0, 128, -0.025, '#fef08a', '#facc15', '#ea580c', '#0369a1', '#0f172a', 13);

    // Tiny white airplane icon tucked under the V
    ctx.save();
    ctx.translate(-236, 30);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -12); ctx.lineTo(3, -3); ctx.lineTo(12, 2); ctx.lineTo(12, 5);
    ctx.lineTo(3, 3); ctx.lineTo(2.5, 9); ctx.lineTo(6, 12); ctx.lineTo(0, 10);
    ctx.lineTo(-6, 12); ctx.lineTo(-2.5, 9); ctx.lineTo(-3, 3); ctx.lineTo(-12, 5);
    ctx.lineTo(-12, 2); ctx.lineTo(-3, -3); ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // "VLOGS" bold tilted white 3D text
    if (p2 > 0.01){
      ctx.save();
      ctx.translate(640, 608);
      ctx.scale(p2, p2);
      draw3DText('VLOGS', 0, 0, 106, -0.055, '#ffffff', '#f1f5f9', '#cbd5e1', '#1e3a8a', '#0f172a', 11);
      ctx.restore();
    }
  }

  function drawConfetti(t){
    if (t < 3.55) return;
    const dtBase = t - 3.55;
    ctx.save();
    for (let i = 0; i < confetti.length; i++){
      const c = confetti[i];
      const dt = dtBase - c.delay;
      if (dt <= 0) continue;
      const drag = 1 - Math.exp(-dt * 1.45);
      const x = 640 + c.vx * drag * 1.35 + Math.sin(dt * 3 + i) * 16 + c.drift * dt;
      const y = 370 + c.vy * drag * 1.15 + 0.5 * 118 * dt * dt;
      if (y > 780) continue;

      const alpha = clamp(1 - Math.max(0, dt - 3.6) / 1.0, 0, 1);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(c.rot + c.vrot * dt);
      ctx.scale(1, Math.cos(c.flip + c.vflip * dt));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawFireworks(t){
    if (t < 4.10) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < fireworks.length; i++){
      const fw = fireworks[i];
      const dt = t - fw.t0;
      if (dt < 0 || dt > 1.35) continue;

      const p = clamp(dt / 1.25, 0, 1);
      const expand = easeOutCubic(p);
      const alpha = p < 0.2 ? p / 0.2 : clamp(1 - (p - 0.2) / 0.8, 0, 1);

      // Center flash
      if (p < 0.28){
        const fl = 1 - p / 0.28;
        const cg = ctx.createRadialGradient(fw.x, fw.y, 2, fw.x, fw.y, 48 * fl);
        cg.addColorStop(0, 'rgba(255,255,255,' + fl + ')');
        cg.addColorStop(0.5, 'rgba(125,211,252,' + (fl * 0.7) + ')');
        cg.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(fw.x, fw.y, 48 * fl, 0, Math.PI * 2);
        ctx.fill();
      }

      // Radial cyan-white spark streaks
      for (let k = 0; k < fw.rays.length; k++){
        const ray = fw.rays[k];
        const dist = fw.r * ray.spd * expand;
        const droop = 32 * p * p;
        const x2 = fw.x + Math.cos(ray.ang) * dist;
        const y2 = fw.y + Math.sin(ray.ang) * dist + droop;
        const x1 = fw.x + Math.cos(ray.ang) * Math.max(0, dist - ray.len * (1 - p * 0.45));
        const y1 = fw.y + Math.sin(ray.ang) * Math.max(0, dist - ray.len * (1 - p * 0.45)) + droop * 0.72;
        const tw = 0.65 + 0.35 * Math.sin(t * 24 + ray.twinkle);

        ctx.strokeStyle = 'rgba(224,242,254,' + (alpha * tw) + ')';
        ctx.lineWidth = 2.6 * (1 - p * 0.4);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Bright white spark tip
        ctx.fillStyle = 'rgba(255,255,255,' + (alpha * tw) + ')';
        ctx.beginPath();
        ctx.arc(x2, y2, 2.2 * (1 - p * 0.3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  return function renderFrame(t: number) {
    const state = getState();
    ({ vw, vh, dpr, isMobilePortrait } = state);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSkyAndClouds(t);
    if (state.shortIntro) return;
    const scale = Math.min(vw / (isMobilePortrait ? 880 : 1280), vh / 720);
    const ox = (vw - 1280 * scale) * 0.5;
    const oy = (vh - 720 * scale) * 0.5;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    if (t < 3.48) drawPhase1Globe(t);
    drawFlatVectorGlobe(t);
    drawConfetti(t);
    drawPhase2Highways(t);
    drawVJSiddhuCaricature(t);
    drawTitleReveal(t);
    drawFireworks(t);
    ctx.restore();
    drawElectricBorder(t);
  };
}
