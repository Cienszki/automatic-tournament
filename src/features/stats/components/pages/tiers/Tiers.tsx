'use client';

// Lista tierów ("Półki"): the best tier stands on the page, the others on open shelves. By the season's
// numbers or the visitor's own list, made by dragging, with how far the two agree; and as a picture.

import { Download, RotateCcw } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useFrame } from '@/features/site/frame';
import { TIERS, type Tier, type TiersView } from '../../../domain/views/tiers';
import { useStatistic, useWords, vars } from '../../stats-context';
import { useChoice } from '../../use-choice';
import { roleKey, ROLES } from '../../kit/Fan';
import { Slim, StatsPage, Wide } from '../../kit/form';
import { Face, Fit, HeroWide, Muted, percent, Stand, Words } from '../../kit/parts';
import { useDrag, useItems, useOwnList, type Item, type Kind } from './list';
import { Picture } from './Picture';
import './tiers.css';

/** The most of the best tier that stand as whole heroes: on a computer, on a phone. */
const [STAND, STAND_SLIM] = [9, 4];

export function Tiers({ view }: { view: TiersView }) {
  const t = useWords();
  const s = useStatistic();
  const { data } = useFrame();
  const [kind, setKind] = useChoice<Kind>('kind', 'heroes', (v) => v === 'players');
  const [list, setList] = useChoice<'data' | 'mine'>('list', 'data', (v) => v === 'mine');
  const [role, setRole] = useChoice<string>('position', '', (v) => ROLES.some((r) => roleKey(r) === v));
  const [busy, setBusy] = useState(false);
  const own = list === 'mine';
  const only = kind === 'players' ? ROLES.find((r) => roleKey(r) === role) ?? '' : '';
  const items = useItems(view, kind, only);
  const [moved, keep] = useOwnList(view.season, kind, only);
  const { drag, grip } = useDrag(own, items, moved, keep);
  const tierOf = (it: Item) => (own ? moved[it.id] ?? it.tier : it.tier);
  const rows = TIERS.map((tier) => ({ tier, items: items.filter((it) => tierOf(it) === tier) }));
  const agree = items.length ? items.filter((it) => (moved[it.id] ?? it.tier) === it.tier).length / items.length : 1;
  const roles = [['', t('everyone')], ...ROLES.map((r) => [roleKey(r) as string, s(`role.${roleKey(r)}`)] as const)] as const;
  const dragged = drag && items.find((it) => it.id === drag.id);

  /** Everything a thing on a shelf shares: its note, its grip, and where the numbers put it when it was moved. */
  const thing = (it: Item) => {
    const was = tierOf(it) === it.tier ? null : it.tier;
    return { grip: grip(it), was, tip: drag ? {} : { 'data-tip-title': it.name, 'data-tip': was ? t('tiers.moved', { note: it.note, tier: was }) : it.note } };
  };
  const shelf = (list: readonly Item[]) => (
    <span className="tier-small" data-faces={kind === 'players' ? '' : undefined} style={vars(Object.fromEntries([1, 2, 3, 4, 5].map((k) => [`--r${k}`, Math.max(1, Math.ceil(list.length / k))])))}>
      {list.map((it) => { const x = thing(it); return <span key={it.id} className="tier-thing" {...x.tip}><span {...x.grip}>{it.person ? <Face person={it.person} size="var(--h)" /> : <HeroWide hero={it.hero} width="calc(var(--h) * 1.78)" />}</span>{x.was && <b className="tier-was">{x.was}</b>}</span>; })}
    </span>
  );
  const standing = (list: readonly Item[]) => (
    <div className="tier-stand">
      {list.map((it, i) => {
        const x = thing(it);
        return (
          <span key={it.id} className="tier-man" {...x.tip}>
            <span {...x.grip}>
              <span className="relative block"><Stand hero={it.hero} h="calc(var(--stage) - 40px)" wide={1.25} i={i} />{x.was && <b className="tier-was">{x.was}</b>}</span>
              <span className="tier-name">{it.person && <span className="tier-face"><Face person={it.person} size={28} /></span>}<span className={`min-w-0 flex-1 ${it.person ? '' : 'text-center'}`}><Fit text={it.name} max={17} min={8} /></span></span>
            </span>
          </span>
        );
      })}
    </div>
  );
  const letter = (tier: Tier) => <b className="tier-letter font-logik-extended-bold" data-tip-title={t('tiers.tier', { tier })} data-tip={t(`tiers.means.${tier}`)}>{tier}</b>;
  const lit = (tier: Tier) => (drag?.over === tier ? '' : undefined);
  const best = rows[0].items;
  return (
    <StatsPage className="tiers" style={{ '--stage-k': own ? 0.34 : 0.4 } as CSSProperties}>
      <div className="tier-head">
        <Words label={t('lab.kinds')} items={(['heroes', 'players'] as const).map((k) => [k, t(`lab.kind.${k}`)] as const)} on={kind} pick={setKind} />
        <Words label={t('tiers.whose')} items={[['data', t('tiers.data')], ['mine', t('tiers.mine')]] as const} on={list} pick={setList} />
        {kind === 'players' && <Words label={t('positions')} items={roles} on={role} pick={setRole} />}
        <span className="tier-tools">
          {own && <Muted><b className="tier-agree">{percent(agree)}</b> {t('tiers.agree')}</Muted>}
          {own && Object.keys(moved).length > 0 && <button type="button" className="stat-quiet tier-tool" onClick={() => keep({})}><RotateCcw aria-hidden />{t('tiers.again')}</button>}
          <button type="button" className="stat-quiet tier-tool" disabled={busy} onClick={() => setBusy(true)}><Download aria-hidden />{t(busy ? 'tiers.saving' : 'tiers.download')}</button>
        </span>
      </div>
      <div className="select-none">
        <div data-tier="S" data-lit={lit('S')} className="tier-best">
          {letter('S')}
          <Wide>{best.length > 0 && best.length <= STAND ? standing(best) : <div className="tier-crowd">{shelf(best)}</div>}</Wide>
          <Slim>{best.length > 0 && best.length <= STAND_SLIM ? standing(best) : <div className="tier-crowd">{shelf(best)}</div>}</Slim>
        </div>
        {rows.slice(1).map((r) => <div key={r.tier} data-tier={r.tier} data-lit={lit(r.tier)} className="tier-shelf">{letter(r.tier)}{shelf(r.items)}</div>)}
      </div>
      {busy && <Picture rows={rows} kind={kind} title={t(own ? 'tiers.myList' : 'page.tiers')} sub={[data.name, kind === 'heroes' ? t('tiers.heroes') : only ? s(`role.${roleKey(only)}`).toLowerCase() : t('tiers.players')].join(', ')}
        file={`tierlista-${data.base.split('/').pop() || 'turniej'}-${kind}${only ? `-${roleKey(only).replace('_', '-')}` : ''}.png`} site="dota2inhouse.pl" onDone={() => setBusy(false)} />}
      {dragged && drag && createPortal(<div className="tier-ghost" style={{ left: drag.x, top: drag.y }}>{dragged.person ? <Face person={dragged.person} size={76} /> : <HeroWide hero={dragged.hero} width={124} />}</div>, document.querySelector('.site') ?? document.body)}
    </StatsPage>
  );
}
