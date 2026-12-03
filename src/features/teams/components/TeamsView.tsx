// The public team list, rendered on the server with its data in the first response: no effect, no
// loading screen. Colours and fonts come from the tournament's CSS variables (the tournament layout).

import { Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { tournamentHref } from '@/features/tournaments';
import { PageAtmosphere } from '@/ui/PageAtmosphere';
import type { TeamListItem } from '../domain/team-list';
import { TeamCard, TeamCardIcons } from './TeamCard';
import { TeamsGrid } from './TeamsGrid';

interface TeamsViewProps {
  tournament: { slug: string; status: string };
  /** In the order of the page (`orderTeams`). */
  teams: TeamListItem[];
  league: boolean;
}

export function TeamsView({ tournament, teams, league }: TeamsViewProps) {
  return (
    <div className="relative min-h-screen overflow-x-hidden text-white">
      <PageAtmosphere secondary="var(--tournament-secondary)" />
      {teams.length > 0 && <TeamCardIcons />}
      <div className="relative z-10 mx-auto max-w-[1800px] space-y-12 px-6 py-8 lg:px-12">
        <Heading />
        {teams.length === 0 ? <NoTeams tournament={tournament} /> : (
          <TeamsGrid className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {teams.map((team) => (
              <TeamCard key={team.id} team={team} href={tournamentHref(tournament, `/teams/${team.id}`)} league={league} />
            ))}
          </TeamsGrid>
        )}
      </div>
    </div>
  );
}

function Heading() {
  const t = useTranslations('teams');
  return (
    // The heading's size follows its container (cqi), so a wide theme font fits a phone too.
    <header className="relative space-y-4 py-8 text-center [container-type:inline-size]">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-32 w-1/3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--tournament-primary)] opacity-5 blur-[100px]" />
      <h1 className="relative z-10 font-logik-wide-black text-[length:clamp(1.5rem,12.5cqi,3.75rem)] uppercase leading-none tracking-tighter text-[var(--tournament-title)] drop-shadow-2xl [overflow-wrap:anywhere] md:text-[length:clamp(2rem,12.5cqi,4.5rem)] 2xl:text-[length:clamp(2rem,12.5cqi,8rem)]">
        {t('title')}
      </h1>
      <div className="flex items-center justify-center gap-4 opacity-60">
        <div className="h-px w-12 bg-gradient-to-r from-transparent to-[var(--tournament-primary)]" />
        <div className="h-2 w-2 rotate-45 border border-[var(--tournament-primary)]" />
        <div className="h-px w-12 bg-gradient-to-l from-transparent to-[var(--tournament-primary)]" />
      </div>
    </header>
  );
}

function NoTeams({ tournament }: { tournament: TeamsViewProps['tournament'] }) {
  const t = useTranslations('teamsPage');
  const open = tournament.status === 'registration';
  return (
    <div className="space-y-6 rounded-2xl border border-white/5 bg-white/5 p-12 text-center backdrop-blur-sm">
      <Users className="mx-auto h-12 w-12 text-white/20" />
      <p className="font-logik text-lg font-medium text-[var(--tournament-heading)]">{t(open ? 'emptyRegistration' : 'empty')}</p>
      {open && (
        <a
          href={tournamentHref(tournament, '/register')}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--tournament-primary)] px-8 py-3 font-logik-extended-bold text-white shadow-lg transition-all duration-300 hover:scale-105 hover:shadow-xl"
        >
          {t('register')}
        </a>
      )}
    </div>
  );
}
