// One team on the teams page: logo, name, group and place, the roster in role order, the captain's
// Discord name and the recent results. Rendered on the server; the interaction is CSS.

import { AlertTriangle, Ban, Clock, Eye, HandHelping, MessageSquare, Shield, Sparkles, Swords, XCircle, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { TeamLogo } from '@/ui/TeamLogo';
import type { RecentResult } from '../domain/recent-form';
import type { Position, TeamListGroup, TeamListItem, TeamListPlayer, TeamStatus } from '../domain/team-list';
import styles from './teams.module.css';

const ROLE_ICONS: Record<Position, LucideIcon> = {
  carry: Swords, mid: Sparkles, offlane: Shield, soft_support: HandHelping, hard_support: Eye,
};

/** The icons every card repeats, drawn once per page and shown with `<Icon name>`. */
const SYMBOLS: Record<Position | 'discord', LucideIcon> = { ...ROLE_ICONS, discord: MessageSquare };

export function TeamCardIcons() {
  return (
    <svg aria-hidden className="absolute h-0 w-0">
      {Object.entries(SYMBOLS).map(([name, Drawing]) => (
        <symbol key={name} id={`team-icon-${name}`} viewBox="0 0 24 24"><Drawing /></symbol>
      ))}
    </svg>
  );
}

const Icon = ({ name, className }: { name: keyof typeof SYMBOLS; className: string }) => (
  <svg aria-hidden className={className}><use href={`#team-icon-${name}`} /></svg>
);

const STATUS_BADGES: Partial<Record<TeamStatus, { icon: LucideIcon; className: string }>> = {
  pending: { icon: Clock, className: 'border-yellow-500/40 bg-yellow-500/10 text-yellow-400' },
  rejected: { icon: XCircle, className: 'border-red-500/40 bg-red-500/10 text-red-400' },
  warning: { icon: AlertTriangle, className: 'border-orange-500/40 bg-orange-500/10 text-orange-400' },
  banned: { icon: Ban, className: 'border-red-800/40 bg-red-800/10 text-red-600' },
};

const TIERS: Record<number, { glow: string; badge: string }> = {
  1: { glow: styles.gold, badge: 'text-division-elite border-division-elite/40' },
  2: { glow: styles.silver, badge: 'text-division-challenger border-division-challenger/40' },
  3: { glow: styles.bronze, badge: 'text-division-adept border-division-adept/40' },
};
const NO_TIER = { glow: '', badge: 'border-[var(--tournament-border)] text-[var(--tournament-secondary-text)]' };

const BARS: Record<RecentResult, string> = { W: 'bg-green-500 h-full', D: 'bg-yellow-500 h-8', L: 'bg-red-500 h-5' };

interface TeamCardProps {
  team: TeamListItem;
  href: string;
  /** The width of the name's longest word, in ems. */
  longest: number;
  /** In a league the groups are divisions, and a division's tier gives its colour. */
  league: boolean;
}

export function TeamCard({ team, href, longest, league }: TeamCardProps) {
  const beside = team.form.length > 0 ? styles.beside : '';
  const tier = (league && team.group?.tier && TIERS[team.group.tier]) || NO_TIER;
  return (
    <li id={`team-card-${team.id}`} className={styles.item}>
      <a href={href} className={`block h-full rounded-2xl ${styles.lift}`}>
        <div data-tilt className={`group relative h-full overflow-hidden rounded-2xl p-6 ${styles.card} ${tier.glow}`}>
          <div className={`pointer-events-none absolute inset-0 opacity-[0.03] mix-blend-overlay ${styles.noise}`} />
          <div className={`pointer-events-none absolute inset-0 rounded-2xl ${styles.glow}`} />
          <div className={`pointer-events-none absolute inset-0 z-10 ${styles.sheen}`} />
          <div className={`relative z-20 flex h-full flex-col ${styles.content}`}>
            <div className="mb-4 flex items-start gap-5">
              <div className={`shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-black/40 shadow-xl ${styles.logo}`}>
                <TeamLogo name={team.name} src={team.logoUrl} className="object-cover" fallbackClassName="font-logik-extended-bold text-4xl text-[var(--tournament-title)]" />
              </div>
              <div className="min-w-0 flex-1 pt-2">
                <h3 className={`mb-2 font-logik-extended-bold leading-tight text-[var(--tournament-title)] drop-shadow-md [overflow-wrap:break-word] ${styles.name}`} style={{ '--longest': longest.toFixed(2) } as CSSProperties}>
                  {team.name}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {team.group && <GroupBadge group={team.group} className={tier.badge} />}
                  <StatusBadge status={team.status} />
                </div>
              </div>
            </div>
            <div className="relative mt-2 flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1">
                {team.players.map((player, i) => <PlayerLine key={i} player={player} className={beside} />)}
                {team.captainDiscord && <CaptainDiscord name={team.captainDiscord} className={beside} />}
              </div>
              {team.form.length > 0 && <Form results={team.form} />}
            </div>
          </div>
        </div>
      </a>
    </li>
  );
}

function GroupBadge({ group, className }: { group: TeamListGroup; className: string }) {
  return (
    <span className={`flex w-fit max-w-full items-center rounded-full border bg-white/5 px-2 py-0.5 font-logik text-xs font-semibold ${className}`}>
      {group.place !== null && <span className="mr-1 opacity-75">#{group.place}</span>}
      <span className="truncate" title={group.name}>{group.name}</span>
    </span>
  );
}

function PlayerLine({ player, className }: { player: TeamListPlayer; className: string }) {
  return (
    <div className={`${styles.player} ${className}`}>
      {player.position ? <Icon name={player.position} className={styles.role} /> : <span className={styles.role} />}
      <p className={`player-nickname ${styles.nickname}`} title={player.nickname}>{player.nickname}</p>
    </div>
  );
}

function CaptainDiscord({ name, className }: { name: string; className: string }) {
  const t = useTranslations('teamsPage');
  return (
    <div className={`mt-2 w-fit max-w-full border-t border-[var(--tournament-border,rgba(255,255,255,0.1))] pt-2 ${className}`}>
      <div className="flex items-center gap-2 text-[10px] font-medium text-[var(--tournament-secondary-text)]">
        <Icon name="discord" className="h-3 w-3 shrink-0" />
        <span className="font-logik-readable uppercase tracking-wide">{t('discord')}</span>
        <span className="truncate font-logik-readable" title={name}>{name}</span>
      </div>
    </div>
  );
}

function Form({ results }: { results: RecentResult[] }) {
  const t = useTranslations('teamsPage');
  return (
    <div className="absolute bottom-0 right-0 flex flex-col items-end gap-1">
      <div className="flex h-12 items-end gap-2">
        {results.map((result, i) => <span key={i} data-result={result} className={`block w-2 rounded-full shadow-sm ${BARS[result]}`} />)}
      </div>
      <span className="font-logik-readable text-[9px] font-medium uppercase tracking-widest text-[var(--tournament-secondary-text)]">{t('form')}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: TeamStatus }) {
  const t = useTranslations('teamsPage.status');
  const badge = STATUS_BADGES[status];
  if (!badge) return null;
  const Badge = badge.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-logik-extended-bold text-[10px] uppercase tracking-wider ${badge.className}`}>
      <Badge className="h-3 w-3" />
      {t(status)}
    </span>
  );
}
