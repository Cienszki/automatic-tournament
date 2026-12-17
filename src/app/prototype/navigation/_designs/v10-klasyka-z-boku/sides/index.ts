// The side navigations of v10, by their number in ?side=N. Adding one: a file here and a line below.

import type { SideVariant } from '../kit';
import list from './List';
import rail from './Rail';

export const SIDES: Record<number, SideVariant> = {
  1: list,
  2: rail,
};
