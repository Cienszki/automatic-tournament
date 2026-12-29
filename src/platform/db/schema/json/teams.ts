// `teams.crest`: a team's colour and how its logo is drawn, worked out once from the logo's pixels
// (src/features/teams/domain/crest.ts).

import { z } from 'zod';

const range = z.tuple([z.number(), z.number()]);

export const teamCrestSchema = z.object({
  /** The logo these values describe. When `logo_url` is another one, they are out of date. */
  logo: z.string().min(1),
  /** Width divided by height. */
  ratio: z.number().positive(),
  /** The team's one colour, as CSS. Absent for a grey logo. */
  color: z.string().regex(/^hsl\(\d{1,3} \d{1,3}% \d{1,3}%\)$/).optional(),
  /** The even colour a drawn logo stands on; '' when it is see-through. Absent: a photo or a flag. */
  background: z.string().regex(/^(#[0-9a-f]{6})?$/).optional(),
  /** How far the drawing reaches, in widths of the logo: between two lines leaning 16 degrees… */
  x: range.optional(),
  /** …and from top to bottom. */
  y: range.optional(),
  /** Only without a background: whether the logo is a flag, a few even areas, rather than a photo. */
  flag: z.boolean().optional(),
}).strict();

export type TeamCrest = z.infer<typeof teamCrestSchema>;
