export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const lerpNum = (a: number, b: number, t: number) => a + (b - a) * t;

export const shift = (x: number, y: number) => `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;

export const fadeEl = (el: HTMLElement | null | undefined, value: number) => {
  if (!el) return;
  const opacity = String(Math.round(value * 1000) / 1000);
  if (el.style.opacity !== opacity) el.style.opacity = opacity;
};

export const transformEl = (el: HTMLElement | null | undefined, value: string) => {
  if (!el) return;
  if (el.style.transform !== value) el.style.transform = value;
};

export const limit = (x: number) => Math.max(0, Math.min(1, x));

export const smooth = (x: number) => {
  const t = limit(x);
  return t * t * (3 - 2 * t);
};
