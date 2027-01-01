'use client';

// Przygotowanie do meczu, "Pasy" (NAVIGATION.md section 15): five steps from the rival's players to the
// text for Discord, with the draft under every one of them. The teams, the line-ups and the steps are in
// the page's HTML; heroes and numbers come with the season's games.

import { Slim, StatsPage, useChoice, Wide } from '@/features/stats/view';
import type { PrepTeam } from '../domain/context';
import { DraftView } from './Draft';
import { TheirDrafts } from './Drafts';
import { Head, isStep, StartPick, Way, type Step } from './Head';
import { Help, useHelp } from './Help';
import { Phone } from './Phone';
import { usePrepWords } from './pieces';
import { PlanColumns } from './Plan';
import { PrepProvider, usePrep, type SideKey } from './prep-state';
import { SheetView, SidePick, type Shown } from './Sheet';
import { Stripes } from './Stripes';
import { Foot } from './Strip';
import './prep.css';

const isSide = (v: string): v is SideKey => v === 'us' || v === 'them';

function Body({ step, shown }: { step: Step; shown: Shown }) {
  const prep = usePrep();
  switch (step) {
    case 'players': return <Stripes key={shown.side} side={prep[shown.side]} />;
    case 'drafts': return <div className="h-full pt-3"><TheirDrafts /></div>;
    case 'plan': return <PlanColumns />;
    case 'draft': return <DraftView />;
    case 'sheet': return <SheetView {...shown} />;
  }
}

function Tool() {
  const t = usePrepWords();
  const { failed, ready } = usePrep();
  const [step, setStep] = useChoice<Step>('step', 'players', isStep);
  const [side, setSide] = useChoice<SideKey>('side', 'them', isSide);
  const help = useHelp();
  const shown: Shown = { side, pick: setSide };
  const trouble = failed && <p role="status" className="pp-bad">{t(failed === 'season' ? 'failedSeason' : 'failedMeta')}</p>;
  return (
    <StatsPage className="pp pp-colors">
      <Wide>
        <Head help={help.show} />
        <Way at={step} go={setStep}>
          {step === 'players' && <SidePick {...shown} className="!flex-nowrap" />}
          {(step === 'plan' || step === 'draft') && <StartPick />}
        </Way>
        {trouble}
        <div className="pp-body" aria-busy={!ready && !failed}><Body step={step} shown={shown} /></div>
        <Foot inDraft={step === 'draft'} toDraft={() => setStep('draft')} />
        {help.open && <Help close={help.hide} />}
      </Wide>
      <Slim>{trouble}<Phone step={step} go={setStep} /></Slim>
    </StatsPage>
  );
}

export const Prep = ({ us, them }: { us: PrepTeam; them: PrepTeam }) => <PrepProvider us={us} them={them}><Tool /></PrepProvider>;
