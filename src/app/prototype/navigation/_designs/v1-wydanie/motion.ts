// The moves of Wydanie, as Web Animations on transform and opacity only.
//
// grow:   a story opens into its page. The page's layer is a window that widens from the story's
//         slot to the whole screen while the page inside keeps its real size (the inner element is
//         counter-scaled frame by frame), and a copy of the story fades as it is overtaken.
// shrink: the reverse, back into the slot the page came from.
// slide:  a neighbour (the next team, the next match of the day) comes in from its side.
// rise:   anything else (a key, the index): the page settles up from a little below.

export interface Rect { left: number; top: number; width: number; height: number }

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const easeInOut = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

export const GROW_MS = 440;
export const SHRINK_MS = 380;

/** Keyframes for a window that goes from `from` to `to` (both in viewport pixels) and for its counter-scaled content. */
function windowFrames(from: Rect, to: Rect, W: number, H: number, ease: (p: number) => number, steps = 28) {
  const outer: Keyframe[] = [];
  const inner: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const p = ease(i / steps);
    const sx = Math.max(0.02, lerp(from.width, to.width, p) / W);
    const sy = Math.max(0.02, lerp(from.height, to.height, p) / H);
    const x = lerp(from.left, to.left, p);
    const y = lerp(from.top, to.top, p);
    outer.push({ transform: `translate(${x}px, ${y}px) scale(${sx}, ${sy})`, offset: i / steps });
    inner.push({ transform: `scale(${1 / sx}, ${1 / sy})`, offset: i / steps });
  }
  return { outer, inner };
}

const full = (): Rect => ({ left: 0, top: 0, width: window.innerWidth, height: window.innerHeight });

export interface LayerEls { outer: HTMLElement; inner: HTMLElement; plate: HTMLElement | null }

/** The new page's layer opens from `from`; returns every animation it started. */
export function grow(layer: LayerEls, from: Rect, origin: HTMLElement | null, under: HTMLElement | null): Animation[] {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const { outer, inner } = windowFrames(from, full(), W, H, easeOut);
  const timing: KeyframeAnimationOptions = { duration: GROW_MS, easing: 'linear', fill: 'both' };
  const out: Animation[] = [];
  layer.outer.style.transformOrigin = '0 0';
  layer.inner.style.transformOrigin = `0 ${layer.outer.scrollTop}px`;
  out.push(layer.outer.animate(outer, timing), layer.inner.animate(inner, timing));
  out.push(layer.inner.animate([{ opacity: 0 }, { opacity: 1, offset: 0.42 }, { opacity: 1 }], { duration: GROW_MS, fill: 'both' }));
  if (layer.plate) out.push(layer.plate.animate([{ opacity: 1 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }], { duration: GROW_MS, fill: 'both' }));
  if (under) out.push(under.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.985)' }], { duration: GROW_MS * 0.7, easing: 'ease-in', fill: 'both' }));
  if (origin) {
    const ghost = origin.cloneNode(true) as HTMLElement;
    ghost.querySelectorAll('video, iframe').forEach((x) => x.remove());
    ghost.removeAttribute('href');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.setAttribute('inert', '');
    Object.assign(ghost.style, { position: 'fixed', left: '0', top: '0', width: `${from.width}px`, height: `${from.height}px`, margin: '0', zIndex: '35', pointerEvents: 'none', transformOrigin: '0 0', overflow: 'hidden' });
    document.body.appendChild(ghost);
    const s = W / Math.max(1, from.width);
    const a = ghost.animate(
      [{ transform: `translate(${from.left}px, ${from.top}px) scale(1)`, opacity: 1 }, { transform: `translate(${lerp(from.left, 0, 0.5)}px, ${lerp(from.top, 40, 0.5)}px) scale(${lerp(1, s, 0.5)})`, opacity: 0, offset: 0.4 }, { transform: `translate(0px, 40px) scale(${s})`, opacity: 0 }],
      { duration: GROW_MS, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' },
    );
    const remove = () => ghost.remove();
    a.addEventListener('finish', remove);
    a.addEventListener('cancel', remove);
    out.push(a);
  }
  return out;
}

/** The page that is left goes back into its slot `to`, over the place it returns to. */
export function shrink(layer: LayerEls, to: Rect, under: HTMLElement | null): Animation[] {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const { outer, inner } = windowFrames(full(), to, W, H, easeInOut);
  const timing: KeyframeAnimationOptions = { duration: SHRINK_MS, easing: 'linear', fill: 'both' };
  layer.outer.style.transformOrigin = '0 0';
  layer.inner.style.transformOrigin = `0 ${layer.outer.scrollTop}px`;
  const out = [layer.outer.animate(outer, timing), layer.inner.animate(inner, timing), layer.inner.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: SHRINK_MS, fill: 'both' })];
  if (layer.plate) out.push(layer.plate.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], { duration: SHRINK_MS, fill: 'both' }));
  if (under) out.push(under.animate([{ opacity: 0, transform: 'scale(.985)' }, { opacity: 1, transform: 'scale(1)' }], { duration: SHRINK_MS * 0.8, easing: 'ease-out', fill: 'both' }));
  return out;
}

export function slide(incoming: HTMLElement, leaving: HTMLElement | null, sign: 1 | -1): Animation[] {
  const t: KeyframeAnimationOptions = { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' };
  const out = [incoming.animate([{ transform: `translateX(${sign * 56}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], t)];
  if (leaving) out.push(leaving.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-sign * 56}px)`, opacity: 0 }], { ...t, duration: 220 }));
  return out;
}

export function rise(incoming: HTMLElement, leaving: HTMLElement | null, down = false): Animation[] {
  const out = [incoming.animate([{ transform: `translateY(${down ? -14 : 22}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' })];
  if (leaving) out.push(leaving.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${down ? 18 : -8}px)` }], { duration: 200, easing: 'ease-in', fill: 'both' }));
  return out;
}

/** The slot on a page that leads to `path`, if it is on screen. */
export function slotFor(root: HTMLElement, path: string): HTMLElement | null {
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('a[href]')).filter((a) => { try { return new URL(a.href).pathname === path; } catch { return false; } });
  for (const a of links) {
    const el = (a.closest('[data-story]') as HTMLElement | null) ?? a;
    const r = el.getBoundingClientRect();
    if (r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < window.innerHeight) return el;
  }
  return null;
}
