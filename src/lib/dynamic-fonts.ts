/**
 * Dynamic font utility to inject custom fonts into Tailwind at runtime
 * This script is used by the DynamicFontLoader component
 */

import { getFontVariableName, getFontClassName } from './google-fonts';

// The font table lives in the tournaments feature, which renders the theme's fonts on the server
// (WP-08); these names stay for the old admin pages.
export { BUILT_IN_LOCAL_FONT_IDS, OXANIUM_FONT_OPTIONS, fontFamily as getFontFamily } from '@/features/tournaments';

/**
 * Inject CSS for custom fonts into document
 * Creates CSS variables and font-family classes for Tailwind
 */
export function injectCustomFontStyles(customFonts: Array<{ family: string; id: string }>) {
  // Remove existing custom font styles
  const existingStyle = document.getElementById('custom-fonts-style');
  if (existingStyle) {
    existingStyle.remove();
  }

  if (!customFonts || customFonts.length === 0) {
    return;
  }

  // Create CSS rules for each custom font
  const cssRules = customFonts.map(font => {
    const variableName = getFontVariableName(font.family);
    const className = getFontClassName(font.family);
    
    return `
      .font-${className} {
        font-family: '${font.family}', var(--font-geist-sans), sans-serif;
      }
    `;
  }).join('\n');

  // Create and inject style element
  const style = document.createElement('style');
  style.id = 'custom-fonts-style';
  style.textContent = cssRules;
  document.head.appendChild(style);
}
