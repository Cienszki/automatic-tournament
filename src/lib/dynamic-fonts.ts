// The font table lives in the tournaments feature, which renders the theme's fonts on the server
// (WP-08); these names stay for the old admin pages, with the pickers' labels.
import { OXANIUM_FONTS } from '@/features/tournaments/domain/fonts';

export { BUILT_IN_LOCAL_FONT_IDS, fontFamily as getFontFamily } from '@/features/tournaments/domain/fonts';

/** Oxanium in the admin font pickers. */
export const OXANIUM_FONT_OPTIONS = OXANIUM_FONTS.map((font) => ({
  ...font,
  label: font.id === 'local-oxanium' ? 'Oxanium (automatyczna grubość)' : font.family,
}));
