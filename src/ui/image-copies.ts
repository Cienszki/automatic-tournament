// Smaller copies of organizers' uploads, made by Next's image optimizer. Organizers upload what they
// have (one imported background is a 23.8 MB PNG, one page's team logos 23 MB), so the site shows
// copies of the size it needs; an image from anywhere but our own buckets is loaded as it is. The addresses come
// from next/image, so they are always ones the optimizer answers. Works on the server and in the
// browser: the same copies on both, or the page would not hydrate.

import { getImageProps } from 'next/image';
import { isUploadAddress } from '@/platform/origins/config.mjs';
import type { ImageSource } from './resized-image';

// Written out because Next puts only literal NEXT_PUBLIC_* reads into the browser's code.
const BUCKETS = {
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  NEXT_PUBLIC_UPLOAD_BUCKETS: process.env.NEXT_PUBLIC_UPLOAD_BUCKETS,
};
/** Formats the optimizer does not resize (SVG) or keeps at full size (an animation). */
const NOT_RESIZED = /\.(svg|gif)$/i;

/** Whether the optimizer may resize an image; Firebase Storage encodes the file's path in the address. */
export function isResizable(src: string): boolean {
  try {
    return isUploadAddress(src, BUCKETS) && !NOT_RESIZED.test(decodeURIComponent(new URL(src).pathname));
  } catch {
    return false;
  }
}

/**
 * Copies of an image as `<address> <width>w`, of the widths asked for. The widths are next/image's
 * own (its default `deviceSizes` and `imageSizes`); the optimizer answers no other. `quality` is one
 * of next.config.mjs's.
 */
export function imageCopies(src: string, widths: readonly number[], quality = 75): string[] {
  // A `sizes` this small makes next/image list every width it has.
  const all = getImageProps({ src, alt: '', fill: true, sizes: '1vw', quality }).props.srcSet ?? '';
  return all.split(', ').filter((copy) => widths.some((w) => copy.endsWith(` ${w}w`)));
}

/** One copy for every screen, or the image as it is where the optimizer does not resize it. */
function oneCopy(src: string, width: number): ImageSource {
  const copy = isResizable(src) ? imageCopies(src, [width])[0]?.split(' ')[0] : undefined;
  return copy ? { src, srcSet: copy } : { src };
}

/**
 * The one width every team logo is asked for, wherever it stands: no box is wider than 96 px, and
 * twice that for a dense screen fits in it. One width means one copy per team on the whole site,
 * which the next page finds in the browser's cache, and one transformation per team a month.
 */
const TEAM_LOGO_WIDTH = 256;

export const teamLogoSource = (src: string): ImageSource => oneCopy(src, TEAM_LOGO_WIDTH);

/** A division's medal stands at 32 px, on a large dense screen at three times that. */
export const medalSource = (src: string): ImageSource => oneCopy(src, 96);
