// A team's name as large as it fits: on one line, or, when that would make it too small, on two
// lines between words; never cut and never broken inside a word. The style sheet chooses the size
// from the room it has and the name's own width, which the server measures from the font's tables,
// so the first paint is already right and no script runs for it. In the theme's heading font, or
// (`plain`) in its text font, as dense lists set it.

import type { CSSProperties } from 'react';
import { nameWidths } from '@/features/tournaments';
import type { Theme } from '@/platform/db/schema/json';
import './team-name.css';

interface TeamNameProps { theme: Theme; locale: string; text: string; plain?: boolean; className?: string; style?: CSSProperties }

/** The theme with its text font as the heading font, to measure text that is not a heading. */
const asText = (theme: Theme): Theme => ({ ...theme, fonts: { ...theme.fonts, header: theme.fonts.text?.trim() || theme.fonts.body?.trim() || 'geist' } });

export function TeamName({ theme, locale, text, plain = false, className = '', style }: TeamNameProps) {
  const { one, two } = plain ? nameWidths(asText(theme), 'name', text) : nameWidths(theme, 'name', text.toLocaleUpperCase(locale));
  return (
    <span className={`tname ${plain ? 'tname-plain' : 'font-logik-extended-bold'} ${className}`} style={style}>
      <span className="tname-in" style={{ '--w1': one.toFixed(3), '--w2': two.toFixed(3) } as CSSProperties}>{text}</span>
    </span>
  );
}

/** Whether names in the heading font keep about the room the text font needs (dense drawings use the text font otherwise). */
export function headingIsNarrow(theme: Theme): boolean {
  const sample = 'Agresywny Pilates';
  return nameWidths(theme, 'name', sample.toUpperCase()).one / nameWidths(asText(theme), 'name', sample.toUpperCase()).one < 1.3;
}
