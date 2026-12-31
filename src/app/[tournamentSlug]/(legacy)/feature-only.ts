// A page of something the organizer switches on. Off leaves no trace: a 404 at the address
// (NAVIGATION.md section 3), as `(site)/prizes` does. The old pages themselves draw without asking.
// Each page's package takes the check into its own loader: WP-40 (cards), WP-87 (pickem), WP-88 (fantasy).

import { notFound } from 'next/navigation';
import { loadShell } from '../load-shell';

export async function featureOnly(params: Promise<{ tournamentSlug: string }>, feature: 'cards' | 'pickem' | 'fantasy'): Promise<void> {
  const shell = await loadShell((await params).tournamentSlug);
  if (!shell?.features[feature].enabled) notFound();
}
