import { describe, expect, it } from 'vitest';
import { toTournamentConfig, type ShellStage, type TournamentShellRow } from './legacy-config';

const swissStage: ShellStage = {
  id: 'qualifier', kind: 'swiss', defaultBestOf: 2,
  settings: { format: 'standard', useMmrSeeding: true, pairingBand: 1500, plannedRounds: 5, allowConsecutiveRematch: false },
  state: { currentRound: 3, byeTeamId: null },
  groups: [{ id: 'swiss', name: 'Swiss', tier: 1, color: '#8B1538' }],
};
const bracketStage: ShellStage = {
  id: 'playoffs', kind: 'bracket', defaultBestOf: 3,
  settings: { type: 'double', teams: 8, upperTeams: 4, lowerTeams: 4, thirdPlaceMatch: false, bestOf: { default: 3, grandFinal: 5 }, visible: true },
  state: {}, groups: [],
};

const row = (over: Partial<TournamentShellRow> = {}): TournamentShellRow => ({
  id: 'iqsu1EY1Bj7zAeRYjTkj', organizationId: 'pd2ih', slug: 'pdl-s2', name: 'Polish Dota League Sezon 2', shortName: 'PDL S2',
  description: null, formatPreset: 'swiss', status: 'active', visibility: 'active', locale: 'pl', timeZone: 'Europe/Warsaw',
  leagueId: 19206, startsAt: '2026-10-01T18:00:00.000Z', endsAt: null, redirectToSlug: null,
  theme: {
    version: 1,
    colors: {
      primary: '#8B1538', secondary: '#D4AF37', accent: '#8B1538', background: '\thsl(240 17% 6%)', card: 'hsl(240 15% 10%)',
      text: 'hsl(0 0% 100%)', mutedText: 'hsl(240 8% 66%)', border: 'hsl(240 16% 20%)', navbarText: '#1A1A1A',
    },
    fonts: {
      header: 'local-oxanium-extrabold', body: 'var(--font-geist-sans)', navbar: 'logik',
      custom: [{ id: 'local-oxanium', family: 'Oxanium', type: 'local', variants: ['400'], category: 'display', path: '/fonts/oxanium' }],
    },
    background: { imageUrl: 'https://example.com/bg.png', overlayOpacity: 90 },
    navbar: { style: 'blur', opacity: 100, blur: 12 },
    card: { radius: '0.75rem' },
    mode: 'dark',
    logos: { main: 'https://example.com/logo.png', inline: 'https://example.com/inline.png', favicon: 'https://example.com/f.png' },
  },
  presentation: {
    hero: { title: 'PDL', layout: 'video' }, sponsor: { enabled: true, slides: [{ id: 's1', type: 'text', content: 'Sponsor' }], widthPx: 170 },
    links: { discord: 'https://discord.gg/x' }, prizesPage: {},
  },
  settings: {
    registration: { enabled: false, requireApproval: false, maxTeams: 16 },
    teams: { size: 5, mmrVerification: false, coachMode: 'per-game' },
    scheduling: { method: 'admin', rescheduleRangeDays: 3 },
    standins: { enabled: true, requireRegistration: false, requireOpponentApproval: true, adminCanOverride: true, maxPerMatch: 1, mmrRestrictions: false },
    transfers: { windowOpen: false },
    discord: {},
    lobby: { leagueName: 'PDL S2' },
  },
  features: {
    fantasy: { enabled: true, type: 'season-long', rosterSize: 5, budget: 100, lockBeforeMatchday: true, legacyScoring: { killPoints: 0.3 } },
    pickem: { enabled: false, matchPredictions: false, standingsPredictions: true, playoffBracket: true, mvpPredictions: false, lockTime: 'before-season' },
    cards: { enabled: true, roundPacks: 1, twitchChannels: [] },
    prizes: { enabled: true },
  },
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-11-01T00:00:00.000Z',
  stages: [swissStage, bracketStage],
  ...over,
});

describe('toTournamentConfig', () => {
  it('keeps the id, which for an imported tournament is its Firestore id, so the old pages read the right data', () => {
    const config = toTournamentConfig(row());
    expect(config).toMatchObject({ id: 'iqsu1EY1Bj7zAeRYjTkj', slug: 'pdl-s2', name: 'Polish Dota League Sezon 2', type: 'swiss', status: 'active' });
  });

  it('flattens the theme into the old field names, trimming stray whitespace', () => {
    const { theme } = toTournamentConfig(row());
    expect(theme).toMatchObject({
      primaryColor: '#8B1538', backgroundColor: 'hsl(240 17% 6%)', navbarTextColor: '#1A1A1A',
      headerFont: 'local-oxanium-extrabold', navbarFont: 'logik', logoUrl: 'https://example.com/logo.png',
      inlineLogoUrl: 'https://example.com/inline.png', faviconUrl: 'https://example.com/f.png', organizerLogoUrl: null,
      backgroundImageUrl: 'https://example.com/bg.png', backgroundOverlayOpacity: 90,
      navbarStyle: 'blur', navbarOpacity: 100, navbarBlur: 12, cardBorderRadius: '0.75rem', themeStyle: 'dark',
    });
    expect(theme).not.toHaveProperty('linkColor');
  });

  it('gives the navbar what it reads: features, sponsor, playoffs, and the groups as divisions', () => {
    const config = toTournamentConfig(row());
    expect(config.fantasy.enabled).toBe(true);
    expect(config.pickem.enabled).toBe(false);
    expect(config.prizesEnabled).toBe(true);
    expect(config.navbarSponsor).toMatchObject({ enabled: true, widthPx: 170 });
    expect(config.playoffs).toMatchObject({ enabled: true, playoffsVisible: true, format: 'double-elimination', teamsCount: 8, grandFinalFormat: 'bo5', finalFormat: 'bo3' });
    expect(config.divisions).toEqual([{ id: 'swiss', name: 'Swiss', tier: 1, color: '#8B1538' }]);
  });

  it('builds the Swiss settings from the Swiss stage, with its group as the division', () => {
    expect(toTournamentConfig(row()).swiss).toEqual({
      useMmrSeeding: true, pairingBand: 1500, plannedRounds: 5, currentRound: 3, defaultMatchFormat: 'bo2',
      allowConsecutiveRematch: false, byeTeamId: null, divisionId: 'swiss', format: 'standard',
    });
  });

  it('maps the settings back to the old top-level fields', () => {
    const config = toTournamentConfig(row());
    expect(config).toMatchObject({
      teamSize: 5, coachMode: 'per-game', schedulingMethod: 'admin-scheduled', rescheduleRangeDays: 3, maxTeams: 16,
      discordUrl: 'https://discord.gg/x', heroTitle: 'PDL', heroLayout: 'video', defaultMatchFormat: 'bo2',
      startDate: '2026-10-01T18:00:00.000Z', leagueId: 19206, organizerId: 'pd2ih',
    });
    expect(config.fantasy.scoring).toEqual({ killPoints: 0.3 });
  });

  it('orders the groups of a group stage by tier and has no playoffs without a bracket stage', () => {
    const groups: ShellStage = {
      id: 'groups', kind: 'round_robin', defaultBestOf: 2, settings: { legs: 1 }, state: {},
      groups: [{ id: 'b', name: 'Grupa B', tier: 2, color: null }, { id: 'a', name: 'Grupa A', tier: 1, color: null }],
    };
    const config = toTournamentConfig(row({ formatPreset: 'mmr-limited', stages: [groups] }));
    expect(config.divisions?.map((d) => d.id)).toEqual(['a', 'b']);
    expect(config.groupsCount).toBe(2);
    expect(config.roundsPerSeason).toBe(1);
    expect(config.playoffs.enabled).toBe(false);
    expect(config.swiss).toBeUndefined();
  });

  it('gives the prizes page its display mode and image', () => {
    const imaged = row({ presentation: { ...row().presentation, prizesPage: { displayMode: 'image', imageUrl: 'https://example.com/prizes.png' } } });
    expect(toTournamentConfig(imaged)).toMatchObject({ prizesDisplayMode: 'image', prizesImageUrl: 'https://example.com/prizes.png' });
    const plain = toTournamentConfig(row());
    expect(plain).not.toHaveProperty('prizesDisplayMode');
    expect(plain).not.toHaveProperty('prizesImageUrl');
  });

  it('never puts the preview token into the public page, and is plain JSON', () => {
    const config = toTournamentConfig(row());
    expect(config).not.toHaveProperty('previewToken');
    expect(JSON.parse(JSON.stringify(config))).toEqual(config);
  });
});
