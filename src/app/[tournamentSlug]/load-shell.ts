// The tournament of a request, read once however many layouts, pages and metadata functions ask
// for it while one page renders (React's per-request cache). Null: unknown slug, or a draft.

import 'server-only';
import { cache } from 'react';
import { getPublicTournamentShell } from '@/features/tournaments/queries';

export const loadShell = cache(getPublicTournamentShell);
