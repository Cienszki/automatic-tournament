'use client';

// One component for every place: what most designs put in their panes. A design that frames a screen
// itself imports that screen instead.

import type { Place } from '../places';
import { exists } from '../season/resolve';
import { useSeason } from '../context';
import { AccountScreen, NotificationsScreen, SignInScreen } from './AccountScreens';
import { BracketScreen, LanScreen } from './BracketScreens';
import { CardGameScreen, CardsScreen } from './CardScreens';
import { FantasyScreen, PickemScreen } from './GameScreens';
import { MatchScreen } from './MatchScreen';
import { NotFoundScreen } from './NotFoundScreen';
import { AdminScreen, CasterScreen, EditionsScreen } from './OtherScreens';
import { PrepScreen } from './PrepScreen';
import { ScheduleScreen } from './ScheduleScreen';
import type { ScreenProps } from './Screen';
import { StartScreen } from './StartScreen';
import { StatsAdvancedScreen, StatsPageScreen, StatsScreen } from './StatsScreens';
import { GroupScreen, SwissScreen, TablesScreen } from './TablesScreens';
import { PlayerScreen, TeamScreen, TeamsScreen } from './TeamScreens';
import { PrivacyScreen, PrizesScreen, RulesScreen } from './TextScreens';

export function PlaceScreen({ place, ...props }: ScreenProps & { place: Place }) {
  const season = useSeason();
  // The prizes answer for themselves: a tournament without them can still show a demo (`&prizes=demo`).
  if (place.kind !== 'prizes' && !exists(season, place)) return <NotFoundScreen {...props} />;
  switch (place.kind) {
    case 'start': return <StartScreen {...props} />;
    case 'tables': return <TablesScreen {...props} />;
    case 'group': return <GroupScreen id={place.id} {...props} />;
    case 'bracket': return <BracketScreen {...props} />;
    case 'swiss': return <SwissScreen {...props} />;
    case 'lan': return <LanScreen {...props} />;
    case 'schedule': return <ScheduleScreen unit={place.unit} {...props} />;
    case 'match': return <MatchScreen key={place.id} id={place.id} {...props} />;
    case 'teams': return <TeamsScreen {...props} />;
    case 'team': return <TeamScreen key={place.id} id={place.id} {...props} />;
    case 'player': return <PlayerScreen team={place.team} id={place.id} {...props} />;
    case 'stats': return <StatsScreen {...props} />;
    case 'stats-advanced': return <StatsAdvancedScreen {...props} />;
    case 'stats-page': return <StatsPageScreen key={place.id} id={place.id} {...props} />;
    case 'prep': return <PrepScreen pair={place.pair} {...props} />;
    case 'cards': return <CardsScreen {...props} />;
    case 'card-game': return <CardGameScreen />;
    case 'pickem': return <PickemScreen {...props} />;
    case 'fantasy': return <FantasyScreen {...props} />;
    case 'rules': return <RulesScreen section={place.section} {...props} />;
    case 'prizes': return <PrizesScreen {...props} />;
    case 'privacy': return <PrivacyScreen {...props} />;
    case 'account': return <AccountScreen tab={place.tab} {...props} />;
    case 'signin': return <SignInScreen {...props} />;
    case 'notifications': return <NotificationsScreen {...props} />;
    case 'caster': return <CasterScreen {...props} />;
    case 'admin': return <AdminScreen {...props} />;
    case 'editions': return <EditionsScreen {...props} />;
    case 'unknown': return <NotFoundScreen {...props} />;
  }
}
