'use client';

// Statystyki without what its pages share, when that did not come after two tries: the phone is offline, the
// server fails, or the tournament was withdrawn since the page under it was made. Shown in the page's place
// rather than thrown: the frame's own boundary would stay on the screen on every later move. Loading the
// address whole is the better second chance, because a page's HTML has the data in it.

import { useEffect } from 'react';
import { CHAMFER_CLIP } from '@/components/ui/chamfer';
import { forgetFailure } from './section-data';
import { useWords } from './stats-context';
import './nothing-yet.css';

export function SectionMissing({ version }: { version: string }) {
  const t = useWords();
  useEffect(() => () => forgetFailure(version), [version]);
  return (
    <div className="site-nothing">
      <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold">{t('missing.title')}</h1>
      <div className="stat-doors stat-missing">
        <button type="button" onClick={() => window.location.reload()} className="stat-door stat-door-main font-logik-extended-bold" style={{ clipPath: CHAMFER_CLIP }}>{t('missing.again')}</button>
      </div>
    </div>
  );
}
