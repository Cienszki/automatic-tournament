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
// Added for side navigations 3 to 12 (WP-73).
export { LiveContent, LiveList } from '../v9-klasyka/Header';
export { useMyTeam } from '../../_shared/context';
export { useNav } from '../../_shared/nav';
export { TournamentLogo } from '../../_shared/pieces/links';
export { words } from '../../_shared/season/time';
export type { Place } from '../../_shared/places';
export type { SeasonMatch } from '../../_shared/season/season';
export type { Team } from '../../_shared/season/world';
export type { Word } from '../v9-klasyka/model';
export { AccountMini, groupsOf, ItemRows, Items, MatchCard, PlaceIcon, RoundChips, StepMark, stepDates, stepPlace, stepsOf, stepUnits, useStepName, type Step } from './parts';

import type { SideVariant } from '../v9-klasyka';

export const defineSide = (variant: SideVariant): SideVariant => variant;
// Added for side navigations 13 to 22 (WP-74): the shared rail.
export { initialsOf, Rail, RailAccount, RailLive, RailMark, railPlaces, RailSearch, useRailOpen, useWide } from './rail';
// Added for side navigations 23 to 33 (WP-75): the rail of round 5.
export { lettersOf, Rail5, Rail5Start, Scramble } from './rail';
