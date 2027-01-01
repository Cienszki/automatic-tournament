// What Start's first screen is drawn from: the organizer's style with its pictures, the title, the
// description and the links (NAVIGATION.md section 15). A style that has nothing to show here (a clip nobody
// uploaded) falls back to the plain logo, as today's page does. Pure; plain JSON.

import { nameWidths } from '@/features/tournaments';
import type { HeroStyle, PictureFrame, Presentation, Theme } from '@/platform/db/schema/json';

export interface Clip { url: string; mobileUrl: string | null; posterUrl: string | null }
export interface HeroArt { id: number; mirror: boolean }
/** One still picture: a hero in the theme's light, or the page's own pictures put together. */
export type Still = { kind: 'hero'; hero: HeroArt } | { kind: 'own' };
export type SideArt = { kind: 'picture'; src: string } | { kind: 'hero'; hero: HeroArt };

export interface StartHero {
  style: HeroStyle;
  glow: boolean;
  /** Where the socials stand: the upper right corner, or beside the title. */
  socials: 'corner' | 'title';
  logo: { src: string; frame: PictureFrame | null } | null;
  /** The tournament's name in capitals, where it stands for a missing logo, and its width in ems on one line and on two. */
  name: { text: string; one: number; two: number };
  /** The clip, or the picture where the organizer has one instead. */
  clip: Clip | null;
  picture: string | null;
  crt: boolean;
  left: SideArt;
  right: SideArt;
  still: Still;
  gallery: Still[];
  background: string | null;
}

export type SocialKey = 'twitch' | 'youtube' | 'instagram' | 'tiktok';
export interface StartWords {
  title: string;
  description: string | null;
  discord: string | null;
  trailer: string | null;
  socials: { key: SocialKey; href: string }[];
}

/** For a tournament without pictures, until its organizer chooses heroes of its own. */
const HEROES: readonly HeroArt[] = [{ id: 49, mirror: true }, { id: 104, mirror: false }, { id: 69, mirror: false }];

type Slot = NonNullable<Presentation['hero']['media']>['full'];
/** A clip the page can play: over https, and a file (a playlist plays only in Safari). */
const playable = (v: NonNullable<Slot>['video']): Clip | null =>
  (v && v.url.startsWith('https://') && !/\.m3u8(?:[?#]|$)/i.test(v.url) ? { url: v.url, mobileUrl: v.mobileUrl ?? null, posterUrl: v.posterUrl ?? null } : null);

const NEEDS_CLIP: readonly HeroStyle[] = ['band', 'full-clip'];

function styleOf(hero: Presentation['hero'], has: { clip: boolean; picture: boolean }): HeroStyle {
  // Until the organizer chooses one, the style that is nearest to the page they made before.
  const wanted = hero.style ?? (hero.layout === 'three-images' ? 'sides' : hero.layout === 'video' ? 'full-clip' : 'clip');
  if (NEEDS_CLIP.includes(wanted) && !has.clip) return 'logo';
  return wanted === 'clip' && !has.clip && !has.picture ? 'logo' : wanted;
}

export function startHero(presentation: Presentation, theme: Theme, name: string): StartHero {
  const { hero } = presentation;
  const [full, promo] = [playable(hero.media?.full?.video), hero.media?.promo?.type === 'video' ? playable(hero.media.promo.video) : null];
  const clip = full && hero.layout === 'video' ? full : promo ?? full;
  const picture = hero.promoImageUrl ?? null;
  const main = theme.logos.main?.trim();
  const art = [0, 1, 2].map((i) => { const own = hero.heroes?.[i]; return own ? { id: own.id, mirror: own.mirror ?? false } : HEROES[i]; });
  const background = theme.background.imageUrl?.trim() || null;
  const side = (src: string | undefined, hero: HeroArt): SideArt => (src ? { kind: 'picture', src } : { kind: 'hero', hero });
  const still: Still = background && !hero.heroes?.length ? { kind: 'own' } : { kind: 'hero', hero: art[1] };
  return {
    style: styleOf(hero, { clip: clip !== null, picture: picture !== null }), glow: hero.glow ?? false, socials: hero.socials ?? 'corner',
    logo: main ? { src: main, frame: hero.logoFrame?.src === main ? hero.logoFrame : null } : null,
    name: { text: name, ...nameWidths(theme, 'name', name.toUpperCase()) }, clip, picture, crt: hero.videoCrt !== false, background,
    left: side(hero.leftImageUrl, art[0]), right: side(hero.rightImageUrl, art[2]),
    still, gallery: [{ kind: 'hero', hero: art[0] }, still, { kind: 'hero', hero: art[2] }],
  };
}

const SOCIALS: readonly SocialKey[] = ['twitch', 'youtube', 'instagram', 'tiktok'];

export function startWords({ hero, links }: Presentation, tournament: { name: string; description: string | null }): StartWords {
  // The end of the sign-ups is said by the moment, from its real date; written into the description it stays after it has passed.
  const description = tournament.description?.replace(/\s*Zapisy do [\d.]+\s*$/i, '').trim() || null;
  return {
    title: hero.title?.trim() || tournament.name, description, discord: links.discord ?? null, trailer: hero.trailerUrl ?? null,
    socials: SOCIALS.flatMap((key) => (links[key] ? [{ key, href: links[key] }] : [])),
  };
}
