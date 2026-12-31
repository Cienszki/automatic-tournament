// Historie: the season's best moments (`buildFacts`, spread by `pickFacts`), as numbers and ids; the page
// words them. Pure.

import type { Model } from '../model';
import { buildFacts, pickFacts } from '../teasers';

export interface Story {
  /** `rec-kills`, `mvp`, `roast-tourist`… */
  id: string;
  big: string;
  hero: number;
  player: string | null;
  team: string | null;
  args: Record<string, string | number>;
}

const STORIES = 16;

export const storiesView = (model: Model): Story[] => pickFacts(buildFacts(model), STORIES).filter((f) => f.id !== 'achlit')
  .map((f) => ({ id: f.id, big: f.big, hero: f.heroId ?? 0, player: f.player?.id ?? null, team: f.team?.id ?? null, args: f.args ?? {} }));
