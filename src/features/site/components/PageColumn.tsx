// The centred page column of the pages that carry folder tabs (Terminarz, Tabela, Statystyki;
// NAVIGATION.md section 2): at most 1440 px wide before the large-window zoom, its tabs at its top
// left. A section's layout wraps its pages in it and names its tabs; the layout stays mounted while
// the visitor moves between its tabs, so the band never re-mounts. Server component.

import type { ReactNode } from 'react';
import type { Place } from '../domain/places';
import type { TabRow } from './frame-context';
import { FolderTabs } from './FolderTabs';

/** `at`: the place these tabs stand at when the address is not one of theirs (a match's step). */
export function PageColumn({ tabs, at, children }: { tabs?: TabRow[] | null; at?: Place; children: ReactNode }) {
  return (
    <div className="site-col" data-band={tabs?.length ? tabs.length : undefined}>
      {tabs && tabs.length > 0 && <FolderTabs rows={tabs} at={at} />}
      <div className="site-col-page">{children}</div>
    </div>
  );
}
