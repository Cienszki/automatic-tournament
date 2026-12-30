// Nagrody: a line for each rule, with the place or the name of the prize, what it is, and who stands
// closest to it now or has won it (docs/overhaul/prototypes/navigation/PRIZES.md). Without a list the
// organizer's own graphic, else that the prizes are still to come. Server component.

import { Ticket, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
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

/** What a prize is called: its name or its money, with how many of it. */
function useName(): (x: PrizeItem) => string | null {
  const t = useTranslations('prizesPage');
  const locale = useLocale();
  return (x) => {
    const name = x.money ? formatMoney(x.money.amount, x.money.currency, locale) : x.name;
    return name && x.quantity ? t('item', { n: x.quantity, name }) : name;
  };
}

/** The money of a place is its heading; a prize with a name of its own is headed by the name. */
const cashOf = (line: RaceLine) => (line.title ? undefined : line.items.find((x) => x.money));

function Pictures({ line }: { line: RaceLine }) {
  const name = useName();
  const cash = cashOf(line);
  return (
    <span className="wy-pics">
      {line.items.map((x) => x.imageUrl && (
        <span key={x.id} className="wy-pic" data-tip={x.written ? undefined : x.note ?? undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the organizer's pictures, already small; their address may be anywhere */}
          <img src={x.imageUrl} alt="" draggable={false} />
          {x !== cash && name(x) && <span>{name(x)}</span>}
        </span>
      ))}
    </span>
  );
}

function Words({ line }: { line: RaceLine }) {
  const how = useHow()(line.rule);
  const name = useName();
  const cash = cashOf(line);
  const heading = line.title || (cash && name(cash)) || null;
  // A prize with a picture has its name under it.
  const words = line.items.flatMap((x) => (x === cash || x.imageUrl ? [] : name(x) ?? []));
  const notes = line.items.flatMap((x) => (x.written && x.note ? [x.note] : []));
  return (
    <span className="wy-words">
      {heading && <b className="font-logik-extended-bold">{heading}</b>}
      {words.length > 0 && <span>{words.join(', ')}</span>}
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
  const pictures = Math.max(0, ...lines.map((l) => l.items.filter((x) => x.imageUrl).length));
  return (
    <div className="ct pz" style={{ '--pics': pictures } as CSSProperties}>
      <h1 data-screen-title tabIndex={-1} className="ct-title pz-title font-logik-extended-bold">{t('title')}</h1>
      {lines.length > 0 ? (
        <ol className="wy">
          {lines.map((line) => (
            <li key={line.key} className="wy-row" data-metal={line.rule?.kind === 'place' ? METALS[line.rule.from - 1] ?? 'plain' : undefined}>
              <Mark rule={line.rule} />
              <div className="wy-prizes">{pictures > 0 && <Pictures line={line} />}<Words line={line} /></div>
              <div className="wy-now"><Now now={line.now} winner={line.rule?.kind === 'place' && line.rule.to === 1} base={base} /></div>
            </li>
          ))}
        </ol>
        // eslint-disable-next-line @next/next/no-img-element -- the organizer's graphic, whole
      ) : graphic ? <div className="pz-graphic"><img src={graphic} alt={t('title')} /></div>
        : <div className="pz-none"><p className="ct-none">{t('none')}</p></div>}
    </div>
  );
}
