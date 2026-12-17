// The side navigations of v10, by their number in ?side=N. Adding one: a file here and a line below.

import type { SideVariant } from '../kit';
import list from './List';

export const SIDES: Record<number, SideVariant> = {
  1: list,
};
