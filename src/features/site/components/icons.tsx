// Each word's icon (NAVIGATION.md section 2), with the dot of something waiting there.

import { BarChart3, CalendarDays, Home, Layers, ListOrdered, Mic, Shield, Sparkles, Target, Users, type LucideIcon } from 'lucide-react';
import type { Word } from '../domain/navigation';

export const ICONS: Record<Word, LucideIcon> = {
  start: Home, schedule: CalendarDays, tables: ListOrdered, teams: Shield, stats: BarChart3,
  pickem: Target, fantasy: Sparkles, cards: Layers, myteam: Users, caster: Mic,
};

export const Dot = ({ className = '' }: { className?: string }) => <span aria-hidden className={`site-dot ${className}`} />;

export function PlaceIcon({ word, dot = false, size = 24 }: { word: Word; dot?: boolean; size?: number }) {
  const Icon = ICONS[word];
  return (
    <span className="site-icon">
      <Icon style={{ width: size, height: size }} aria-hidden />
      {dot && <Dot />}
    </span>
  );
}
