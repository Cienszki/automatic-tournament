import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { FlatCompat } from '@eslint/eslintrc';
import { boundariesPlugin, boundaryRules } from './scripts/tools/eslint/boundaries.mjs';
import { newInsideOldGlobs } from './scripts/tools/new-code-paths.mjs';

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

// The new platform's folders (ADR-14). Old code (src/lib, src/components, src/server, the old pages)
// is exempt from the stricter rules below and only shrinks; the ratchet (scripts/tools/ratchet.mjs)
// keeps its counts from growing.
const NEW_CODE = ['src/features/**', 'src/platform/**', 'src/ui/**', ...newInsideOldGlobs()];
const KERNEL_AND_FEATURES = ['src/features/**', 'src/platform/**'];
const TESTS = ['**/*.test.ts', '**/*.test.tsx'];

export default [
  { ignores: ['_archive/**', '.next/**', 'node_modules/**', 'bot-worker/**', 'scripts/**', 'server/**', 'public/**'] },
  { files: ['**/*.{js,jsx,mjs,ts,tsx}'] },
  ...compat.extends('next/core-web-vitals'),
  // Registers the plugin so existing eslint-disable comments that name its rules resolve, and for
  // `no-explicit-any` in the new folders below.
  ...compat.config({ plugins: ['@typescript-eslint'] }),
  {
    rules: {
      // Polish UI copy is full of quotes; React renders them correctly.
      'react/no-unescaped-entities': 'off',
    },
  },

  // Module boundaries (scripts/tools/eslint/boundaries.mjs). Each rule decides from the importing
  // file's path which files it applies to, so they are switched on for all of src.
  {
    files: ['src/**/*.{js,jsx,mjs,ts,tsx}'],
    plugins: { boundaries: boundariesPlugin },
    rules: boundaryRules,
  },

  // CONVENTIONS.md section 12, in the new folders.
  {
    files: NEW_CODE,
    rules: {
      // Logs go through platform/log, whose writer is the one place that prints.
      'no-console': 'error',
      // Writes are commands (defineCommand), never server actions (ADR-07).
      'no-restricted-syntax': ['error', {
        selector: "ExpressionStatement[directive='use server']",
        message: "No server actions in new code: every write is a command made with defineCommand (ADR-07).",
      }],
    },
  },
  {
    files: ['src/platform/log/logger.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    files: KERNEL_AND_FEATURES,
    rules: {
      'max-lines': ['error', { max: 400 }],
      'max-lines-per-function': ['error', { max: 80 }],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // A test's describe block is a list of cases, not a function to split.
    files: TESTS,
    rules: { 'max-lines-per-function': 'off' },
  },
];
