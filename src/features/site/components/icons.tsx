// Each word's icon (NAVIGATION.md section 2), with the dot of something waiting there.

import { BarChart3, CalendarDays, createLucideIcon, Home, Layers, ListOrdered, Lock, Mic, ScrollText, Shield, Sparkles, Target, Trophy, Users, type LucideIcon } from 'lucide-react';
import type { NavEntry, PageName } from '../domain/navigation';

/** Two pairs that meet in a final: Lucide has no tournament bracket. */
const Bracket = createLucideIcon('Bracket', [
  ['path', { d: 'M3 4h6v6H3', key: 'a' }], ['path', { d: 'M3 14h6v6H3', key: 'b' }], ['path', { d: 'M9 7h6v10H9', key: 'c' }], ['path', { d: 'M15 12h6', key: 'd' }],
]);

export type IconName = NavEntry['name'] | PageName;

export const ICONS: Record<IconName, LucideIcon> = {
  start: Home, schedule: CalendarDays, tables: ListOrdered, bracket: Bracket, teams: Shield, stats: BarChart3,
  pickem: Target, fantasy: Sparkles, cards: Layers, myteam: Users, caster: Mic,
  rules: ScrollText, prizes: Trophy, privacy: Lock,
};

export const Dot = ({ className = '' }: { className?: string }) => <span aria-hidden className={`site-dot ${className}`} />;

export function PlaceIcon({ name, dot = false, size = 24 }: { name: IconName; dot?: boolean; size?: number }) {
  const Icon = ICONS[name];
  return (
    <span className="site-icon">
      <Icon style={{ width: size, height: size }} aria-hidden />
      {dot && <Dot />}
    </span>
  );
}
