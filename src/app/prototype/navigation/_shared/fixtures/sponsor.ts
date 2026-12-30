// FIXTURE: the sponsor as the rail and the phone show it: a name, a square mark and a page. Wiosenna's is its
// real one: the mark is the square at the start of the wordmark the organizer uploaded (`crop`, in the file's
// pixels), drawn in the icons' colour. PDL S2 has none; "Sponsor" is invented so the place shows on a dark theme.

import type { TournamentSlug } from '../types';

export interface Sponsor { name: string; url: string; mark: { src: string; w: number; h: number; crop: [number, number, number, number] } | null; initials: string }

const DM = 'https://firebasestorage.googleapis.com/v0/b/tournament-tracker-f35tb.firebasestorage.app/o/tournament-assets%2Fwiosenna%2Fwiosenna-sponsor-674fb1ec-0600-4772-8b6e-ec93ef4bcc33.png?alt=media&token=81b45d4a-c0b6-4644-ad18-062cde15edc0';

export const SPONSORS: Partial<Record<TournamentSlug, Sponsor>> = {
  wiosenna: { name: 'Dream Machines', url: 'https://dreammachines.pl/pl/?utm_content=dota2', mark: { src: DM, w: 2000, h: 400, crop: [113, 80, 240, 240] }, initials: 'DM' },
  'pdl-s2': { name: 'Sponsor', url: 'https://example.com', mark: null, initials: 'S' },
};
