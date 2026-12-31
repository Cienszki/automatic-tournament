'use client';

// Osiągnięcia ("Gablota"): the medals scattered and floating, the rarer the larger, each with the face of
// its first holder; the chosen one opened beside.

import { topTier, type AchievementsView, type Cabinet, type Medal } from '../../domain/views/achievements';
import { useStatistic, useStats, useWords, vars } from '../stats-context';
import { useChoice } from '../use-choice';
import { Slim, StatsPage, useFormOf, Wide } from '../kit/form';
import { Face, Fit, Muted, Stand } from '../kit/parts';
import { metal, Ring, useAsked } from '../kit/medal';
import { Rows } from '../kit/Rows';
import './achievements.css';

const show = (v: number) => (v >= 10000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)));

export function Achievements({ view }: { view: AchievementsView }) {
  const [id, setId] = useChoice('achievement', view.first, (v) => view.medals.some((m) => m.id === v));
  const open = view.medals.find((m) => m.id === id) ?? view.medals[0];
  return (
    <StatsPage>
      <div className="medals">
        <Wide><Scattered medals={view.medals} cabinet={view.wide} broad={view.broad} on={open.id} pick={setId} hover /></Wide>
        <Detail key={open.id} medal={open} />
        <Slim><Scattered medals={view.medals} cabinet={view.slim} on={open.id} pick={setId} /></Slim>
      </div>
    </StatsPage>
  );
}

function Scattered({ medals, cabinet, broad = cabinet, on, pick, hover }: { medals: Medal[]; cabinet: Cabinet; broad?: Cabinet; on: string; pick: (id: string) => void; hover?: boolean }) {
  const s = useStatistic();
  const { person } = useStats();
  return (
    <ul className="medals-all" style={vars({ '--w1': cabinet.w, '--h1': cabinet.h, '--w2': broad.w, '--h2': broad.h })}>
      {medals.map((m, i) => {
        const [{ x, y, r }, b] = [cabinet.spots[i], broad.spots[i]];
        const best = m.holders[0];
        const chosen = m.id === on;
        return (
          <li key={m.id} className="medal stat-pop" style={vars({ '--x1': x, '--y1': y, '--x2': b.x, '--y2': b.y, '--r': r, '--i': i / 2 })}>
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

function Detail({ medal }: { medal: Medal }) {
  const t = useWords();
  const s = useStatistic();
  const asked = useAsked();
  const { hero, clubOf } = useStats();
  const { phone, h } = useFormOf();
  const best = medal.holders[0];
  const rows = phone ? 5 : h === null ? 9 : Math.max(3, Math.floor((h * 0.58 - 176) / 42));
  return (
    <div className="medal-detail stat-fresh">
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
