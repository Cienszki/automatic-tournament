// The heroes' films: Valve's own loops of the figures in renders.ts, small copies of them (90 MB in all,
// 1 to 20 MB each in the original), kept outside the repository. NEXT_PUBLIC_HERO_FILMS is the address of
// the folder that holds them as `<Valve's name>.webm`; without it every figure stays a still picture
// (docs/DEV_SETUP.md). This is the only place that reads it.

const FOLDER = process.env.NEXT_PUBLIC_HERO_FILMS?.trim().replace(/\/+$/, '') ?? '';

/** Films on another canvas than their pictures (compared on 2026-12-31): these two heroes stand still. */
const STILL = new Set(['jakiro', 'primal_beast']);

/** The film's address, or null when this hero does not move. */
export const filmOf = (name: string): string | null => (FOLDER && !STILL.has(name) ? `${FOLDER}/${name}.webm` : null);

/**
 * Whether this browser may play them: never on a phone or a touch screen, never with reduced motion, and
 * not in Safari, which draws a WebM's transparent background black.
 */
export function canPlayFilms(): boolean {
  const ua = navigator.userAgent;
  const safari = /iPhone|iPad|iPod/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|Android/.test(ua));
  return FOLDER !== '' && !safari
    && window.matchMedia('(min-width: 1024px) and (hover: hover)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
