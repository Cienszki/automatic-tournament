// What the rules pages read, kept out of the page files so a test can run it. Null means "no such
// public tournament", or no such section: the page answers not-found.

import { sectionOf } from '@/features/content';
import { getRulebook } from '@/features/content/queries';
import { rulesFonts } from '@/features/tournaments';
import { frameOf } from '@/features/tournaments/queries';
import { assetOrigin } from '@/platform/origins';
import { httpsAddress } from '@/platform/text';
import { loadShell } from '../../load-shell';

/** The weights the rules are written in: the text, and what the organizer marks in it. */
const WEIGHTS = [400, 600];

export async function loadRulesPage(slug: string, word?: string) {
  const shell = await loadShell(slug);
  if (!shell) return null;
  const book = await getRulebook(shell.id);
  const section = word === undefined ? undefined : sectionOf(book, word);
  if (word !== undefined && !section) return null;
  return {
    frame: frameOf(shell), book, section,
    discord: httpsAddress(shell.presentation.links.discord),
    fonts: book.length ? rulesFonts(shell.theme, WEIGHTS, assetOrigin()) : [],
  };
}
