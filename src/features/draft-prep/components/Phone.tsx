'use client';

// On a phone: who they are and the cheat sheet, to read on the go; the draft needs a computer.

import { Face, Words } from '@/features/stats/view';
import { gamesWith } from '../domain/advice';
import { topHeroes } from '../domain/sheet';
import { useOrder, usePastDrafts } from './advice-hooks';
import { Tally } from './Drafts';
import { MatchInfo, TeamButton, type Step } from './Head';
import { DataDot, HeroPic, HeroWord, Nick, RoleGlyph, usePrepWords } from './pieces';
import { usePrep, usePrepSeason } from './prep-state';
import { SheetText } from './Sheet';
import { useFacts } from './Stripes';

function Rival({ i, turn }: { i: number; turn: number | null }) {
  const t = usePrepWords();
  const { them, ready } = usePrep();
  const facts = useFacts()(them, i);
  const [slot, pm] = [them.line[i], them.players[i]];
  return (
    <div className="pp-rival">
      <div className="flex items-center gap-3">
        <Face person={slot} size={44} />
        <span className="flex-1 min-w-0"><Nick slot={slot} max={18} style={{ color: 'var(--ink)' }} /><span className="flex items-center gap-2 text-[13px] stat-muted"><RoleGlyph role={slot.role} />{[facts.origin, facts.games].filter(Boolean).join(', ')}{ready && <DataDot pm={pm} />}</span></span>
        {turn !== null && <span className="text-right text-[13px] stat-muted">{t('player.pick', { n: turn })}</span>}
      </div>
      <div className="pp-rival-heroes">{ready && topHeroes(pm, 5).map((hero) => { const { games } = gamesWith(pm, hero); return <span key={hero} className="min-w-0"><HeroPic hero={hero} /><HeroWord hero={hero} max={12} /><span className="block text-[12px] stat-muted">{games ? t('hero.games', { n: games }) : t('hero.inMeta')}</span></span>; })}</div>
    </div>
  );
}

function Rivals() {
  const { them } = usePrep();
  const { list } = useOrder('them');
  // Before the games are here: the roster's own order.
  const order = list.length ? list.map((o) => ({ i: them.line.findIndex((s) => s.key === o.pm.p.key), turn: o.k + 1 })) : them.line.map((_, i) => ({ i, turn: null }));
  return <>{order.filter((x) => x.i >= 0).map(({ i, turn }) => <Rival key={them.line[i].key} i={i} turn={turn} />)}</>;
}

function Drafts() {
  const t = usePrepWords();
  const past = usePastDrafts();
  if (!past) return null;
  if (!past.drafts.length) return <p className="stat-muted">{t('drafts.nonePhone')}</p>;
  return <div className="flex flex-col gap-5"><Tally title={t('drafts.bans')} heroes={past.bans.slice(0, 5)} width={62} /><Tally title={t('drafts.picks')} heroes={past.picks.slice(0, 5)} width={62} /><Tally title={t('drafts.first')} heroes={past.first} width={62} /></div>;
}

const VIEWS = ['players', 'drafts', 'sheet'] as const;
type View = (typeof VIEWS)[number];

/** `step`: the computer's, in the address; what only a computer has opens the rivals. */
export function Phone({ step, go }: { step: Step; go: (step: Step) => void }) {
  const t = usePrepWords();
  const { signedIn } = usePrepSeason();
  const view: View = VIEWS.find((v) => v === step) ?? 'players';
  return (
    <div>
      <div className="flex items-center gap-3"><TeamButton side="us" slim /><span className="stat-muted">{t('versus')}</span><TeamButton side="them" slim /></div>
      <MatchInfo className="mt-2" />
      <Words<View> className="pp-views my-3 !gap-x-7" items={[['players', t('rivals')], ['drafts', t('draftsPhone')], ['sheet', t('steps.sheet')]]} on={view} pick={go} />
      {view === 'players' && <Rivals />}
      {view === 'drafts' && <Drafts />}
      {view === 'sheet' && <SheetText />}
      <p className="mt-5 text-[13px] stat-muted">{t('phoneNote')}</p>
      {!signedIn && <p className="mt-1 text-[13px] stat-muted">{t('signInPhone')}</p>}
    </div>
  );
}
