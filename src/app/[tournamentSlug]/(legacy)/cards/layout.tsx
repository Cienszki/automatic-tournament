import type { Metadata } from 'next';
import { onlyWith } from '../../load-shell';

// The card game and its duels (/cards/duel/[id], shared by link): kept out of search engines
export const metadata: Metadata = {
  title: 'Gra karciana',
  robots: { index: false, follow: false },
};

export default onlyWith('cards');
