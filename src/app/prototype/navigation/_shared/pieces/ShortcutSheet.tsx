'use client';

// The "?" sheet: the shortcuts a design has registered. Nothing when it has none.

import { useEffect, useRef } from 'react';
import { useShortcutSheet } from '../nav';
import { t } from '../text';

const KEY: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc', Enter: 'Enter', ' ': 'Spacja' };
const keyText = (k: string) => KEY[k] ?? k.toUpperCase();

export function ShortcutSheet() {
  const { list, open, setOpen } = useShortcutSheet();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  const shown = [...list.filter((s) => !s.hidden), { keys: '?', label: t('shortcuts.help') }];
  return (
    <dialog ref={ref} onClose={() => setOpen(false)} onClick={(e) => { if (e.target === ref.current) setOpen(false); }} onKeyDown={(e) => e.stopPropagation()}
      className="m-auto w-[min(92vw,26rem)] max-h-[80dvh] overflow-y-auto p-6 backdrop:bg-black/60" style={{ background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line)' }}>
      <h2 className="font-logik-extended-bold text-lg uppercase mb-3" style={{ color: 'var(--ink-title)' }}>{t('shortcuts.title')}</h2>
      <ul>
        {shown.map((s) => (
          <li key={s.keys} className="flex items-center justify-between gap-4 py-2 text-sm" style={{ borderTop: '1px solid var(--line)' }}>
            <span>{s.label}</span>
            <span className="flex gap-1 shrink-0">{s.keys.split(' ').map((k, i) => <kbd key={i} className="px-2 py-0.5 text-xs font-mono" style={{ border: '1px solid var(--line-strong)' }}>{keyText(k || ' ')}</kbd>)}</span>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
