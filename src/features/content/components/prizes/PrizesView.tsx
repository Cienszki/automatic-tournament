// Nagrody: a line for each rule, with the place or the name of the prize, what it is, and who stands
// closest to it now or has won it (docs/overhaul/prototypes/navigation/PRIZES.md). Without a list the
// organizer's own graphic, else that the prizes are still to come. Server component.

import { Ticket, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { formatMoney } from '@/platform/format';
import type { PrizeRule } from '../../domain/prize-rule';
import type { PrizeItem, RaceLine } from '../../domain/race';
import { Now } from './Now';
import '../content.css';
import './prizes.css';

const METALS = ['gold', 'silver', 'bronze'];

/** The rule in words, for a prize that has a name of its own; a place says itself. */
function useHow(): (rule: PrizeRule | null) => string | null {
  const t = useTranslations('prizesPage');
  return (rule) => {
    switch (rule?.kind) {
      case 'final-mvp': return t('finalMvp');
      case 'hand': return rule.how;
      case 'statistic': {
        const how = t(`statistic.${rule.metric}`, { by: rule.by });
        return rule.role ? t('inRole', { how, role: rule.role }) : how;
      }
      default: return null;
    }
  };
}

function Mark({ rule }: { rule: PrizeRule | null }) {
  const t = useTranslations('prizesPage');
  if (rule?.kind !== 'place') return <span className="wy-mark">{rule?.kind === 'hand' ? <Ticket aria-hidden /> : <Trophy aria-hidden />}</span>;
  const { from, to } = rule;
  const text = from === to ? `${from}` : `${from}–${to}`;
  return (
    <span className="wy-mark font-logik-extended-bold" data-wide={text.length < 3 ? undefined : text.length < 4 ? '' : '2'}>
      <span aria-hidden>{text}</span><span className="sr-only">{from === to ? t('place', { from }) : t('places', { from, to })}</span>
    </span>
  );
}

const Pictures = ({ items }: { items: PrizeItem[] }) => (
  <span className="wy-pics">
    {/* eslint-disable-next-line @next/next/no-img-element -- the organizer's pictures, already small; their address may be anywhere */}
    {items.map((x) => x.imageUrl && <img key={x.id} src={x.imageUrl} alt="" title={x.note ?? undefined} draggable={false} />)}
  </span>
);

function Words({ line }: { line: RaceLine }) {
  const t = useTranslations('prizesPage');
  const locale = useLocale();
  const how = useHow()(line.rule);
  const named = (x: PrizeItem, name: string) => (x.quantity ? t('item', { n: x.quantity, name }) : name);
  const words = line.items.flatMap((x) => (x.money ? named(x, formatMoney(x.money.amount, x.money.currency, locale)) : x.name ? named(x, x.name) : []));
  // The money of a place is its heading; a prize with a name of its own is headed by the name.
  const cash = line.title ? -1 : line.items.findIndex((x) => x.money);
  const heading = line.title || (cash >= 0 ? words[cash] : null);
  const notes = line.items.flatMap((x) => (x.written && x.note ? [x.note] : []));
  return (
    <span className="wy-words">
      {heading && <b className="font-logik-extended-bold">{heading}</b>}
      <span>{words.filter((_, i) => i !== cash).join(', ')}</span>
      {how && <small>{how}</small>}
      {notes.map((note) => <small key={note}>{note}</small>)}
    </span>
  );
}

interface Props {
  lines: RaceLine[];
  /** The organizer's picture of the prizes, shown while there is no list. */
  graphic: string | null;
  /** The tournament's own address. */
  base: string;
}

export function PrizesView({ lines, graphic, base }: Props) {
  const t = useTranslations('prizesPage');
  return (
    <div className="ct pz">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{t('title')}</h1>
      {lines.length > 0 ? (
        <ol className="wy">
          {lines.map((line) => (
            <li key={line.key} className="wy-row" data-metal={line.rule?.kind === 'place' ? METALS[line.rule.from - 1] ?? 'plain' : undefined}>
              <Mark rule={line.rule} />
              <div className="wy-prizes"><Pictures items={line.items} /><Words line={line} /></div>
              <div className="wy-now"><Now now={line.now} base={base} /></div>
            </li>
          ))}
        </ol>
        // eslint-disable-next-line @next/next/no-img-element -- the organizer's graphic, whole
      ) : graphic ? <div className="pz-graphic"><img src={graphic} alt={t('title')} /></div>
        : <div className="pz-none"><p className="ct-none">{t('none')}</p></div>}
    </div>
  );
}
