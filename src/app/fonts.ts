import localFont from 'next/font/local';

// The site's other fonts are declared in fonts.css, whose addresses a tournament's layout can
// preload. This one stays with next/font: it is licensed for personal use and no theme can name it
// (docs/overhaul/spikes/WP-09a.md). Not preloaded: a browser downloads it only when text uses it.
export const neonBines = localFont({
  src: './fonts/NeonBines.ttf',
  display: 'swap',
  preload: false,
  variable: '--font-neon-bines', // This is how you'll refer to it in CSS
});
