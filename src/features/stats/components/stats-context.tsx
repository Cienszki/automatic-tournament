'use client';

// What every page of Statystyki uses: the season's people and teams by id, the heroes' names, how wide a
// text is in the tournament's fonts, and the words. The layout of the section gives it: Statystyki's own
// pages share one copy a visit (`StatsSection`), match preparation has its own (`StatsProvider`).

import { useLocale, useTranslations } from 'next-intl';
import { createContext, useContext, useMemo, type CSSProperties, type ReactNode } from 'react';
import { lineWidths, type Ruler } from '@/platform/text';
import type { StatsClub, StatsDirectory, StatsPerson } from '../domain/views/directory';
import { SectionMissing } from './SectionMissing';
import { useSectionData, type SectionSource } from './section-data';

export interface Rulers { heading: Ruler; text: Ruler }

interface StatsValue {
  format: string;
  people: readonly StatsPerson[];
  /** Teams with a counted game, as the season's tables list them. */
  clubs: readonly StatsClub[];
  person: (id: string | null | undefined) => StatsPerson | undefined;
  club: (id: string | null | undefined) => StatsClub | undefined;
  /** The team a player plays for. */
  clubOf: (person: string | null | undefined) => StatsClub | undefined;
  hero: (id: number) => string;
  /** The narrowest box a text fits, in ems, on one line and on two. */
  widths: (text: string, font: keyof Rulers) => { one: number; two: number };
}

const StatsContext = createContext<StatsValue | null>(null);

export function useStats(): StatsValue {
  const value = useContext(StatsContext);
  if (!value) throw new Error('useStats: outside Statystyki');
  return value;
}

export function StatsProvider({ directory, rulers, children }: { directory: StatsDirectory; rulers: Rulers; children: ReactNode }) {
  const value = useMemo<StatsValue>(() => {
    const people = new Map(directory.people.map((p) => [p.id, p]));
    const clubs = new Map(directory.clubs.map((c) => [c.id, c]));
    const club = (id: string | null | undefined) => (id ? clubs.get(id) : undefined);
    return {
      format: directory.format, people: directory.people, clubs: directory.clubs.filter((c) => c.games > 0),
      person: (id) => (id ? people.get(id) : undefined), club, clubOf: (id) => club(id ? people.get(id)?.team : null),
      hero: (id) => directory.heroes[id] ?? '', widths: (text, font) => lineWidths(rulers[font], text),
    };
  }, [directory, rulers]);
  return <StatsContext.Provider value={value}>{children}</StatsContext.Provider>;
}

/** The same for Statystyki, whose pages share their data (section-data.tsx). */
export function StatsSection({ source, children }: { source: SectionSource; children: ReactNode }) {
  const section = useSectionData(source);
  if (!section) return <SectionMissing version={source.version} />;
  return <>{section.element}<StatsProvider {...section.data}>{children}</StatsProvider></>;
}

/** The section's words; the names of the statistics and of the positions are `statistic`. */
export const useWords = () => useTranslations('statsPages');
export const useStatistic = () => useTranslations('statistic');

/** Numbers in the tournament's language: whole ones, one decimal place as the statistics write it, any number of places. */
export function useNumbers(): { whole: (n: number) => string; one: (n: number) => string; decimals: (n: number, places: number) => string } {
  const locale = useLocale();
  return useMemo(() => {
    const whole = new Intl.NumberFormat(locale);
    return { whole: (n) => whole.format(Math.round(n)), one: (n) => n.toFixed(1), decimals: (n, places) => n.toLocaleString(locale, { minimumFractionDigits: places, maximumFractionDigits: places }) };
  }, [locale]);
}

/** CSS variables of an element's style. */
export const vars = (values: Record<`--${string}`, string | number | undefined>): CSSProperties => values as CSSProperties;
