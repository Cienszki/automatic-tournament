'use client';

// A page of one quick game. The three games are the live ones, moved as they are until their new design is
// chosen (S17c): they are laid out for a computer, so a narrower page shows them smaller and moves sideways
// over the rest. They play on the whole season, which the browser fetches once the page is shown.

import * as Tooltip from '@radix-ui/react-tooltip';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, type ReactNode } from 'react';
import { ScaledStage } from '@/components/ui/ScaledStage';
import { useFrame } from '@/features/site/frame';
import { LabEmbedded } from '@/components/stats-lab/kit';
import type { Model } from '../../domain/derive';
import { useRoom } from '../kit/form';
import { useSeasonModel } from '../season-model';
import { useWords } from '../stats-context';
import { Dotadle } from './Dotadle';
import { HigherLower } from './HigherLower';
import { StatsNavCtx, type StatsNav } from './nav';
import { WhoIsIt } from './WhoIsIt';
import './games.css';

/**
 * The game's layout, at least `wide` pixels: a narrower page shows it smaller, never under seven tenths,
 * and moves sideways over the rest. `right`: what the visitor does stands on the right, so it opens there.
 */
function Sized({ wide, right, children }: { wide: number; right?: boolean; children: ReactNode }) {
  const [pane, room] = useRoom<HTMLDivElement>();
  const shrunk = room !== null && room.w < wide;
  const scale = shrunk ? Math.min(1, Math.max(0.7, room.w / wide)) : 1;
  const height = room ? Math.max(room.h / scale, shrunk ? 640 : 660) : 0;
  useEffect(() => { if (shrunk && right && pane.current) pane.current.scrollLeft = pane.current.scrollWidth; }, [shrunk, right, pane]);
  return (
    <div ref={pane} className="game">
      {room && (
        <div style={shrunk ? { width: wide * scale, height: height * scale } : undefined}>
          <div className="game-stage" style={{ width: shrunk ? wide : undefined, height, transform: shrunk ? `scale(${scale})` : undefined }}>
            <ScaledStage className="flex flex-col">{children}</ScaledStage>
          </div>
        </div>
      )}
    </div>
  );
}

function GameStage({ wide, right, children }: { wide: number; right?: boolean; children: (model: Model) => ReactNode }) {
  const t = useWords();
  const { href, go } = useFrame();
  const router = useRouter();
  const model = useSeasonModel();
  const nav = useMemo<StatsNav>(() => ({ view: '', go: (id) => go(href({ kind: 'stats-page', id })), back: () => router.back() }), [go, href, router]);
  if (model === 'failed') return <p className="game-note">{t('gameFailed')}</p>;
  return (
    <Sized wide={wide} right={right}>
      {!model ? <span className="game-wait" aria-busy /> : (
        <StatsNavCtx.Provider value={nav}>
          <LabEmbedded.Provider value>
            <Tooltip.Provider delayDuration={120} skipDelayDuration={60}><div className="game-body">{children(model)}</div></Tooltip.Provider>
          </LabEmbedded.Provider>
        </StatsNavCtx.Provider>
      )}
    </Sized>
  );
}

export const DotadlePage = () => <GameStage wide={900} right>{(model) => <Dotadle model={model} />}</GameStage>;
export const WhoIsItPage = () => <GameStage wide={760}>{(model) => <WhoIsIt model={model} />}</GameStage>;
export const HigherLowerPage = () => <GameStage wide={600}>{(model) => <HigherLower model={model} />}</GameStage>;
