'use client';

// "Pasy": a team's five as leaning stripes. The open one tells everything about its player: what they
// play and when, when they pick, and which bans stop them. The stripes and the names are in the page's
// HTML, their sizes the style sheet's; the heroes and the numbers come with the season's games.

import { useRoom, Face, Fit, Stand, mist, useChoice, vars } from '@/features/stats/view';
import { topHeroes } from '../domain/sheet';
import { useOrder } from './advice-hooks';
import { DataDot, Nick, RoleGlyph, note, percent, positionOf, usePrepWords } from './pieces';
import { Pool, Stops } from './Pool';
import { usePrep, type Side } from './prep-state';
import { SlotChange, useOrigin } from './SlotChange';

const PLACES = ['1', '2', '3', '4', '5'] as const;

/** "zwykle 2. pick (43%)": when a player usually gets their hero. */
export function useTurn(side: Side) {
  const t = usePrepWords();
  const { of, known } = useOrder(side.key);
  return (player: string) => {
    const o = of(player);
    return o && { n: o.k + 1, chance: percent(o.p0), text: t(known ? 'player.usually' : 'player.probably', { n: o.k + 1 }), why: known ? t('player.usuallyTip', { p: percent(o.p0) }) : t('player.probablyTip') };
  };
}

/** A player's tournament games in words, with whom they come in for. */
export function useFacts() {
  const t = usePrepWords();
  const origin = useOrigin();
  const { model } = usePrep();
  return (side: Side, i: number) => ({ origin: origin(side.line[i]), games: model && t('player.games', { n: model.playerById.get(side.line[i].sid64)?.games ?? 0 }) });
}

function Shut({ side, i, turn, open }: { side: Side; i: number; turn: ReturnType<ReturnType<typeof useTurn>>; open: () => void }) {
  const t = usePrepWords();
  const { ready } = usePrep();
  const slot = side.line[i];
  const pm = side.players[i];
  return (
    <button type="button" className="pp-pas" style={vars({ '--k': i })} aria-label={slot.name} onClick={open}>
      <span className="pp-up">
        <span className="pp-stand">{ready && <Stand hero={topHeroes(pm, 1)[0] ?? 0} h="100%" wide={1.1} i={i} melt={false} />}</span>
        <span className="pp-foot">
          <Face person={slot} size={46} />
          <span className="block w-full px-2 mt-1.5"><Fit text={slot.name} max={22} min={7} style={{ color: '#fff', textAlign: 'center' }} /></span>
          <span className="pp-under"><RoleGlyph role={slot.role} named={false} />{turn && t('player.pick', { n: turn.n })}{ready && <DataDot pm={pm} />}</span>
        </span>
      </span>
    </button>
  );
}

function Opened({ side, i, turn, h, w }: { side: Side; i: number; turn: ReturnType<ReturnType<typeof useTurn>>; h: number; w: number }) {
  const t = usePrepWords();
  const { ready, input } = usePrep();
  const facts = useFacts()(side, i);
  const slot = side.line[i];
  const pm = side.players[i];
  const wide = Math.min((w - TAN * h) * 0.6, side.key === 'them' ? 1080 : 860);
  return (
    <div className="pp-up">
      <div className="pp-who">
        <Face person={slot} size={84} />
        <div className="flex-1 min-w-0">
          <Nick slot={slot} max={38} min={14} />
          <span className="pp-line"><span className="inline-flex items-center gap-1.5"><RoleGlyph role={slot.role} named={false} />{positionOf(slot)}</span>{turn && <span {...note(turn.text, turn.why)}><b>{turn.text}</b> ({turn.chance})</span>}{ready && <DataDot pm={pm} words />}</span>
          <span className="pp-line pp-line-2"><span>{facts.origin && <span className="block st-mark">{facts.origin}</span>}{facts.games}</span><SlotChange side={side} place={i} /></span>
        </div>
        <span className="pp-lead">{ready && <Stand hero={topHeroes(pm, 1)[0] ?? 0} h="100%" wide={1.15} melt big />}</span>
      </div>
      {ready && h > 0 && (
        <div className="pp-tells">
          <div className="flex-1 min-w-0"><Pool pm={pm} h={h - 146} cols={wide - 52 < 760 ? 42 : 58} slant={{ lean: TAN, base: 14 }} /></div>
          {side.key === 'them' && input && <div className="pp-stops"><b style={{ transform: `translateX(${TAN * (h - 222)}px)` }}>{t('player.stop')}</b><Stops pm={pm} h={h - 250} slant={{ lean: TAN, base: 14 }} /></div>}
        </div>
      )}
    </div>
  );
}

/** How far a stripe's edge moves for each pixel of its height (style sheet: skewX(-12deg)). */
const TAN = Math.tan((12 * Math.PI) / 180);

export function Stripes({ side }: { side: Side }) {
  const [five, room] = useRoom<HTMLDivElement>();
  const [open, setOpen] = useChoice<string>('player', '1', (v) => (PLACES as readonly string[]).includes(v));
  const turnOf = useTurn(side);
  const at = Math.min(Number(open), side.line.length) - 1;
  return (
    <div ref={five} data-keep="" className="pp-five" data-side={side.key} style={vars({ '--team': side.team.color, '--at': at })}>
      <div className="pp-lean">
        {side.line.map((slot, i) => {
          const turn = turnOf(slot.key);
          if (i !== at) return <Shut key={slot.key} side={side} i={i} turn={turn} open={() => mist(() => setOpen(String(i + 1)))} />;
          return <div key={slot.key} className="pp-pas" data-open="" style={vars({ '--k': i })}><Opened side={side} i={i} turn={turn} h={room?.h ?? 0} w={room?.w ?? 0} /></div>;
        })}
      </div>
    </div>
  );
}
