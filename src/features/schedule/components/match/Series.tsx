'use client';

// The row of a match's games: columns side by side, or, where the style sheet finds no room for them,
// tabs with one column open. The columns themselves come from the server.

import { useState, type CSSProperties, type ReactNode } from 'react';

export function Series({ label, games }: { label: string; games: { id: string; name: string; result: ReactNode; column: ReactNode }[] }) {
  const [open, setOpen] = useState(0);
  const on = Math.min(open, games.length - 1);
  return (
    <div className="mx-series" data-n={games.length} style={{ '--n': games.length } as CSSProperties}>
      {games.length > 1 && (
        <div className="mx-tabs" role="group" aria-label={label}>
          {games.map((g, i) => (
            <button key={g.id} type="button" aria-pressed={i === on} onClick={() => setOpen(i)} className="mx-tab">
              <span className="mx-tab-name">{g.name}</span><span className="mx-tab-kills">{g.result}</span>
            </button>
          ))}
        </div>
      )}
      <div className="mx-games">{games.map((g, i) => <section key={g.id} className="mx-game" data-on={i === on ? '' : undefined} aria-label={g.name}>{g.column}</section>)}</div>
    </div>
  );
}
