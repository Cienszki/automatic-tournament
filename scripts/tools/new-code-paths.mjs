// The new platform's files inside the old src/app folder, in one place for the three tools that need
// them: the ratchet (scripts/tools/ratchet.mjs) leaves them out of the old folder's counts, and the
// lint (eslint.config.mjs, scripts/tools/eslint/boundaries.mjs) applies the new code's rules to them.
// Each entry is a folder (everything under it) or a file. A page that WP-09 or WP-10 moves out of
// src/app/[tournamentSlug]/(legacy) goes into `(site)`, which is listed whole (WP-09b).

export const NEW_INSIDE_OLD = [
  'src/app/api/v1',
  'src/app/api/platform',
  'src/app/[tournamentSlug]/layout.tsx',
  'src/app/[tournamentSlug]/load-shell.ts',
  'src/app/[tournamentSlug]/load-shell.test.ts',
  'src/app/[tournamentSlug]/opengraph-image.tsx',
  'src/app/[tournamentSlug]/_parity',
  'src/app/[tournamentSlug]/(site)',
  'src/app/prototype/navigation',
];

/** True for a repository-relative path (forward slashes) that is one of them or under one. */
export const isNewInsideOldPath = (rel) => NEW_INSIDE_OLD.some((entry) => rel === entry || rel.startsWith(`${entry}/`));

/**
 * The same as ESLint globs. A bracket is a character class in a glob, so `[tournamentSlug]` is
 * written `[[]tournamentSlug[]]` to match the folder's real name.
 */
export const newInsideOldGlobs = () => NEW_INSIDE_OLD.flatMap((entry) => {
  const literal = [...entry].map((c) => (c === '[' ? '[[]' : c === ']' ? '[]]' : c)).join('');
  return /\.[a-z]+$/.test(entry) ? [literal] : [`${literal}/**`];
});
