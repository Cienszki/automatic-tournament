'use client';

// The three quick games as the old hub and the prototype show them: the games themselves live in
// src/features/stats/components/games.

import { LabView, WithModel } from '@/components/stats-lab/kit';
import { Dotadle } from '@/features/stats/components/games/Dotadle';
import { HigherLower } from '@/features/stats/components/games/HigherLower';
import { WhoIsIt } from '@/features/stats/components/games/WhoIsIt';

const view = (Game: typeof Dotadle) => function GameView() {
  return <LabView><WithModel>{(model) => <Game model={model} />}</WithModel></LabView>;
};

export const DotadleView = view(Dotadle);
export const HigherLowerView = view(HigherLower);
export const WhoIsItView = view(WhoIsIt);
