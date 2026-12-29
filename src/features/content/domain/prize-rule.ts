// Who gets a prize: one of four rules (docs/overhaul/prototypes/navigation/PRIZES.md, "The
// decision"), stored in `prizes.rule` and parsed here. A rule holds settings only; who fits it now
// is computed when the page is made (race.ts), and its sentence comes from the message catalogue.

import { z } from 'zod';
import { METRICS, type MetricKey } from '@/features/stats';

export const PRIZE_ROLES = ['carry', 'mid', 'offlane', 'soft_support', 'hard_support', 'support'] as const;
/** A position, or `support` for both supports. */
export type PrizeRole = (typeof PRIZE_ROLES)[number];

const place = z.number().int().min(1).max(999);

const placeRule = z.object({ kind: z.literal('place'), from: place, to: place }).strict()
  .refine((r) => r.to >= r.from, { message: 'the last place comes before the first' });

const statisticRule = z.object({
  kind: z.literal('statistic'),
  /** A statistic of the stats feature, by its key. */
  metric: z.enum(Object.keys(METRICS) as [MetricKey, ...MetricKey[]]),
  /** The best single game, or the best average (of players with enough games). */
  by: z.enum(['game', 'average']),
  role: z.enum(PRIZE_ROLES).optional(),
}).strict();

const finalMvpRule = z.object({ kind: z.literal('final-mvp') }).strict();

/** The organizer names the winner. `how` says in their words how it is decided ("Losowanie na streamie"). */
const handRule = z.object({ kind: z.literal('hand'), how: z.string().trim().min(1).max(200) }).strict();

export const prizeRuleSchema = z.union([placeRule, statisticRule, finalMvpRule, handRule]);
export type PrizeRule = z.infer<typeof prizeRuleSchema>;
export type PlaceRule = z.infer<typeof placeRule>;
export type StatisticRule = z.infer<typeof statisticRule>;

/** The rule of a stored prize; null when there is none or it cannot be read. */
export function parsePrizeRule(stored: unknown): PrizeRule | null {
  const parsed = prizeRuleSchema.safeParse(stored);
  return parsed.success ? parsed.data : null;
}

// "1. miejsce", "2 miejsce", "Miejsca 3–4", "miejsca 5-8": how the old platform's organizers named a
// place, and nothing looser ("1. nagroda dla widza" is not a place).
const ONE_PLACE = /^(\d{1,3})\.?\s*miejsce$/i;
const PLACES = /^(?:(\d{1,3})\.?\s*[-–—]\s*(\d{1,3})\.?\s*(?:miejsce|miejsca)|miejsca\s*(\d{1,3})\.?\s*[-–—]\s*(\d{1,3})\.?)$/i;

/** The place a row from the old platform is for, read off its category; null when it names none. */
export function placeOfCategory(category: string): PlaceRule | null {
  const text = category.trim();
  const one = ONE_PLACE.exec(text);
  const many = PLACES.exec(text);
  const [from, to] = one ? [one[1], one[1]] : many ? [many[1] ?? many[3], many[2] ?? many[4]] : [];
  const parsed = placeRule.safeParse({ kind: 'place', from: Number(from), to: Number(to) });
  return parsed.success ? parsed.data : null;
}
