import type { Metadata } from 'next';
import { featureOnly } from '../feature-only';

// The card game and its duels (/cards/duel/[id], shared by link): kept out of search engines
export const metadata: Metadata = {
  title: 'Gra karciana',
  robots: { index: false, follow: false },
};

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

/** Only where the organizer has the game. */
export default async function CardsLayout({ children, params }: Props) {
  await featureOnly(params, 'cards');
  return children;
}
