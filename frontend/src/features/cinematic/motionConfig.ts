export const INTRO_MOTION = {
  fullDuration: 8.0,
  shortDuration: 1.8,
  dismissFadeMs: 480,
  audioFadeTailSec: 0.35,
  mobileBreakpoint: 860,
  mobileDprCap: 1.5,
  desktopDprCap: 2,
  storageKeys: {
    sessionSeen: 'dg_intro_seen',
    localSeen: 'vjs_intro_seen',
  },
} as const;

export const STORY_MOTION = {
  duration: 3.85,
  chapterTimes: [0, 1.34, 2.85] as const,
  chapterThresholds: {
    act1End: 0.62,
    act2End: 2.12,
  },
  acts: [
    ['ACT 01', 'THE SPARK'],
    ['ACT 02', 'ADAVADI GANG'],
    ['ACT 03', 'WEAR THE FILM'],
  ] as Array<[string, string]>,
  whispers: {
    spark: 'One voice. One gang. Step inside VJ Siddhu’s world.',
    transition: 'Behind the spotlight rides a crew that plays by its own rules.',
    gang: 'Chennai streets. Unfiltered chaos. Meet the Adavadi gang.',
    fanTee: 'The film now lives on you. Hit Spin Flavour or drag the tee.',
    limitedTee: '1,000 numbered ivory pieces. Printed signature. Yours to claim.',
  },
  lenis: {
    lerp: 0.135,
    smoothWheel: true,
    syncTouch: false,
    autoRaf: false,
  },
  scrollFollowMs: {
    coarse: 22,
    fine: 56,
  },
  spinDurationSec: 0.88,
  ratioEpsilon: 0.0005,
} as const;

export const PEEK_FOOTER_MOTION = {
  revealThreshold: 0.12,
  maxParallaxX: 11,
  maxTiltDeg: 2.6,
  sunParallaxX: -14,
  waveDurationMs: 720,
  bubbleAutoHideMs: 4200,
} as const;
