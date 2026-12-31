'use client';

// The cheat sheet: a team's order to put right, and the text for the team's Discord, for both ways the
// draft can start.

import { Check, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { heroName } from '@/features/stats';
import { useRoom, Words } from '@/features/stats/view';
import { roleLabel } from '@/lib/draft-prep/engine';
import { sheetLines, sheetText, sheetView } from '../domain/sheet';
import { OrderEdit } from './OrderEdit';
import { RoleGlyph, usePrepWords } from './pieces';
import { usePrep, type SideKey } from './prep-state';

function useSheet(): string[] | null {
  const t = usePrepWords();
  const { input, them, match } = usePrep();
  return useMemo(() => input && sheetLines({ input, rival: them.team.name, when: match?.when ?? null, bestOf: match?.bestOf ?? null, word: (key) => t(`sheet.line.${key}`), hero: heroName }), [input, them.team.name, match, t]);
}

const COPIED_MS = 2000;
export function SheetText() {
  const t = usePrepWords();
  const lines = useSheet();
  const [done, setDone] = useState(false);
  if (!lines) return null;
  const copy = () => { navigator.clipboard?.writeText(sheetText(lines)).then(() => { setDone(true); window.setTimeout(() => setDone(false), COPIED_MS); }).catch(() => {}); };
  return (
    <div className="pp-sheet">
      <div>{sheetView(lines).map((line, k) => (
        <p key={k} data-bold={line.bold ? '' : undefined}>{line.parts.map((x, j) => (typeof x === 'string' ? x : <span key={j} className="pp-sheet-role"><RoleGlyph role={x.role} named={x.short} />{!x.short && roleLabel(x.role)}</span>))}</p>
      ))}</div>
      <button type="button" className="stat-button" onClick={copy}>{done ? <Check aria-hidden /> : <Copy aria-hidden />}{t(done ? 'sheet.copied' : 'sheet.copy')}</button>
    </div>
  );
}

/** Which of the two teams a step shows. */
export interface Shown { side: SideKey; pick: (side: SideKey) => void }
export function SidePick({ side, pick, className = '' }: Shown & { className?: string }) {
  const { us, them } = usePrep();
  return <Words className={className} items={[['them', them.team.name], ['us', us.team.name]]} on={side} pick={pick} />;
}

export function SheetView(shown: Shown) {
  const prep = usePrep();
  const [box, room] = useRoom<HTMLDivElement>();
  return (
    <div className="pp-sheet-view">
      <div className="min-w-0 h-full flex flex-col"><SidePick {...shown} className="h-[40px]" /><div ref={box} className="flex-1 min-h-0">{room && <OrderEdit side={prep[shown.side]} h={room.h} n={room.w < 700 ? 4 : 5} />}</div></div>
      <SheetText />
    </div>
  );
}
