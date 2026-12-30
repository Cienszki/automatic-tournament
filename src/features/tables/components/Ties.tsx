'use client';

// Why teams level on points stand in this order: beside such a team's points, a note with every
// tie-break rule that was used and what it gave each of them. On hover, on the keyboard's focus and
// on a tap. The points are a button drawn by the server (`TiedPoints`); one note serves the page.

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { TeamLogo } from '@/ui/TeamLogo';

export interface TieRow { id: string; name: string; tag: string | null; logoUrl: string | null; values: string[]; /** The column that put the team above the next one. */ by: number | null }
export interface Tie { rules: string[]; /** What the rules nobody knows by their name count. */ means: { rule: string; text: string }[]; rows: TieRow[] }

/** The points of a team level with others: `tie` is the note's place in the list, `team` whose row it is. */
export const TiedPoints = ({ tie, team, label, children }: { tie: number; team: string; label: string; children: ReactNode }) => (
  <button type="button" className="st-tied" data-tie={tie} data-of={team} aria-label={label}>{children}</button>
);

const DELAY = 110;
const EDGE = 8;
const buttonOf = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>('.st-tied') : null);

/** The button whose note is open. */
function useOpen(root: React.RefObject<HTMLDivElement | null>): HTMLElement | null {
  const [at, setAt] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let timer = 0;
    const open = (on: HTMLElement | null, wait = 0) => { window.clearTimeout(timer); timer = window.setTimeout(() => setAt(on), on ? wait : 0); };
    const stop = new AbortController();
    const on = { signal: stop.signal };
    el.addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch') open(buttonOf(e.target), DELAY); }, on);
    el.addEventListener('pointerleave', () => open(null), on);
    el.addEventListener('focusin', (e) => open(buttonOf(e.target)), on);
    el.addEventListener('focusout', () => open(null), on);
    window.addEventListener('scroll', () => open(null), { ...on, capture: true });
    return () => { window.clearTimeout(timer); stop.abort(); };
  }, [root]);
  // Escape closes the note and nothing else.
  useEffect(() => {
    if (!at) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setAt(null); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [at]);
  return at;
}

function Note({ tie, own }: { tie: Tie; own: string | undefined }) {
  return (
    <>
    <table>
      <thead><tr><td colSpan={2} />{tie.rules.map((r) => <th key={r} scope="col">{r}</th>)}</tr></thead>
      <tbody>
        {tie.rows.map((r) => (
          <tr key={r.id} data-own={r.id === own ? '' : undefined}>
            <td><span className="st-note-crest"><TeamLogo team={r} /></span></td>
            <th scope="row"><span>{r.name}</span></th>
            {r.values.map((v, k) => <td key={k} data-by={r.by === k ? '' : undefined}>{v}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
    {tie.means.map((x) => <p key={x.rule}><b>{x.rule}:</b> {x.text}</p>)}
    </>
  );
}

export function Ties({ ties, children }: { ties: readonly Tie[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const at = useOpen(root);
  const id = useId();
  // Under the points, or over them near the window's bottom; never past a side.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !at) return;
    const of = at.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const zoom = parseFloat(getComputedStyle(el).zoom) || 1;
    const below = of.bottom + EDGE + r.height < window.innerHeight - EDGE;
    el.style.left = `${Math.max(EDGE, Math.min(window.innerWidth - r.width - EDGE, of.left + of.width / 2 - r.width / 2)) / zoom}px`;
    el.style.top = `${(below ? of.bottom + EDGE : of.top - EDGE - r.height) / zoom}px`;
    el.style.visibility = 'visible';
    at.setAttribute('aria-describedby', id);
    return () => at.removeAttribute('aria-describedby');
  }, [at, id]);
  const tie = at?.isConnected ? ties[Number(at.dataset.tie)] : undefined;
  const home = at?.closest('.site');
  return (
    <div ref={root}>
      {children}
      {tie && home && createPortal(<div ref={box} role="tooltip" id={id} className="st-note" style={{ visibility: 'hidden' }}><Note tie={tie} own={at?.dataset.of} /></div>, home)}
    </div>
  );
}
