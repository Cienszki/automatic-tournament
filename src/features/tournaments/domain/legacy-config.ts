// The one adapter from the new rows to the tournament object the old pages read through
// `useTournament()` (`TournamentConfig`, src/types/tournament.ts). It is the inverse of the import's
// mapping (scripts/import/mappers/tournament-json.ts): the flat theme, the top-level links and
// settings, the Swiss and playoff settings from the stages, the groups as `divisions`. View
// components move to the new platform one at a time and stop reading this object as they do
// (WP-09, WP-10); until then this keeps them working unchanged. Pure: no React, no database.
//
// Left out on purpose: `previewToken` (the page is public HTML), `twitchChannel` (deprecated), and
// the Swiss rounds (pages that need them read the stage).

import type {
  MatchFormat, PlayoffConfig, SchedulingMethod, SwissConfig, TournamentConfig, TournamentTheme,
} from '@/types/tournament';
import type { Presentation, Theme, TournamentFeatures, TournamentSettings } from '@/platform/db/schema/json';

/** A stage as the shell reads it: its settings and the small part of its state the old pages use. */
export interface ShellStage {
  id: string;
  kind: 'round_robin' | 'swiss' | 'bracket';
  defaultBestOf: number;
  settings: Record<string, unknown>;
  state: { currentRound?: number; byeTeamId?: string | null; lanQualifier?: SwissConfig['lanQualifier'] };
  groups: { id: string; name: string; tier: number | null; color: string | null }[];
}

/** Everything the page frame and the old tournament object are built from: one row, plain JSON. */
export interface TournamentShellRow {
  id: string;
  organizationId: string;
  slug: string;
  name: string;
  shortName: string | null;
  description: string | null;
  formatPreset: 'league' | 'mmr-limited' | 'swiss';
  status: 'draft' | 'registration' | 'active' | 'completed' | 'archived';
  visibility: 'active' | 'inactive' | 'archived';
  locale: string;
  timeZone: string;
  leagueId: number | null;
  startsAt: string | null;
  endsAt: string | null;
  /** The slug of the tournament this one sends its visitors to. */
  redirectToSlug: string | null;
  theme: Theme;
  presentation: Presentation;
  settings: TournamentSettings;
  features: TournamentFeatures;
  createdAt: string;
  updatedAt: string;
  /** In stage order. */
  stages: ShellStage[];
}

const bo = (n: number | undefined, fallback: MatchFormat = 'bo3'): MatchFormat =>
  (n && [1, 2, 3, 5, 7].includes(n) ? (`bo${n}` as MatchFormat) : fallback);

const SCHEDULING: Record<TournamentSettings['scheduling']['method'], SchedulingMethod> = {
  captain: 'captain-scheduled', admin: 'admin-scheduled', fixed: 'fixed-schedule',
};

const withoutUndefined = <T extends object>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

export function legacyTheme(theme: Theme): TournamentTheme {
  const { colors: c, fonts: f, background: b, navbar: n, card, logos } = theme;
  const trim = (v: string | undefined) => v?.trim() || undefined;
  return withoutUndefined({
    primaryColor: c.primary.trim(), secondaryColor: c.secondary.trim(), accentColor: c.accent.trim(),
    backgroundColor: c.background.trim(), backgroundGradient: trim(c.backgroundGradient), cardColor: c.card.trim(),
    textColor: c.text.trim(), mutedTextColor: c.mutedText.trim(), borderColor: c.border.trim(),
    glowColor: trim(c.glow), headingColor: trim(c.heading), linkColor: trim(c.link), titleColor: trim(c.title),
    sectionHeaderColor: trim(c.sectionHeader), primaryTextColor: trim(c.primaryText), secondaryTextColor: trim(c.secondaryText),
    navbarColor: trim(c.navbar), navbarTextColor: trim(c.navbarText),
    headerFont: f.header, bodyFont: f.body, textFont: f.text, readableFont: f.readable, rulesContentFont: f.rulesContent, navbarFont: f.navbar,
    logoUrl: logos.main ?? '', inlineLogoUrl: logos.inline ?? null, organizerLogoUrl: logos.organizer ?? null, faviconUrl: logos.favicon,
    backgroundImageUrl: b.imageUrl, backgroundOverlayColor: b.overlayColor, backgroundOverlayOpacity: b.overlayOpacity,
    backgroundBlur: b.blur, backgroundPosition: b.position, backgroundSize: b.size,
    navbarStyle: n.style, navbarOpacity: n.opacity, navbarBlur: n.blur,
    cardOpacity: card.opacity, cardBlur: card.blur, cardBorderRadius: card.radius,
    themeStyle: theme.mode,
  });
}

function swissConfig(stage: ShellStage): SwissConfig {
  const s = stage.settings as Partial<{ format: SwissConfig['format']; useMmrSeeding: boolean; pairingBand: number | null; plannedRounds: number | null; allowConsecutiveRematch: boolean }>;
  return {
    useMmrSeeding: s.useMmrSeeding ?? false,
    pairingBand: s.pairingBand ?? null,
    plannedRounds: s.plannedRounds ?? null,
    currentRound: stage.state.currentRound ?? 0,
    defaultMatchFormat: bo(stage.defaultBestOf),
    allowConsecutiveRematch: s.allowConsecutiveRematch ?? false,
    byeTeamId: stage.state.byeTeamId ?? null,
    divisionId: stage.groups[0]?.id ?? null,
    format: s.format,
    ...(stage.state.lanQualifier ? { lanQualifier: stage.state.lanQualifier } : {}),
  };
}

function playoffConfig(stage: ShellStage | undefined): PlayoffConfig {
  if (!stage) {
    return {
      enabled: false, playoffsVisible: false, format: 'single-elimination', teamsCount: 0, wildcardSpots: 0, thirdPlaceMatch: false,
      thirdPlaceFormat: 'bo3', semifinalFormat: 'bo3', finalFormat: 'bo3', grandFinalFormat: 'bo3',
    };
  }
  const s = stage.settings as Partial<{
    type: 'single' | 'double'; teams: number; upperTeams: number; lowerTeams: number; wildcardSpots: number; thirdPlaceMatch: boolean; visible: boolean;
    bestOf: { default: number; semifinal?: number; final?: number; grandFinal?: number; thirdPlace?: number };
  }>;
  const base = bo(s.bestOf?.default ?? stage.defaultBestOf);
  return {
    enabled: true,
    playoffsVisible: s.visible ?? false,
    format: s.type === 'double' ? 'double-elimination' : 'single-elimination',
    teamsCount: s.teams ?? 0,
    upperBracketTeams: s.upperTeams,
    lowerBracketTeams: s.lowerTeams,
    wildcardSpots: s.wildcardSpots ?? 0,
    thirdPlaceMatch: s.thirdPlaceMatch ?? false,
    thirdPlaceFormat: bo(s.bestOf?.thirdPlace, base),
    semifinalFormat: bo(s.bestOf?.semifinal, base),
    finalFormat: bo(s.bestOf?.final, base),
    grandFinalFormat: bo(s.bestOf?.grandFinal, base),
  };
}

/** The settings, links and presentation the old object kept at its top level. */
function topLevel(row: TournamentShellRow) {
  const { settings: s, presentation: p } = row;
  const hero = p.hero;
  return {
    heroTitle: hero.title, promotionalImageUrl: hero.promoImageUrl, heroLayout: hero.layout,
    heroLeftImageUrl: hero.leftImageUrl, heroRightImageUrl: hero.rightImageUrl, heroMedia: hero.media,
    heroVideoCrt: hero.videoCrt, trailerUrl: hero.trailerUrl,
    twitchUrl: p.links.twitch, discordUrl: p.links.discord, youtubeUrl: p.links.youtube,
    instagramUrl: p.links.instagram, tiktokUrl: p.links.tiktok,
    navbarSponsor: { enabled: p.sponsor.enabled, slides: p.sponsor.slides, url: p.sponsor.url, intervalMs: p.sponsor.intervalMs, widthPx: p.sponsor.widthPx },
    registrationStartDate: s.registration.opensAt, registrationEndDate: s.registration.closesAt, maxTeams: s.registration.maxTeams ?? null,
    lobbySettings: s.lobby,
    discordServer: s.discord.guildId ? { guildId: s.discord.guildId, requireMember: s.discord.requireMember } : undefined,
    teamSize: s.teams.size, mmrCap: s.teams.mmrCap, mmrVerificationRequired: s.teams.mmrVerification, coachMode: s.teams.coachMode,
    schedulingMethod: SCHEDULING[s.scheduling.method],
    rescheduleRangeDays: s.scheduling.rescheduleRangeDays, rescheduleFinalDate: s.scheduling.rescheduleFinalAt,
    rescheduleEarlierOnly: s.scheduling.rescheduleEarlierOnly,
    transferWindowOpen: s.transfers.windowOpen, maxTransfersPerWindow: s.transfers.maxPerWindow, maxTransfersPerSeason: s.transfers.maxPerSeason,
  };
}

export function toTournamentConfig(row: TournamentShellRow): TournamentConfig {
  const groupStage = row.stages.find((s) => s.kind === 'round_robin');
  const swiss = row.stages.find((s) => s.kind === 'swiss');
  const bracket = row.stages.find((s) => s.kind === 'bracket');
  const divisions = row.stages.filter((s) => s.kind !== 'bracket').flatMap((s) => s.groups)
    .map((g) => withoutUndefined({ id: g.id, name: g.name, tier: g.tier ?? 999, color: g.color ?? undefined }))
    .sort((a, b) => a.tier - b.tier);
  const { fantasy, pickem } = row.features;
  const { legacyScoring, ...fantasyRest } = fantasy;
  return withoutUndefined({
    ...topLevel(row),
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortName: row.shortName ?? undefined,
    description: row.description ?? undefined,
    organizerId: row.organizationId,
    type: row.formatPreset,
    status: row.status,
    visibility: row.visibility,
    redirectToSlug: row.redirectToSlug,
    startDate: row.startsAt ?? '',
    endDate: row.endsAt ?? undefined,
    leagueId: row.leagueId ?? undefined,
    defaultMatchFormat: bo(row.stages[0]?.defaultBestOf, 'bo2'),
    divisions,
    roundsPerSeason: (groupStage?.settings.legs as number | undefined) ?? undefined,
    promotionRelegationEnabled: (groupStage?.settings.promotionRelegation as boolean | undefined) ?? undefined,
    groupsCount: row.formatPreset === 'mmr-limited' ? groupStage?.groups.length : undefined,
    groupMatchFormat: groupStage ? bo(groupStage.defaultBestOf) : undefined,
    swiss: swiss ? swissConfig(swiss) : undefined,
    fantasy: { ...fantasyRest, scoring: (legacyScoring ?? {}) as unknown as TournamentConfig['fantasy']['scoring'] },
    pickem,
    standins: row.settings.standins,
    playoffs: playoffConfig(bracket),
    customFonts: row.theme.fonts.custom,
    theme: legacyTheme(row.theme),
    prizesEnabled: row.features.prizes.enabled,
    prizesDisplayMode: row.presentation.prizesPage.displayMode === 'image' ? 'image' : row.presentation.prizesPage.displayMode ? 'list' : undefined,
    prizesImageUrl: row.presentation.prizesPage.imageUrl,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
