// A tournament's theme as CSS custom properties, rendered by the server into the page's HTML
// (ADR-08), so the first paint already has the tournament's colours and no script applies them.
// The names are the ones the old TournamentContext set on <html>, so view components that read
// `var(--tournament-primary)` work unchanged. Fonts are mapped from the theme's keys to real
// families (./fonts). WP-27 adds the guard rails (contrast, sizes). Pure: no React, no database.

import type { Theme } from '@/platform/db/schema/json';
import { fontFamily } from './fonts';

export type CssVariables = Record<`--${string}`, string>;

// A value goes into a style attribute. Anything that could end the declaration, open a block or
// load a resource is refused; the variable then falls back to the site's default.
const UNSAFE = /[;{}<>\\]|url\(|expression\(|@import/i;

const safe = (value: string | undefined): string | undefined => {
  const v = value?.trim();
  return v && v.length <= 200 && !UNSAFE.test(v) ? v : undefined;
};

/** A font of the theme as a `font-family` value; an empty role stays unset. */
const cssFont = (theme: Theme, value: string | undefined): string | undefined =>
  (value?.trim() ? fontFamily(value, theme.fonts.custom) : undefined);

export function themeCssVariables(theme: Theme): CssVariables {
  const c = theme.colors;
  const text = safe(c.text);
  const entries: [`--${string}`, string | undefined][] = [
    ['--tournament-primary', safe(c.primary)],
    ['--tournament-secondary', safe(c.secondary)],
    ['--tournament-accent', safe(c.accent)],
    ['--tournament-background', safe(c.background)],
    ['--tournament-bg-gradient', safe(c.backgroundGradient) ?? safe(c.background)],
    ['--tournament-card', safe(c.card)],
    ['--tournament-text', text],
    ['--tournament-muted', safe(c.mutedText)],
    ['--tournament-border', safe(c.border)],
    ['--tournament-heading', safe(c.heading) ?? text],
    ['--tournament-title', safe(c.title) ?? text],
    ['--tournament-section-header', safe(c.sectionHeader) ?? text],
    ['--tournament-primary-text', safe(c.primaryText) ?? text],
    ['--tournament-secondary-text', safe(c.secondaryText) ?? safe(c.mutedText)],
    ['--tournament-glow', safe(c.glow) ?? safe(c.primary)],
    ['--tournament-header-font', cssFont(theme, theme.fonts.header)],
    ['--tournament-body-font', cssFont(theme, theme.fonts.text) ?? cssFont(theme, theme.fonts.body)],
  ];
  return Object.fromEntries(entries.filter((e): e is [`--${string}`, string] => e[1] !== undefined)) as CssVariables;
}
