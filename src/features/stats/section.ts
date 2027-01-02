// The server's side of what Statystyki's pages share (components/section-data.tsx): its version, its
// address, and its text for the page's HTML.

import 'server-only';
import { createHash } from 'node:crypto';
import type { SectionData, SectionSource } from './components/section-data';
import { toShelf } from './section-shelf';

export const sectionVersion = (data: SectionData): string => createHash('sha256').update(JSON.stringify(data)).digest('base64url').slice(0, 16);

/** For the layout: what its client part gets as a prop, with the data itself ready for this render. */
export function shareSection(slug: string, data: SectionData): SectionSource {
  const version = sectionVersion(data);
  // `<` written as an escape: a name may hold `</script>`.
  toShelf(version, JSON.stringify(data).replace(/</g, '\\u003c'));
  return { version, href: `/api/v1/stats/section?tournament=${encodeURIComponent(slug)}&v=${version}` };
}
