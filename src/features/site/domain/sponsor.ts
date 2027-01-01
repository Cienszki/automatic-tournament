// The tournament's sponsor as one more place of the navigation (NAVIGATION.md section 15): its square mark
// where the other places have an icon, its name as the word, a link to its own page. Pure.

import type { PictureFrame, Presentation } from '@/platform/db/schema/json';
import { webAddress } from '@/platform/text';

export interface Sponsor {
  name: string;
  url: string;
  /** Stands for a missing mark. */
  initials: string;
  /** The picture of the mark, drawn in the icons' colour, and its place in a box, in shares of the box. */
  mark: { src: string; width: number; height: number; left: number; top: number } | null;
}

/** The part of a picture inside `frame`, filling a square box. */
export function markOf(frame: PictureFrame, src: string): NonNullable<Sponsor['mark']> {
  const width = 1 / (frame.x[1] - frame.x[0]);
  const height = width / frame.ratio;
  return { src, width, height, left: -frame.x[0] * width, top: -frame.y[0] * height };
}

/** Null when the organizer has none, or gave no page to open. `picture`: a smaller copy of the mark's file. */
export function sponsorOf({ sponsor }: Pick<Presentation, 'sponsor'>, picture: (src: string) => string): Sponsor | null {
  const url = webAddress(sponsor.url);
  if (!sponsor.enabled || !url) return null;
  const name = sponsor.name?.trim() || new URL(url).hostname.replace(/^www\./, '');
  const words = name.split(/[\s.]+/).filter(Boolean);
  return { name, url, initials: (words.length > 1 && sponsor.name ? [words[0][0], words[1][0]].join('') : name[0]).toUpperCase(), mark: sponsor.mark ? markOf(sponsor.mark, picture(sponsor.mark.src)) : null };
}
