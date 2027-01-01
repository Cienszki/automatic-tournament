// The old home page's rules for its hero panels, kept for the prototype alone: the site reads them from
// `src/features/start/domain/hero.ts` now.

import type { HeroLayout, HeroMediaSlot, HeroSlotVideo, TournamentConfig } from '@/types/tournament';

type HeroFields = Pick<TournamentConfig, 'heroLayout' | 'heroMedia'>;

const isHttps = (url: string | undefined): url is string => !!url && url.startsWith('https://');
/** HLS playlists play natively only in Safari — a plain <video> elsewhere shows nothing. */
const isHlsPlaylist = (url: string) => /\.m3u8(?:[?#]|$)/i.test(url);

/**
 * The panel's video when that panel is set to show one, else null. Ignored, so
 * the panel shows its image instead: non-https URLs (browsers block http video
 * on an https page) and HLS playlists (a Bunny link whose conversion to MP4
 * failed, or any other .m3u8 an organizer pasted).
 */
export function slotVideo(t: HeroFields | null | undefined, slot: HeroMediaSlot): HeroSlotVideo | null {
  const media = t?.heroMedia?.[slot];
  if (!isHttps(media?.video?.url) || isHlsPlaylist(media!.video!.url)) return null;
  return slot === 'full' || media!.type === 'video' ? media!.video! : null;
}

/** The layout actually rendered: 'video' without a clip falls back to 'logo-promo'. */
export function resolveHeroLayout(t: HeroFields | null | undefined): HeroLayout {
  const layout = t?.heroLayout ?? 'logo-promo';
  return layout === 'video' && !slotVideo(t, 'full') ? 'logo-promo' : layout;
}
