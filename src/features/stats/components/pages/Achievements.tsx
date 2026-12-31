'use client';

// Osiągnięcia ("Gablota"): the medals scattered and floating, the rarer the larger, each with the face of
// its first holder; the chosen one opened beside.

import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import { topTier, type AchievementsView, type Cabinet, type Medal } from '../../domain/views/achievements';
import { useStatistic, useStats, useWords, vars } from '../stats-context';
import { useChoice } from '../use-choice';
import { Slim, StatsPage, useFormOf, Wide } from '../kit/form';
import { Face, Fit, Muted, Stand } from '../kit/parts';
import { Rows } from '../kit/Rows';
import './achievements.css';

const metal = (tier: number) => `var(--metal-${tier})`;
const show = (v: number) => (v >= 10000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)));

export function Achievements({ view }: { view: AchievementsView }) {
  const [id, setId] = useChoice('achievement', view.first, (v) => view.medals.some((m) => m.id === v));
  const open = view.medals.find((m) => m.id === id) ?? view.medals[0];
  return (
    <StatsPage>
      <div className="medals">
        <Wide><Scattered medals={view.medals} cabinet={view.wide} on={open.id} pick={setId} hover /></Wide>
        <Detail key={open.id} medal={open} />
        <Slim><Scattered medals={view.medals} cabinet={view.slim} on={open.id} pick={setId} /></Slim>
      </div>
    </StatsPage>
  );
}

function Scattered({ medals, cabinet, on, pick, hover }: { medals: Medal[]; cabinet: Cabinet; on: string; pick: (id: string) => void; hover?: boolean }) {
  const s = useStatistic();
  const { person } = useStats();
  return (
    <ul className="medals-all" style={vars({ '--w': cabinet.w, '--h': cabinet.h })}>
      {medals.map((m, i) => {
        const { x, y, r } = cabinet.spots[i];
        const best = m.holders[0];
        const chosen = m.id === on;
        return (
          <li key={m.id} className="medal st-pop" style={vars({ '--x': x, '--y': y, '--r': r, '--i': i / 2 })}>
            <button type="button" aria-pressed={chosen} onClick={() => pick(m.id)} onMouseEnter={hover ? () => pick(m.id) : undefined}
              className="medal-float" style={{ ...vars({ '--t': `${5 + (i % 5)}s`, '--f': i % 2 ? 1 : -1 }), animationDelay: `${-((i * 1.3) % 7)}s` }}>
              <span className="medal-ring">
                <Ring byTier={m.byTier} />
                {best ? <Face person={person(best.player)} size="calc(var(--d) * .76)" large /> : <Muted>–</Muted>}
              </span>
              <span className="medal-name"><Fit text={s(`achievement.${m.id}.name`)} max={14} className={chosen ? '!text-[color:var(--mark)]' : '!text-[color:var(--ink)]'} /></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const TURN = 2 * Math.PI * 46;
/** A ring of three parts: bronze, silver, gold; the ones somebody has are lit. */
function Ring({ byTier }: { byTier: Medal['byTier'] }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100">
      {byTier.map((n, k) => <circle key={k} cx={50} cy={50} r={46} fill="none" strokeWidth={5} style={{ stroke: n ? metal(k) : 'var(--line-strong)' }} strokeDasharray={`${(TURN / 3 - 2.6).toFixed(2)} ${TURN.toFixed(2)}`} strokeDashoffset={(-(TURN / 3) * k - 1.3).toFixed(2)} />)}
    </svg>
  );
}

/** What an achievement asks for at one of its metals. */
export function useAsked(): (id: string, thresholds: readonly number[], tier: number) => string {
  const s = useStatistic();
  const locale = useLocale();
  return useMemo(() => {
    const thousands = new Intl.NumberFormat(locale);
    return (id, thresholds, tier) => {
      const n = thresholds[tier];
      return s(`achievement.${id}.text`, { t: n >= 1000 ? `${thousands.format(n / 1000)}k` : String(n), n, tier: String(tier) });
    };
  }, [s, locale]);
}

function Detail({ medal }: { medal: Medal }) {
  const t = useWords();
  const s = useStatistic();
  const asked = useAsked();
  const { hero, clubOf } = useStats();
  const { phone, h } = useFormOf();
  const best = medal.holders[0];
  const rows = phone ? 5 : h === null ? 9 : Math.max(3, Math.floor((h * 0.58 - 176) / 42));
  return (
    <div className="medal-detail st-fresh">
      {best && <Stand hero={best.hero} h="var(--tall)" big />}
      <div className="mt-4"><Fit text={s(`achievement.${medal.id}.name`)} max={34} min={16} /></div>
      <p className="medal-asked">{asked(medal.id, medal.thresholds, topTier(medal.byTier))}</p>
      <div className="medal-metals">
        {medal.byTier.map((n, k) => <span key={k} style={{ borderColor: n ? metal(k) : 'var(--line-strong)' }}><b>{n}</b> {s(`metal.${k}`)}<Muted className="block">{s('from', { n: show(medal.thresholds[k]) })}</Muted></span>)}
      </div>
      <Rows className="mt-2" h={42} rows={medal.holders.slice(0, rows).map((x) => ({ id: x.player, player: x.player, sub: x.game ? hero(x.hero) : clubOf(x.player)?.name, value: <span style={{ color: metal(x.tier) }}>{show(x.value)}</span> }))} />
      {!best && <Muted>{t('nobodyYet')}</Muted>}
    </div>
  );
}
