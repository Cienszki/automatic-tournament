// A team's name in the theme's heading font, as large as it fits: on one line, or, when that would
// make it too small, on two lines between words; never cut and never broken inside a word. The style
// sheet chooses the size from the room it has and the name's own width, which the server measures
// from the font's tables, so the first paint is already right and no script runs for it.

import type { CSSProperties } from 'react';
import { nameWidths } from '@/features/tournaments';
import type { Theme } from '@/platform/db/schema/json';

interface TeamNameProps { theme: Theme; locale: string; text: string; className?: string; style?: CSSProperties }

export function TeamName({ theme, locale, text, className = '', style }: TeamNameProps) {
  const { one, two } = nameWidths(theme, 'name', text.toLocaleUpperCase(locale));
  return (
    <span className={`tname font-logik-extended-bold ${className}`} style={style}>
      <span className="tname-in" style={{ '--w1': one.toFixed(3), '--w2': two.toFixed(3) } as CSSProperties}>{text}</span>
    </span>
  );
}
