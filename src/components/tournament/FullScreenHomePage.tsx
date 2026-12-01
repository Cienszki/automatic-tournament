'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useTournament, useTournamentType } from '@/context/TournamentContext';
import { useAuth } from '@/context/AuthContext';
import { usePDLData } from '@/hooks/usePDLData';
import { useSnapScroll } from '@/hooks/useSnapScroll';
import { useIsMobile } from '@/hooks/use-mobile';
import { useHomeNavigation, getHomeSections, getHomeSectionIndex, STATS_VIEW_KEYS, type HomeSectionKey } from '@/context/HomeNavigationContext';
import type { Match, Team, Player, PlayoffMatch } from '@/lib/definitions';
import { organizationConfig } from '@/config/organization';

// Components
import { DivisionTable } from '@/components/pdl/DivisionTable';
import { InlineDivisionView } from '@/components/divisions/InlineDivisionView';
import { MatchdayCarousel } from '@/components/schedule/MatchdayCarousel';
import { ChronologicalCarousel } from '@/components/schedule/ChronologicalCarousel';
import { SwissRoundCarousel } from '@/components/schedule/SwissRoundCarousel';
import { MirroredPlayoffBracket } from '@/components/playoffs/MirroredPlayoffBracket';
import { SeasonPointsTable } from '@/components/playoffs/SeasonPointsTable';
import { HeroVideo, type HeroVideoEdge } from '@/components/tournament/HeroVideo';
import { resolveHeroLayout, slotVideo } from '@/lib/hero-video';
import type { HeroSlotVideo } from '@/types/tournament';

// Icons
import {
  ChevronDown,
  ChevronUp,
  Users,
  Trophy,
  Youtube,
} from 'lucide-react';

import { cn } from '@/lib/utils';
// LAN-qualifier Swiss: its Tabela section is the Swiss / Tabela / LAN views (loaded on demand)
const LanQualifierSection = dynamic(() => import('@/components/format-preview/LanQualifierSection').then(m => m.LanQualifierSection), { ssr: false });
import { PageAtmosphere } from '@/components/ui/PageAtmosphere';
import { ScaledStage } from '@/components/ui/ScaledStage';
import { CHAMFER_CLIP } from '@/components/ui/chamfer';

// Teams ("Herby": crest wall + team banner) and schedule sections, loaded on demand
const TeamsSection = dynamic(() => import('@/components/teams-section/TeamsSection'), { ssr: false });
const ScheduleSection = dynamic(() => import('@/components/schedule/ScheduleSection'), { ssr: false });

// Stats hub: every stats view (rankings, records, games, match prep…) inside one section
const StatsHub = dynamic(() => import('@/components/stats-hub/StatsHub'), { ssr: false });
const CardsSection = dynamic(() => import('@/components/card-lab/CardLab').then(m => m.CardsSection), { ssr: false });

// Captains' section: the account page (banner + team views), one screen like the other sections.
// Not the /my-team page: that one redirects to /account, which must never happen from the home page.
const AccountPage = dynamic(() => import('@/components/account/AccountPage'), { ssr: false });
// Letnia Batalia keeps its old team page
const MyTeamView = dynamic(
  () => import('@/components/team/MyTeamView'),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2" style={{ borderColor: 'var(--tournament-heading)' }} />
      </div>
    ),
  },
);

const PickemPage = dynamic(
  () => import('@/app/[tournamentSlug]/(legacy)/pickem/page'),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2" style={{ borderColor: 'var(--tournament-heading)' }} />
      </div>
    ),
  },
);

// ─── Social media icon SVGs for hero section ────────────────────────

const HeroDiscordIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M20.317 4.492c-1.53-.69-3.17-1.2-4.885-1.49a.075.075 0 0 0-.079.036c-.21.369-.444.85-.608 1.23a18.566 18.566 0 0 0-5.487 0 12.36 12.36 0 0 0-.617-1.23A.077.077 0 0 0 8.562 3c-1.714.29-3.354.8-4.885 1.491a.07.07 0 0 0-.032.027C.533 9.093-.32 13.555.099 17.961a.08.08 0 0 0 .031.055 20.03 20.03 0 0 0 5.993 2.98.078.078 0 0 0 .084-.026c.462-.62.874-1.275 1.226-1.963.021-.04.001-.088-.041-.104a13.2 13.2 0 0 1-1.872-.878.075.075 0 0 1-.008-.125c.126-.093.252-.19.372-.287a.075.075 0 0 1 .078-.01c3.927 1.764 8.18 1.764 12.061 0a.075.075 0 0 1 .079.009c.12.098.245.195.372.288a.075.075 0 0 1-.006.125c-.598.344-1.22.635-1.873.877a.075.075 0 0 0-.041.105c.36.687.772 1.341 1.225 1.962a.077.077 0 0 0 .084.028 19.963 19.963 0 0 0 6.002-2.981.076.076 0 0 0 .032-.054c.5-5.094-.838-9.52-3.549-13.442a.06.06 0 0 0-.031-.028zM8.02 15.278c-1.182 0-2.157-1.069-2.157-2.38 0-1.312.956-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.956 2.38-2.157 2.38zm7.975 0c-1.183 0-2.157-1.069-2.157-2.38 0-1.312.955-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.946 2.38-2.157 2.38z" />
  </svg>
);

const HeroTwitchIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z" />
  </svg>
);

const HeroInstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const HeroTikTokIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.17 8.17 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
  </svg>
);

// ─── Section labels for dot navigation ───────────────────────────────

// Panel sizes in the logo-promo hero. `cqh` is the media row's height (it is a
// size container from sm up), so a panel never outgrows the row on short
// screens; 56 stage-vh keeps it from getting huge on tall ones. Big screens are
// handled by the hero's ScaledStage (the FHD composition scaled up), so these use
// the stage's viewport units, not vh. Videos get an explicit width (16:9 from that
// height) on their wrapper so the box exists before the file loads; images size naturally.
const HERO_PANEL_IMAGE_HEIGHT = 'sm:max-h-[min(calc(var(--svh,1vh)*56),100cqh)]';
const HERO_PANEL_VIDEO_WIDTH = 'w-full sm:w-[calc(min(calc(var(--svh,1vh)*56),100cqh)*16/9)]';

/** ScaledStage on desktop; plain flow on mobile, where the section scrolls naturally */
function MaybeStage({ on, children }: { on: boolean; children: React.ReactNode }) {
  return on ? <ScaledStage>{children}</ScaledStage> : <>{children}</>;
}

const SECTION_LABELS: Record<HomeSectionKey, string> = {
  start: 'Start',
  groups: 'Tabele',
  schedule: 'Terminarz',
  teams: 'Drużyny',
  stats: 'Statystyki',
  cards: 'Gra karciana',
  pickem: 'Pick\'em',
  'my-team': 'Moja drużyna',
};

// ─── Dot Navigation with arrow controls ─────────────────────────────

function DotNavigation({
  totalSections,
  currentSection,
  goToSection,
  canGoPrev,
  canGoNext,
  onPrev,
  onNext,
  sectionLabels,
}: {
  totalSections: number;
  currentSection: number;
  goToSection: (i: number) => void;
  canGoPrev: boolean;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  sectionLabels: string[];
}) {
  return (
    <div className="fixed right-6 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-3 items-center">
      {/* Up arrow */}
      <button
        onClick={onPrev}
        aria-label="Przewiń w górę"
        className={cn(
          'flex items-center justify-center transition-opacity duration-200',
          canGoPrev ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        )}
      >
        <ChevronUp className="h-5 w-5" style={{ color: 'var(--tournament-heading)' }} />
      </button>

      {/* Dots */}
      {Array.from({ length: totalSections }).map((_, i) => (
        <button
          key={i}
          onClick={() => goToSection(i)}
          className="group relative flex items-center"
          aria-label={`Przejdź do sekcji ${sectionLabels[i] || i + 1}`}
        >
          {/* Label tooltip */}
          <span className="absolute right-full mr-3 px-2 py-1 text-[10px] uppercase tracking-widest font-logik whitespace-nowrap bg-black/80 border border-white/10 rounded opacity-0 group-hover:opacity-100 transition-opacity text-white/70 pointer-events-none">
            {sectionLabels[i] || `Sekcja ${i + 1}`}
          </span>
          <div
            className={cn('w-2 h-2 rounded-full transition-all duration-300', currentSection === i ? 'scale-150' : 'hover:opacity-70')}
            style={
              currentSection === i
                ? { backgroundColor: 'var(--tournament-heading)', boxShadow: '0 0 8px var(--tournament-heading)' }
                : { backgroundColor: 'var(--tournament-secondary-text)' }
            }
          />
        </button>
      ))}

      {/* Down arrow */}
      <button
        onClick={onNext}
        aria-label="Przewiń w dół"
        className={cn(
          'flex items-center justify-center transition-opacity duration-200',
          canGoNext ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        )}
      >
        <ChevronDown className="h-5 w-5" style={{ color: 'var(--tournament-heading)' }} />
      </button>
    </div>
  );
}

// ─── Section Wrapper ─────────────────────────────────────────────────

function FullScreenSection({
  children,
  isActive,
  className,
  id,
  isMobile,
  allowOverflow,
}: {
  children: React.ReactNode;
  isActive: boolean;
  className?: string;
  id?: string;
  isMobile?: boolean;
  allowOverflow?: boolean;
}) {
  if (isMobile) {
    return (
      <div
        id={id}
        className={cn('w-full flex-shrink-0 overflow-auto relative', className)}
        style={{ height: 'calc(100svh - 3.5rem)' }}
      >
        {children}
      </div>
    );
  }
  return (
    <div
      id={id}
      className={cn(
        'h-[calc(100vh-3.5rem)] w-full flex-shrink-0 relative',
        !allowOverflow && 'overflow-hidden',
        className,
      )}
    >
      <div className={cn(
        'h-full w-full transition-opacity duration-500',
        isActive ? 'opacity-100' : 'opacity-0',
      )}>
        {children}
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────

export { TournamentHomePage as MmrTournamentHomePage };

export function TournamentHomePage() {
  const { tournament, getTournamentPath, theme, isLegacyTournament } = useTournament();
  const { isLeague, isMmrLimited, isSwiss } = useTournamentType();
  const isLanQualifier = isSwiss && tournament?.swiss?.format === 'lan-qualifier';
  const isMobile = useIsMobile();
  const { user } = useAuth();
  const t = useTranslations('pdlHome');

  // ── Auth state ───
  /** The "Moja drużyna" section (and hero button) shows: a captain here, or one of its casters */
  const [hasTeam, setHasTeam] = useState(false);
  // The team the signed-in user captains here (the schedule shows its next match)
  const [myTeamId, setMyTeamId] = useState<string | null>(null);

  // ── Divisions data (both tournament types via usePDLData) ───
  const { divisions, loading: pdlLoading } = usePDLData();
  const scheduleGroups = useMemo(() => divisions.map(d => ({ id: d.id, name: d.name, color: d.color, tier: d.tier })), [divisions]);

  // ── Schedule data ───
  const [matches, setMatches] = useState<Match[]>([]);

  // ── Teams data ───
  const [teams, setTeams] = useState<Team[]>([]);

  // ── Playoffs data ───
  const [playoffMatches, setPlayoffMatches] = useState<PlayoffMatch[]>([]);
  const [playoffTeams, setPlayoffTeams] = useState<Team[]>([]);
  // Visibility driven by admin toggle on tournament config
  const playoffsActive = !!(tournament?.playoffs?.enabled && tournament?.playoffs?.playoffsVisible);

  const primaryColor = theme?.primaryColor || '#8B1538';
  // Sections shown for this tournament/user: a disabled Pick'em has no section, the account
  // section ("my-team") for everyone signed in. Position = index in this list.
  const pickemEnabled = !!tournament?.pickem?.enabled;
  const signedIn = !!user;
  const sections = useMemo(() => getHomeSections({ pickemEnabled, signedIn }), [pickemEnabled, signedIn]);
  const sectionIndex = (key: HomeSectionKey) => sections.indexOf(key);
  const TOTAL_SECTIONS = sections.length;
  const sectionLabels = useMemo(
    // Swiss has one standings table — no groups or divisions
    // Captains and casters manage their team there; everyone else has their account
    () => sections.map(key => (key === 'groups' && isSwiss ? 'Tabela' : key === 'my-team' && !hasTeam ? 'Konto' : SECTION_LABELS[key])),
    [sections, isSwiss, hasTeam],
  );

  const {
    currentSection,
    goToSection,
    goNext,
    goPrev,
    containerRef,
    isTransitioning,
  } = useSnapScroll({ totalSections: TOTAL_SECTIONS, cooldown: 150, transitionDuration: 300 });

  // ── Register with HomeNavigationContext so navbar can scroll here ───
  const { registerGoToSection, selectedGroupId, setSelectedGroupId, highlightedTeamId, setHighlightedTeamId, section1View, setSection1View, setStatsView } = useHomeNavigation();
  const consumeTeamHighlight = useCallback(() => setHighlightedTeamId(null), [setHighlightedTeamId]);
  // A team asked for from elsewhere (standings → ?view=teams&team=…) opens selected in the teams section
  const [teamFocus, setTeamFocus] = useState<string | null>(null);
  useEffect(() => {
    if (!highlightedTeamId) return;
    setTeamFocus(highlightedTeamId);
    consumeTeamHighlight();
  }, [highlightedTeamId, consumeTeamHighlight]);
  const searchParams = useSearchParams();

  // Use a ref so the stable wrapper always calls the latest goToSection
  const goToSectionRef = useRef(goToSection);
  useEffect(() => { goToSectionRef.current = goToSection; }, [goToSection]);

  // Use a ref for isMobile so the stable wrapper always has the latest value
  const isMobileRef = useRef(isMobile);
  useEffect(() => { isMobileRef.current = isMobile; }, [isMobile]);

  const stableGoToSection = useCallback((idx: number) => {
    if (isMobileRef.current) {
      const el = document.getElementById(`home-section-${idx}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      goToSectionRef.current(idx);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    registerGoToSection(stableGoToSection);
    return () => { registerGoToSection(null); };
  }, [stableGoToSection, registerGoToSection]);

  // Handle ?view=<key>, optional ?group=<id>, and optional ?team=<id> search params
  useEffect(() => {
    const view = searchParams.get('view');
    const group = searchParams.get('group');
    const team = searchParams.get('team');
    // The user may still be loading here — "my-team" is always last, so its index is known anyway
    const viewIndex = view ? getHomeSectionIndex(view, { pickemEnabled }) : undefined;
    if (view && viewIndex !== undefined) {
      if (view === 'groups' || view === 'playoffs') setSection1View(view);
      // ?view=rankings (old links) and ?view=stats&sv=<id> open a view inside the stats hub
      const statsView = STATS_VIEW_KEYS[view] ?? (view === 'stats' ? searchParams.get('sv') : null);
      if (statsView) setStatsView(statsView);
      const timer = setTimeout(() => {
        stableGoToSection(viewIndex);
        if (group) setSelectedGroupId(group);
        if (view === 'teams' && team) setHighlightedTeamId(team);
      }, 120);
      return () => clearTimeout(timer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // ── Data fetching - all at once on mount ───

  // Check captain status
  useEffect(() => {
    const checkCaptain = async () => {
      if (!user || !tournament?.id) { setHasTeam(false); setMyTeamId(null); return; }
      try {
        const teamsRef = isLegacyTournament
          ? collection(db, 'teams')
          : collection(db, 'tournaments', tournament.id, 'teams');
        const q = query(teamsRef, where('captainId', '==', user.uid));
        const snap = await getDocs(q);
        setHasTeam(!snap.empty);
        setMyTeamId(snap.docs[0]?.id ?? null);
        // A caster without a team gets the same section: the account page shows their caster desk
        if (snap.empty && !isLegacyTournament) {
          const r = await fetch(`/api/casters?t=${encodeURIComponent(tournament.id)}&check=1`, { headers: { Authorization: `Bearer ${await user.getIdToken()}` } });
          if (r.ok && (await r.json()).caster) setHasTeam(true);
        }
      } catch {
        setHasTeam(false);
        setMyTeamId(null);
      }
    };
    checkCaptain();
  }, [user, tournament?.id, isLegacyTournament]);

  // Fetch schedule matches
  useEffect(() => {
    const load = async () => {
      if (!tournament?.id) return;
      try {
        const matchesRef = isLegacyTournament
          ? collection(db, 'matches')
          : collection(db, 'tournaments', tournament.id, 'matches');
        const snap = await getDocs(matchesRef);
        const fetched: Match[] = snap.docs.map(docSnap => {
          const data = docSnap.data();
          const mapTeam = (td: unknown) => {
            if (typeof td === 'object' && td !== null) return td;
            return { id: String(td), name: 'TBA', score: 0, logoUrl: '' };
          };
          const teamAObj = mapTeam(data.teamA);
          const teamBObj = mapTeam(data.teamB);
          return {
            id: docSnap.id,
            teamA: teamAObj,
            teamB: teamBObj,
            teams: [(teamAObj as { id: string }).id, (teamBObj as { id: string }).id],
            status: data.status || 'scheduled',
            scheduledFor: data.scheduledFor || data.scheduled_for || '',
            schedulingStatus: data.schedulingStatus || 'unscheduled',
            completed_at: data.completed_at,
            scoreA: data.scoreA,
            scoreB: data.scoreB,
            round: data.round,
            matchday: data.matchday,
            group_id: data.group_id,
            bestOf: data.bestOf || 2,
            series_format: data.series_format,
            approvedStandins: data.approvedStandins,
            deadline: data.deadline,
            isPlayoff: data.isPlayoff,
            playoffCode: data.playoffCode,
            playoff_round: data.playoff_round,
            isSwissByeMatch: data.isSwissByeMatch,
            isBanForfeit: data.isBanForfeit,
            divisionId: data.divisionId,
            winnerId: data.winnerId,
            stage: data.lanStage,
            slot: data.lanSlot,
            rescheduleRequest: data.rescheduleRequest,
            forfeit: data.forfeit,
            extra: data.extra,
            replacesMatchId: data.replacesMatchId,
            replacedByMatchId: data.replacedByMatchId,
            casters: data.casters,
          } as unknown as Match;
        });
        // A Swiss round shows every match, scheduled or not ("TBD"); other
        // formats list only matches that have a date.
        setMatches(tournament.type === 'swiss' ? fetched : fetched.filter(m => m.scheduledFor));
      } catch (err) {
        console.error('Failed to load schedule matches:', err);
      }
    };
    load();
  }, [tournament?.id, tournament?.type, isLegacyTournament]);

  // Fetch teams
  useEffect(() => {
    const load = async () => {
      if (!tournament?.id) return;
      try {
        const teamsRef = isLegacyTournament
          ? collection(db, 'teams')
          : collection(db, 'tournaments', tournament.id, 'teams');
        const snap = await getDocs(teamsRef);
        const teamsData: Team[] = await Promise.all(
          snap.docs.map(async (teamDoc) => {
            const teamData = teamDoc.data();
            const rosterMap = teamData.roster as Record<string, { nickname: string; role: string; steamId32: string; avatar?: string; avatarmedium?: string; avatarfull?: string; mmr?: number; mostPlayedHeroes?: Player['mostPlayedHeroes'] }> | undefined;
            let players: Player[];
            if (rosterMap && Object.keys(rosterMap).length > 0) {
              players = Object.entries(rosterMap).map(([steamId64, info]) => ({
                id: steamId64,
                steamId: steamId64,
                steamId32: info.steamId32,
                nickname: info.nickname,
                role: info.role,
                avatar: info.avatar || '',
                avatarmedium: info.avatarmedium || '',
                avatarfull: info.avatarfull || '',
                mmr: info.mmr ?? 0,
                mostPlayedHeroes: info.mostPlayedHeroes,
              } as unknown as Player));
            } else if (!isLegacyTournament && tournament?.id) {
              const playersRef = collection(db, 'tournaments', tournament.id, 'teams', teamDoc.id, 'players');
              const playersSnap = await getDocs(playersRef);
              players = playersSnap.docs.map(pd => ({ id: pd.id, ...pd.data() })) as unknown as Player[];
            } else {
              players = teamData.players || [];
            }
            return { id: teamDoc.id, ...teamData, players } as Team;
          }),
        );
        const divisionOrder: Record<string, number> = { elite: 1, challenger: 2, adept: 3 };
        teamsData.sort((a, b) => {
          const ao = divisionOrder[a.divisionId?.toLowerCase() || ''] || 999;
          const bo = divisionOrder[b.divisionId?.toLowerCase() || ''] || 999;
          if (ao !== bo) return ao - bo;
          return (a.name || '').localeCompare(b.name || '');
        });
        setTeams(teamsData);
      } catch (err) {
        console.error('Failed to load teams:', err);
      }
    };
    load();
  }, [tournament?.id, isLegacyTournament]);

  // Fetch playoffs
  useEffect(() => {
    const load = async () => {
      if (!tournament?.id || tournament.playoffs?.enabled === false) return;
      try {
        // Fetch playoff matches
        let pMatches: PlayoffMatch[] = [];
        try {
          const ref = collection(db, 'tournaments', tournament.id, 'playoff_matches');
          const snap = await getDocs(ref);
          pMatches = snap.docs.map(d => ({ id: d.id, ...d.data() } as PlayoffMatch));
        } catch { /* collection may not exist */ }

        if (pMatches.length > 0) { /* playoffsActive is driven by config flag */ }
        setPlayoffMatches(pMatches);

        // For league, compute elite standings for sidebar
        if (isLeague) {
          const teamsRef = collection(db, 'tournaments', tournament.id, 'teams');
          const teamsSnap = await getDocs(teamsRef);
          const teamsMap = new Map<string, Team>();
          teamsSnap.docs.forEach(d => {
            teamsMap.set(d.id, { id: d.id, ...d.data(), seasonPoints: 0, wins: 0, draws: 0, losses: 0 } as Team);
          });
          const matchesRef = collection(db, 'tournaments', tournament.id, 'matches');
          const matchesSnap = await getDocs(matchesRef);
          const eliteTeamIds = new Set<string>();
          matchesSnap.docs.forEach(d => {
            const m = d.data();
            if (m.divisionId !== 'elite') return;
            const aId = m.teamA?.id;
            const bId = m.teamB?.id;
            if (aId) eliteTeamIds.add(aId);
            if (bId) eliteTeamIds.add(bId);
            if (m.status === 'completed') {
              const sa = m.teamA?.score || 0;
              const sb = m.teamB?.score || 0;
              [
                { id: aId, s: sa, o: sb },
                { id: bId, s: sb, o: sa },
              ].forEach(({ id, s, o }) => {
                if (!teamsMap.has(id)) return;
                const tm = teamsMap.get(id)!;
                if (s > o) { tm.seasonPoints = (tm.seasonPoints || 0) + 2; tm.wins = (tm.wins || 0) + 1; }
                else if (s === o) { tm.seasonPoints = (tm.seasonPoints || 0) + 1; tm.draws = (tm.draws || 0) + 1; }
                else { tm.losses = (tm.losses || 0) + 1; }
                teamsMap.set(id, tm);
              });
            }
          });
          setPlayoffTeams(Array.from(teamsMap.values()).filter(tm => eliteTeamIds.has(tm.id)));
        }
      } catch (err) {
        console.error('Failed to load playoffs:', err);
      }
    };
    load();
  }, [tournament?.id, isLeague]);

  if (!tournament) return null;

  const logoUrl = theme?.logoUrl;
  const promoImageUrl = tournament.promotionalImageUrl;
  const heroLayout = resolveHeroLayout(tournament);
  const heroLeftImageUrl = tournament.heroLeftImageUrl;
  const heroRightImageUrl = tournament.heroRightImageUrl;
  // Per-panel videos — null when that panel shows its image.
  const logoVideo = slotVideo(tournament, 'logo');
  const promoVideo = slotVideo(tournament, 'promo');
  const leftVideo = slotVideo(tournament, 'left');
  const rightVideo = slotVideo(tournament, 'right');
  const fullVideo = slotVideo(tournament, 'full');
  // Without a promo panel the logo centres instead of hugging the left edge.
  const hasPromoPanel = !!(promoVideo || promoImageUrl);
  const heroVideoCrt = tournament.heroVideoCrt !== false;

  // Determine if we show playoffs instead of groups in view 2. Playoffs default
  // once visible, but the user can toggle back to the groups/divisions tables.
  const showPlayoffs = playoffsActive && section1View === 'playoffs';
  // Empty tables (e.g. during registration) would render as bare headers — show the
  // "tables appear after the start" message until at least one team is placed.
  const showStandings = !showPlayoffs && divisions.some(d => d.teams.length > 0);

  // Title/description, CTAs and social links under the hero media — shared by
  // all three layouts. A render function rather than a nested component so
  // re-renders don't remount it and replay the framer-motion entrance.
  const renderHeroCopy = (className?: string) => (
    <div className={cn('flex-[3] flex flex-col min-h-0', className)}>
      {/* Text pinned to the content's left edge, CTAs to its right edge — the
          same edges the hero media sit on. Stacked below lg. */}
      <div className="flex flex-col lg:flex-row flex-1 justify-center lg:justify-between items-start lg:items-center gap-5 lg:gap-10">

      {/* Title + description */}
      <motion.div
        className="flex flex-col min-w-0 max-w-4xl"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <h2
          className="text-3xl sm:text-4xl uppercase tracking-[0.15em] font-logik-extended-bold mb-2"
          style={{
            color: 'var(--tournament-heading)',
            fontFamily: theme?.headerFont ? `var(${theme.headerFont})` : undefined,
          }}
        >
          {tournament?.heroTitle || (isMmrLimited ? t('hero.mmrTitle') : t('hero.leagueTitle'))}
        </h2>

        <p
          className="text-sm sm:text-base lg:text-xl leading-relaxed font-medium border-l-2 pl-4"
          style={{
            borderColor: primaryColor,
            color: 'var(--tournament-secondary-text)',
          }}
        >
          {tournament?.description || t('hero.subtitle')}
        </p>
      </motion.div>

      {/* CTA buttons */}
      <motion.div
        className="flex items-center justify-start lg:justify-end gap-3 flex-wrap"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.1 }}
      >
        {hasTeam ? (
          <button
            onClick={() => goToSection(sectionIndex('my-team'))}
            className="inline-flex items-center justify-center gap-3 px-8 py-3.5 font-logik-extended-bold text-sm uppercase tracking-widest text-white transition-all duration-300 relative overflow-hidden group whitespace-nowrap"
            style={{
              backgroundColor: primaryColor,
              clipPath: CHAMFER_CLIP,
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            <Trophy className="h-4 w-4 relative z-10" />
            <span className="relative z-10">{t('hero.ctaMyTeam')}</span>
          </button>
        ) : (
          <Link
            href={getTournamentPath('/register')}
            className="inline-flex items-center justify-center gap-3 px-8 py-3.5 font-logik-extended-bold text-sm uppercase tracking-widest text-white transition-all duration-300 relative overflow-hidden group whitespace-nowrap"
            style={{
              backgroundColor: primaryColor,
              clipPath: CHAMFER_CLIP,
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            <Users className="h-4 w-4 relative z-10" />
            <span className="relative z-10">{t('hero.ctaRegister')}</span>
          </Link>
        )}

        <Link
          href={tournament?.discordUrl || organizationConfig.defaults.discord}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-3 px-8 py-3.5 font-logik-extended-bold text-sm uppercase tracking-widest bg-transparent text-[#5865F2] border border-[#5865F2]/50 hover:border-[#5865F2] hover:bg-[#5865F2]/10 transition-all duration-300 whitespace-nowrap"
          style={{
            clipPath: CHAMFER_CLIP,
          }}
        >
          <Image
            src="/logos/pd2ih/dc-icon.png"
            alt="Discord"
            width={18}
            height={18}
            priority
            className="relative z-10 w-[18px] h-[18px] object-contain"
          />
          <span className="relative z-10">{t('hero.ctaDiscord')}</span>
        </Link>
        {tournament?.trailerUrl && (
          <Link
            href={tournament.trailerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-3 px-8 py-3.5 font-logik-extended-bold text-sm uppercase tracking-widest bg-transparent text-[#FF0000] border border-[#FF0000]/50 hover:border-[#FF0000] hover:bg-[#FF0000]/10 transition-all duration-300 whitespace-nowrap"
            style={{
              clipPath: CHAMFER_CLIP,
            }}
          >
            <Youtube className="h-4 w-4 relative z-10" />
            <span className="relative z-10">{t('hero.ctaTrailer')}</span>
          </Link>
        )}
      </motion.div>
      </div>

      {/* Social media links, the rulebook under them */}
      {(tournament?.discordUrl || tournament?.twitchUrl || tournament?.youtubeUrl || tournament?.instagramUrl || tournament?.tiktokUrl) && (
        <div className="flex items-center justify-center gap-6 pt-3">
          {tournament?.discordUrl && (
            <a href={tournament.discordUrl} target="_blank" rel="noopener noreferrer" aria-label="Discord"
               className="transition-opacity hover:opacity-100 opacity-60" style={{ color: 'var(--tournament-secondary-text)' }}>
              <HeroDiscordIcon className="h-7 w-7" />
              <span className="sr-only">Discord</span>
            </a>
          )}
          {tournament?.twitchUrl && (
            <a href={tournament.twitchUrl} target="_blank" rel="noopener noreferrer" aria-label="Twitch"
               className="transition-opacity hover:opacity-100 opacity-60" style={{ color: 'var(--tournament-secondary-text)' }}>
              <HeroTwitchIcon className="h-7 w-7" />
              <span className="sr-only">Twitch</span>
            </a>
          )}
          {tournament?.youtubeUrl && (
            <a href={tournament.youtubeUrl} target="_blank" rel="noopener noreferrer" aria-label="YouTube"
               className="transition-opacity hover:opacity-100 opacity-60" style={{ color: 'var(--tournament-secondary-text)' }}>
              <Youtube className="h-7 w-7" />
              <span className="sr-only">YouTube</span>
            </a>
          )}
          {tournament?.instagramUrl && (
            <a href={tournament.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram"
               className="transition-opacity hover:opacity-100 opacity-60" style={{ color: 'var(--tournament-secondary-text)' }}>
              <HeroInstagramIcon className="h-7 w-7" />
              <span className="sr-only">Instagram</span>
            </a>
          )}
          {tournament?.tiktokUrl && (
            <a href={tournament.tiktokUrl} target="_blank" rel="noopener noreferrer" aria-label="TikTok"
               className="transition-opacity hover:opacity-100 opacity-60" style={{ color: 'var(--tournament-secondary-text)' }}>
              <HeroTikTokIcon className="h-7 w-7" />
              <span className="sr-only">TikTok</span>
            </a>
          )}
        </div>
      )}
      <div className="flex justify-center pt-2 pb-3">
        <Link href={getTournamentPath('/rules')} className="text-xs uppercase tracking-[0.25em] transition-opacity hover:opacity-100 opacity-60 hover:underline underline-offset-4"
          style={{ color: 'var(--tournament-secondary-text)' }}>Regulamin</Link>
      </div>
    </div>
  );

  // A panel's video. The panel's image stands in when there is no poster
  // (reduced-motion / data-saver visitors see it instead of the video) and when
  // the video can't load at all.
  const renderPanelVideo = (
    video: HeroSlotVideo,
    fallbackPoster: string | undefined,
    className: string,
    fade?: readonly HeroVideoEdge[],
  ) => (
    <HeroVideo
      src={video.url}
      mobileSrc={video.mobileUrl}
      poster={video.posterUrl || fallbackPoster}
      fallbackImage={fallbackPoster}
      crt={heroVideoCrt}
      fade={fade}
      className={className}
    />
  );

  // Tournament logo (or name, or the logo panel's video) overlaid on full-bleed hero media.
  const renderOverlayLogo = (extraClassName?: string, video?: HeroSlotVideo | null) => (
    <div className="absolute inset-0 flex items-center justify-center z-10 pt-14 pb-4 pointer-events-none">
      {video ? (
        renderPanelVideo(video, logoUrl, 'aspect-video w-[min(90vw,calc(60vh*16/9))] sm:w-[min(calc(var(--svw,1vw)*48),calc(var(--svh,1vh)*60*16/9))] pointer-events-auto')
      ) : logoUrl ? (
        <img
          src={logoUrl}
          alt={tournament.name}
          className={cn('max-h-[calc(var(--svh,1vh)*72)] max-w-[63vw] sm:max-w-[calc(var(--svw,1vw)*48)] lg:max-w-[calc(var(--svw,1vw)*42)] w-auto object-contain pointer-events-auto', extraClassName)}
        />
      ) : (
        <h1
          className="text-4xl md:text-6xl font-logik-extended-bold uppercase tracking-tight text-center px-8 pointer-events-auto"
          style={{ color: 'var(--tournament-title)' }}
        >
          {tournament.name}
        </h1>
      )}
    </div>
  );

  return (
    <div
      ref={isMobile ? undefined : containerRef}
      className={cn(
        "relative w-full mt-14",
        isMobile ? "overflow-y-auto" : "h-[calc(100vh-3.5rem)] overflow-hidden",
      )}
    >
      {/* Ambient background (vignette + theme-colour glows). Sits outside the sliding
          container: its transform would otherwise pin these fixed layers to the container.
          On desktop the lights drift to a new spot for every view. */}
      <PageAtmosphere
        primaryColor={primaryColor}
        secondaryColor={theme?.secondaryColor}
        variant={isMobile ? 0 : currentSection}
        headingGlow={isMobile || currentSection !== 0}
        light={theme?.themeStyle === 'light'}
      />

      {/* Dot navigation with arrow controls — desktop only */}
      {!isMobile && (
        <DotNavigation
          totalSections={TOTAL_SECTIONS}
          currentSection={currentSection}
          goToSection={goToSection}
          canGoPrev={currentSection > 0}
          canGoNext={currentSection < TOTAL_SECTIONS - 1}
          onPrev={goPrev}
          onNext={goNext}
          sectionLabels={sectionLabels}
        />
      )}

      {/* Sliding container — snap-scroll on desktop, normal flow on mobile */}
      <div
        className={cn(
          "relative z-[1] flex flex-col",
          !isMobile && "transition-transform ease-[cubic-bezier(0.76,0,0.24,1)] duration-300",
        )}
        style={!isMobile ? { transform: `translateY(calc(${currentSection} * (3.5rem - 100vh)))` } : undefined}
      >

        {/* ═══════════════════════════════════════════════════════════
            VIEW 1: Hero — three layout variants (admin-selectable)
           ═══════════════════════════════════════════════════════════ */}
        <FullScreenSection isActive={currentSection === 0} isMobile={isMobile} id="home-section-0">
          {/* Desktop: the FHD composition scaled up on bigger screens (see ScaledStage) */}
          <MaybeStage on={!isMobile}>
          {heroLayout === 'video' && fullVideo ? (
            /* ── Video layout ────────────────────────────────────────
               Full-width looping video behind the centred logo. Its
               edges fade into the page background (CSS mask), so it has
               no hard frame against the navbar, sides or copy below.  */
            <div className="h-full w-full flex flex-col pb-10">
              <div className="relative flex-[7] min-h-0 w-full">
                {renderPanelVideo(fullVideo, undefined, 'absolute inset-0')}
                {renderOverlayLogo('drop-shadow-[0_6px_28px_rgba(0,0,0,0.65)]')}
              </div>
              {renderHeroCopy('site-container pt-4')}
            </div>
          ) : heroLayout === 'three-images' ? (
            /* ── Three-images layout ─────────────────────────────────
               Left image bleeds to the very left edge of the screen,
               tournament logo is centred, right image bleeds to the
               very right edge.  Hero copy/CTAs sit below as usual.   */
            <div className="h-full w-full flex flex-col pb-10">

              {/* Top ~65% — full-bleed halved images with centred logo overlay.
                  Left and right images each occupy exactly 50% of the viewport
                  width so they meet in the middle at every resolution.
                  The logo is absolutely centred on top of both panels. */}
              <div className="relative flex-[7] min-h-0 w-full overflow-hidden">

                {/* Left panel — occupies the left half of the viewport. A video
                    fades on every edge except the centre seam, so the halves
                    still meet cleanly like images do. */}
                <div className="absolute left-0 top-0 w-1/2 h-full overflow-hidden">
                  {leftVideo ? (
                    renderPanelVideo(leftVideo, heroLeftImageUrl, 'h-full w-full', ['left', 'top', 'bottom'])
                  ) : heroLeftImageUrl ? (
                    <img
                      src={heroLeftImageUrl}
                      alt="Hero left"
                      className="h-full w-full object-cover object-right"
                    />
                  ) : (
                    <div className="h-full w-full" />
                  )}
                </div>

                {/* Right panel — occupies the right half of the viewport */}
                <div className="absolute right-0 top-0 w-1/2 h-full overflow-hidden">
                  {rightVideo ? (
                    renderPanelVideo(rightVideo, heroRightImageUrl, 'h-full w-full', ['right', 'top', 'bottom'])
                  ) : heroRightImageUrl ? (
                    <img
                      src={heroRightImageUrl}
                      alt="Hero right"
                      className="h-full w-full object-cover object-left"
                    />
                  ) : (
                    <div className="h-full w-full" />
                  )}
                </div>

                {/* Centre — tournament logo (or its video), overlaid and centred
                    over both panels. pt-14 accounts for the navbar height so it
                    appears visually centred in the visible (below-navbar) area. */}
                {renderOverlayLogo(undefined, logoVideo)}
              </div>

              {/* Bottom ~35% — hero copy + CTAs + social */}
              {renderHeroCopy('site-container pt-4')}
            </div>
          ) : (
            /* ── Logo + Promo layout (default) ───────────────────────
               Tournament logo on the left, promotional image on the
               right (either may be a video), hero copy/CTAs below.
               The two panels sit on the content column's outer edges —
               the same edges the copy's text and buttons use — and share
               the width between them, shrinking together when both don't
               fit. Height is capped by the viewport (56vh) and by the row
               itself (100cqh), so short laptop screens don't push the
               media into the copy. A video's box gets a fixed 16:9 size
               up front so nothing shifts while it loads.             */
            <div className="h-full site-container flex flex-col pt-4 sm:pt-8 pb-10">

              {/* Top ~70% — Logo (left) + Promo media (right) */}
              <div
                className={cn(
                  'flex flex-col sm:flex-row flex-[7] items-center min-h-0 gap-6 lg:gap-12 py-4',
                  'sm:[container-type:size]',
                  hasPromoPanel ? 'sm:justify-between' : 'sm:justify-center',
                )}
              >

                {/* Tournament Logo — pinned left */}
                <div className={cn('min-w-0 flex items-center justify-center sm:justify-start', logoVideo && HERO_PANEL_VIDEO_WIDTH)}>
                  {logoVideo ? (
                    renderPanelVideo(logoVideo, logoUrl, 'aspect-video w-full')
                  ) : logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={tournament.name}
                      className={cn('max-h-[30vh] max-w-full w-auto object-contain', HERO_PANEL_IMAGE_HEIGHT)}
                    />
                  ) : (
                    <h1
                      className="text-5xl md:text-7xl font-logik-extended-bold uppercase tracking-tight text-center"
                      style={{ color: 'var(--tournament-title)' }}
                    >
                      {tournament.name}
                    </h1>
                  )}
                </div>

                {/* Promotional media — pinned right */}
                {hasPromoPanel && (
                  <div className={cn('min-w-0 flex items-center justify-center sm:justify-end', promoVideo && HERO_PANEL_VIDEO_WIDTH)}>
                    {promoVideo ? (
                      renderPanelVideo(promoVideo, promoImageUrl, 'aspect-video w-full')
                    ) : (
                      <img
                        src={promoImageUrl}
                        alt="Obraz promocyjny"
                        className={cn('max-h-[30vh] max-w-full w-auto object-contain', HERO_PANEL_IMAGE_HEIGHT)}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Bottom ~30% — text (left edge) + buttons (right edge) + social */}
              {renderHeroCopy()}

            </div>
          )}
          </MaybeStage>
        </FullScreenSection>

        {/* ═══════════════════════════════════════════════════════════
            VIEW 2: Groups / Divisions Tables  OR  Playoffs Bracket
                    OR individual division view when selectedGroupId set
           ═══════════════════════════════════════════════════════════ */}
        <FullScreenSection isActive={currentSection === 1} isMobile={isMobile} id="home-section-1">
          {/* Division / Group detail view (both tournament types) */}
          {selectedGroupId ? (
            <InlineDivisionView
              divisionId={selectedGroupId}
              onBack={() => setSelectedGroupId(null)}
            />
          ) : (
          // The LAN-qualifier chart uses the whole width (a plain gutter, not the site's max width)
          <div className={cn('h-full w-full flex flex-col overflow-y-auto py-8', isLanQualifier ? 'px-[var(--site-gutter)]' : 'site-gutter')}>
            {isLanQualifier ? (
              // Header + views (the LAN bracket is one of them), fitted to the section
              <div className="flex-1 min-h-0 -mt-4"><LanQualifierSection /></div>
            ) : showPlayoffs ? (
              <>
                {/* Playoffs view — hero header matching the /playoffs page */}
                <div className="text-center space-y-4 mb-6 relative shrink-0">
                  <div
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1/3 h-24 blur-[100px] rounded-full pointer-events-none"
                    style={{ background: `${primaryColor}0D` }}
                  />
                  <h2
                    className="text-4xl md:text-5xl 2xl:text-6xl font-logik-wide-black tracking-tighter uppercase relative z-10 drop-shadow-2xl"
                    style={{ color: theme?.titleColor || 'white' }}
                  >
                    Playoffs
                  </h2>
                  <div className="flex items-center justify-center gap-4 opacity-60">
                    <div className="h-[1px] w-12" style={{ background: `linear-gradient(to right, transparent, ${primaryColor})` }} />
                    <div className="w-2 h-2 rotate-45 border" style={{ borderColor: primaryColor }} />
                    <div className="h-[1px] w-12" style={{ background: `linear-gradient(to left, transparent, ${primaryColor})` }} />
                  </div>
                </div>
                <div className={cn('flex-1 grid grid-cols-1 gap-8 min-h-0', isLeague ? 'xl:grid-cols-12' : '')}>
                  {isLeague && (
                    <div className="xl:col-span-4 overflow-y-auto">
                      <SeasonPointsTable teams={playoffTeams} />
                    </div>
                  )}
                  <div className={cn('min-h-0 h-full', isLeague ? 'xl:col-span-8' : '')}>
                    {/* Definite height so the bracket can contain-fit: section is
                        calc(100vh - 3.5rem); subtract the section padding + hero. */}
                    <MirroredPlayoffBracket matches={playoffMatches} maxHeight="calc(100vh - 16rem)" />
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Groups / Divisions view */}
                <div className="text-center mb-6">
                  <h2
                    className="text-4xl md:text-6xl font-logik-extended-bold uppercase tracking-tight"
                    style={{ color: theme?.titleColor || 'white', fontFamily: theme?.headerFont ? `var(${theme.headerFont})` : undefined }}
                  >
                    {isSwiss ? 'Tabela' : isMmrLimited ? 'Grupy' : 'Dywizje'}
                  </h2>
                  <div className="flex items-center justify-center gap-4 mt-2 opacity-60">
                    <div className="h-[1px] w-12" style={{ background: `linear-gradient(to right, transparent, ${primaryColor})` }} />
                    <div className="w-2 h-2 rotate-45 border" style={{ borderColor: primaryColor }} />
                    <div className="h-[1px] w-12" style={{ background: `linear-gradient(to left, transparent, ${primaryColor})` }} />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto min-h-0">
                  {showStandings && (
                    <div className={cn(
                      'grid gap-8',
                      divisions.length === 1 && (isSwiss ? 'grid-cols-1 max-w-3xl mx-auto' : 'grid-cols-1 max-w-lg mx-auto'),
                      divisions.length === 2 && 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto',
                      divisions.length >= 3 && 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
                    )}>
                      {divisions.map((division) => (
                        <DivisionTable
                          key={division.id || division.name}
                          divisionName={division.name}
                          divisionColor={division.color}
                          teams={division.teams}
                          divisionId={division.id}
                          divisionTheme={division.theme}
                          medalUrl={division.medalUrl}
                          hideHeader={isSwiss}
                        />
                      ))}
                    </div>
                  )}

                  {!showStandings && (
                    <div className="flex-1 flex items-center justify-center">
                      <p
                        className="font-logik text-lg text-center"
                        style={{ color: 'var(--tournament-heading)', fontFamily: theme?.headerFont ? `var(${theme.headerFont})` : undefined }}
                      >{isSwiss ? 'Tabela pojawi się' : 'Tabele pojawią się'} po rozpoczęciu turnieju.</p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          )}
        </FullScreenSection>

        {/* ═══════════════════════════════════════════════════════════
            VIEW 3: Schedule Carousel
           ═══════════════════════════════════════════════════════════ */}
        <FullScreenSection isActive={currentSection === 2} isMobile={isMobile} id="home-section-2">
          <ScheduleSection matches={matches} groups={scheduleGroups} myTeamId={myTeamId} />
        </FullScreenSection>

        {/* ═══════════════════════════════════════════════════════════
            VIEW 4: Teams
           ═══════════════════════════════════════════════════════════ */}
        <FullScreenSection isActive={currentSection === 3} isMobile={isMobile} id="home-section-3">
          <TeamsSection key={teamFocus ?? ''} teams={teams} initialTeamId={teamFocus} />
        </FullScreenSection>

        {/* ═══════════════════════════════════════════════════════════
            VIEW 5: Stats (rankings, match prep and the rest are views inside the hub)
           ═══════════════════════════════════════════════════════════ */}
        <FullScreenSection isActive={currentSection === sectionIndex('stats')} isMobile={isMobile} id={`home-section-${sectionIndex('stats')}`}>
          <StatsHub active={currentSection === sectionIndex('stats')} />
        </FullScreenSection>

        {/* ═══════════════════════════════════════════════════════════
            VIEW 6: The card game (desktop; phones get a notice)
           ═══════════════════════════════════════════════════════════ */}
        <FullScreenSection isActive={currentSection === sectionIndex('cards')} isMobile={isMobile} id={`home-section-${sectionIndex('cards')}`}>
          <CardsSection active={currentSection === sectionIndex('cards')} />
        </FullScreenSection>

        {/* ═══════════════════════════════════════════════════════════
            VIEW 7: Pick'em (only when enabled — no "unavailable" placeholder view)
           ═══════════════════════════════════════════════════════════ */}
        {pickemEnabled && (
          <FullScreenSection isActive={currentSection === sectionIndex('pickem')} isMobile={isMobile} id={`home-section-${sectionIndex('pickem')}`} allowOverflow>
            {/* Override standalone page styles to fit snap-scroll section */}
            <div className="h-full w-full overflow-y-auto text-white
              [&>div]:!min-h-0 [&>div]:!h-full
              [&>div>div.fixed]:!hidden">
              <PickemPage />
            </div>
          </FullScreenSection>
        )}

        {/* ═══════════════════════════════════════════════════════════
            VIEW 8: The account page (everyone signed in; captains' team views) — always the last section
           ═══════════════════════════════════════════════════════════ */}
        {signedIn && (
          <FullScreenSection isActive={currentSection === sectionIndex('my-team')} isMobile={isMobile} id={`home-section-${sectionIndex('my-team')}`}>
            {/* Override the standalone page styles: hide fixed background, remove min-h-screen */}
            {isLegacyTournament ? (
              <div className="h-full w-full overflow-y-auto text-white
                [&>div]:!min-h-0 [&>div]:!h-full
                [&>div>div.fixed]:!hidden">
                <MyTeamView />
              </div>
            ) : <AccountPage inSection />}
          </FullScreenSection>
        )}

      </div>
    </div>
  );
}
