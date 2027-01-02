'use client';

// What every page of Statystyki needs and is the same on all of them: the season's people, teams and
// heroes by id, and how wide the tournament's letters are. A browser gets it once a visit (WP-11):
//
//   - with the first page: in its HTML, as a JSON element beside the page, so names are there before any
//     script and the page hydrates to the same thing;
//   - on a move from another place: from its own address, once; the address has the content's version, so
//     the browser keeps it for good;
//   - on every move after that: from memory.
//
// When it does not come after two tries, the visitor reads that (SectionMissing.tsx), and nothing asks again by
// itself: React renders again whenever what it waited for ends, and a try for each render would never stop.
//
// Given as a prop of the layout it came again with every page of the section, because Next sends a static
// page's payload whole, layouts included. The layout's payload has only the version and the address; on
// the server the data itself waits on a shelf (section-shelf.ts) that the page's render reads.

import { useState, type ReactNode } from 'react';
import type { StatsDirectory } from '../domain/views/directory';
import { fromShelf } from '../section-shelf';
import type { Rulers } from './stats-context';

export interface SectionData { directory: StatsDirectory; rulers: Rulers }
export interface SectionSource { /** The content's version. */ version: string; href: string }

const here = new Map<string, SectionData>();
const coming = new Map<string, Promise<void>>();
/** Versions that two tries did not bring. */
const failed = new Set<string>();
const idOf = (version: string) => `stats-section-${version}`;

/** Asks for it, at most twice; ends when the data is here or given up. */
function fetchOnce({ version, href }: SectionSource): Promise<void> {
  const ask = async () => {
    const r = await fetch(href);
    if (!r.ok) throw new Error(`Statystyki: HTTP ${r.status}`);
    here.set(version, await r.json() as SectionData);
  };
  const asked = coming.get(version) ?? ask().catch(ask).catch(() => { failed.add(version); }).finally(() => coming.delete(version));
  coming.set(version, asked);
  return asked;
}

/** The visitor leaves the message, so their next move here may ask anew. */
export const forgetFailure = (version: string): void => { failed.delete(version); };

/** The data as text when it is, or belongs, in the page's HTML; null on a page the visitor moved to. */
function textOf(version: string): string | null {
  if (typeof window !== 'undefined') return document.getElementById(idOf(version))?.textContent ?? null;
  const text = fromShelf(version);
  // Better no page than one without names, which would then be kept for everyone.
  if (text === null) throw new Error('Statystyki: the section’s data is not on the shelf');
  return text;
}

export interface SectionHere { data: SectionData; /** Goes into the page beside what uses the data. */ element: ReactNode }

/** The section's data, or null when it does not come. While it is on its way the move waits: the page under it stays on the screen. */
export function useSectionData(source: SectionSource): SectionHere | null {
  const { version } = source;
  const [first] = useState(() => ({ version, text: textOf(version) }));
  let data = here.get(version);
  if (!data && first.text !== null && first.version === version) {
    data = JSON.parse(first.text) as SectionData;
    if (typeof window !== 'undefined') here.set(version, data);
  }
  if (!data && failed.has(version)) return null;
  // React waits for what a component throws, and renders it again then.
  if (!data) throw fetchOnce(source);
  return {
    data,
    element: first.text === null ? null
      : <script type="application/json" id={idOf(first.version)} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: first.text }} />,
  };
}
