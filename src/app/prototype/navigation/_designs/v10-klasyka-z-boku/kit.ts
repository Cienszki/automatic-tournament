// What a side navigation variant is made of. A variant is one file in sides/ that default-exports
// `defineSide({ name, width, folded, Component })`; its Component gets the navigation model of v9
// (../v9-klasyka/navigation.tsx: places, current place, nested items, live, account, search, keys,
// fold) and draws it. Everything it may need is here, so a variant imports from this file only.

export type { NavEntry, NavItem, NavigationModel, SideVariant } from '../v9-klasyka';
export { Account, Dot, HomeLogo, LiveElement, livePlace } from '../v9-klasyka/Header';
export { useSeason } from '../../_shared/context';
export { PlaceLink } from '../../_shared/nav';
export { TeamCrest, LiveDot } from '../../_shared/pieces/basics';
export { cn } from '@/lib/utils';

import type { SideVariant } from '../v9-klasyka';

export const defineSide = (variant: SideVariant): SideVariant => variant;
