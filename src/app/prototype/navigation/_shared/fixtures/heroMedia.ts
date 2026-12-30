// FIXTURE: what the styles of Start draw from, for every tournament. A style must work everywhere, so a
// tournament without a clip borrows PDL S2's, and one without pictures gets hero art. `crop` is the part of a
// logo or a side picture that is drawn on (x, y, width, height in the file's pixels), without its empty margins:
// in the finished product this is worked out when the file is uploaded.

import type { TournamentConfig } from '@/types/tournament';
import type { TournamentSlug } from '../types';

export interface Cropped { src: string; w: number; h: number; crop: [number, number, number, number] }
/** A still artwork: a hero's render (`hero`), or the page's own pictures; `focus`: the point that stays in view. */
export interface Still { hero?: number; focus: string; mirror?: boolean }
export interface Side { hero?: number; pic?: Cropped; mirror?: boolean }
export interface HeroKit { logo: Cropped | null; still: Still; left: Side; right: Side; own: number; /** Several stills, for Tryptyk and Pokaz obrazów. */ gallery: Still[] }

const CLIP = 'https://vz-5fa7cfa5-146.b-cdn.net/1921298b-0546-4031-b452-93b6cff822c7';
export const CLIP_FIXTURE = { url: `${CLIP}/play_720p.mp4`, posterUrl: `${CLIP}/thumbnail.jpg` };

export function heroKit(slug: TournamentSlug, x: TournamentConfig | null | undefined, logo: string | null | undefined): HeroKit {
  const at = (src: string | null | undefined, w: number, h: number, crop: Cropped['crop']): Cropped | null => (src ? { src, w, h, crop } : null);
  switch (slug) {
    case 'pdl-s2': return { gallery: [{ hero: 49, focus: '50% 30%', mirror: true }, { hero: 104, focus: '50% 30%' }, { hero: 69, focus: '50% 30%' }], own: 2, logo: at(logo, 3840, 2160, [764, 232, 2250, 1566]), still: { hero: 104, focus: '50% 30%' }, left: { hero: 49, mirror: true }, right: { hero: 69 } };
    case 'pdl': return { gallery: [{ hero: 104, focus: '50% 30%', mirror: true }, { hero: 129, focus: '50% 30%' }, { hero: 8, focus: '50% 30%' }], own: 1, logo: at(logo, 1200, 675, [238, 73, 704, 439]), still: { hero: 129, focus: '50% 30%' }, left: { hero: 104, mirror: true }, right: { hero: 8 } };
    // The live file has an opaque dark rectangle; the same logo without it is already in public/.
    case 'letnia': return { gallery: [{ hero: 17, focus: '50% 30%' }, { hero: 74, focus: '50% 30%' }, { hero: 126, focus: '50% 30%' }], own: 1, logo: at('/logos/letnia/letnia-logo-transparent.png', 1248, 773, [59, 105, 1188, 667]), still: { hero: 74, focus: '50% 30%' }, left: { hero: 17 }, right: { hero: 126 } };
    case 'wiosenna': return {
      gallery: [{ hero: 114, focus: '50% 30%' }, { focus: '70% 45%' }, { hero: 46, focus: '50% 30%' }],
      own: 3, logo: at(logo, 1806, 834, [12, 11, 1794, 816]), still: { focus: '70% 45%' },
      left: { pic: at(x?.heroLeftImageUrl, 2336, 1760, [0, 141, 2242, 1478]) ?? undefined }, right: { pic: at(x?.heroRightImageUrl, 2336, 1760, [199, 244, 2137, 1363]) ?? undefined },
    };
  }
}
