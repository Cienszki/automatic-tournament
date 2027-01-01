// tournaments: reads about tournaments as a whole, and what every tournament page shows around its
// content: the theme as CSS variables and the links inside a tournament.
// Owns the sitemap's list of tournaments and its page rules, the slug lookup, the page shell (the
// tournament, its theme as a style sheet, its fonts), the adapter to the old `TournamentConfig`
// and `tournamentHref`. Does not own a tournament's own pages (each feature reads its part) or
// creating and editing tournaments (WP-43, WP-18a).
// Entry points: sitemapEntries, themeStyle, firstScreen (what to preload), longestPiece and nameWidths (does a text fit), asText, themeCssVariables, fontFamily, toTournamentConfig,
// tournamentHref (pure), TournamentBackground; the server reads are in queries.ts. The old pages' navbar
// (LegacyChrome, TournamentChrome) is in legacy.ts, apart, so that no page of the new frame loads it.

export { sitemapEntries, type ListedTournament, type SitemapEntry } from './domain/sitemap';
export { flatThemeCssVariables, themeCssVariables, type CssVariables } from './domain/theme';
export { firstScreen, rulesFonts, textFonts, type FirstScreen } from './domain/first-screen';
export { asText, headingRuler, longestPiece, nameWidths, type HeadingStyle } from './domain/heading-width';
export { themeStyle, type ThemeStyle } from './domain/theme-style';
export { BUILT_IN_LOCAL_FONT_IDS, OXANIUM_FONTS, fontFamily, type CustomFont } from './domain/fonts';
export { legacyTheme, toTournamentConfig, type ShellStage, type TournamentShellRow } from './domain/legacy-config';
export { tournamentHref, type Linkable } from './domain/links';
export { signUpsOpen, type Registration } from './domain/sign-ups';
export { openGraphLocale } from './domain/locale';
export { chromeImages, type ChromeImages } from './components/chrome-images';
export { TournamentBackground } from './components/TournamentBackground';
export { LegacyAdminNotice } from './components/LegacyAdminNotice';
