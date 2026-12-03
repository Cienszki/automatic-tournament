'use client';

// The card game's match screen (src/features/cards) against the computer, in its own chunk.

import React, { useState } from 'react';
import { FitStage } from '@/features/cards/components/match/FitStage';
import { MatchScreen } from '@/features/cards/components/match/MatchScreen';
import type { Level } from '@/features/cards/domain/v2/ai/levels';
import { DEFAULT_RULES } from '@/features/cards/domain/v2/rules';
import type { GCard } from '@/lib/card-lab/cards';

export default function CardGame({ decks, pool, level, onExit }: { decks: [GCard[], GCard[]]; pool: GCard[]; level: Level; onExit: () => void }) {
  const [n, setN] = useState(0);
  const again = () => setN((x) => x + 1);
  return <FitStage><MatchScreen key={n} seed={11 + n} cast={{ decks, pool, level, rules: DEFAULT_RULES }} jump={null} onRematch={again} onNew={again} onExit={onExit} /></FitStage>;
}
