// The images around every page of a tournament (background, navbar logos) as the browser should
// load them: an upload in a few smaller copies (src/ui/image-copies.ts), anything else as it is.

import { getImageProps } from 'next/image';
import { imageCopies, isResizable } from '@/ui/image-copies';
import type { ImageSource } from '@/ui/resized-image';
import type { NavbarLogoImages } from './NavbarLogos';

export interface BackgroundSource extends ImageSource {
  /** How it fills the window, or null when only a CSS background can show it. */
  fit: 'cover' | 'contain' | null;
  /** A copy of a few kB for the first paint; the sharp one is laid over it when it arrives. */
  preview?: string;
  /** Only as a CSS background: the address to preload, which a browser would else find late. */
  preload?: string;
}

export interface ChromeImages extends NavbarLogoImages {
  background: BackgroundSource | null;
}

/**
 * The widths of the sharp background: a small window, a phone (which crops a landscape image, so it
 * needs a wide one) or a desktop, and a large or dense desktop. Three, plus the preview, and not
 * next/image's eight, because the free plan counts every resized copy.
 */
const BACKGROUND_WIDTHS = [1200, 2048, 3840];
const PREVIEW = { width: 640, quality: 60 };
/** The widest the navbar shows each logo (TournamentNavbar's max-width classes), in CSS pixels. */
const LOGO_WIDTH = { inline: 300, organizer: 68 };

function backgroundSource(background: { imageUrl?: string; size?: string }): BackgroundSource | null {
  const src = background.imageUrl?.trim();
  if (!src) return null;
  const size = background.size?.trim() || 'cover';
  const fit = size === 'cover' || size === 'contain' ? size : null;
  // `auto` shows the image at its own size, which a resized copy would change.
  if (!fit) return { src, fit, ...(isLoadable(src) ? { preload: src } : {}) };
  if (!isResizable(src)) return { src, fit };
  const preview = imageCopies(src, [PREVIEW.width], PREVIEW.quality)[0]?.split(' ')[0];
  return { src, fit, srcSet: imageCopies(src, BACKGROUND_WIDTHS).join(', '), ...(preview ? { preview } : {}) };
}

/** An address the HTML may ask for ahead of time; anything else is left to the page. */
const isLoadable = (src: string): boolean => /^https:\/\/[^\s"'<>]+$/.test(src) || /^\/[^/\s"'<>][^\s"'<>]*$/.test(src);

function logoSource(address: string | undefined, width: number): ImageSource | null {
  const src = address?.trim();
  if (!src) return null;
  if (!isResizable(src)) return { src };
  const { srcSet } = getImageProps({ src, alt: '', width, height: 40 }).props;
  return srcSet ? { src, srcSet } : { src };
}

interface ThemeImages {
  background: { imageUrl?: string; size?: string };
  logos: { inline?: string; organizer?: string };
}

export const chromeImages = ({ background, logos }: ThemeImages): ChromeImages => ({
  background: backgroundSource(background),
  inlineLogo: logoSource(logos.inline, LOGO_WIDTH.inline),
  organizerLogo: logoSource(logos.organizer, LOGO_WIDTH.organizer),
});
