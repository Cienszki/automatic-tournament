'use client';

// Bliźniacy ("Lustro"): two players face to face, every trait of their style measured between them.

import { useMemo, useState } from 'react';
import { nearest, TRAITS, type Style, type TwinsView } from '../../domain/views/twins';
import { mist } from '../mist';
import { useStats, useWords } from '../stats-context';
import { usePerson } from '../use-choice';
import { PersonPick } from '../kit/Fan';
import { StatsPage } from '../kit/form';
import { Face, Fit, Muted, percent, Stand, To, usePlaces } from '../kit/parts';
import { useAbout } from './Dossier';
import './twins.css';

export function Twins({ view }: { view: TwinsView }) {
  const t = useWords();
  const { person: whose } = useStats();
  const ids = useMemo(() => new Set(Object.keys(view.styles)), [view]);
  const [person, pick] = usePerson(view.first, ids);
  const [other, setOther] = useState('');
  const near = useMemo(() => nearest(view, person.id), [view, person.id]);
  const twin = near.find((x) => x.id === other) ?? near[0];
  if (!twin) return <StatsPage>{null}</StatsPage>;
  const far = near[near.length - 1];
  const choose = (id: string) => mist(() => setOther(id));
  return (
    <StatsPage>
      <div className="twin-pick"><PersonPick person={person} pick={(id) => { setOther(''); pick(id); }} /></div>
      <div key={`${person.id}${twin.id}`} className="twin">
        <One id={person.id} />
        <Between share={twin.share} mine={view.styles[person.id]} theirs={twin.style} />
        <One id={twin.id} right />
      </div>
      <div className="twin-rest">
        <div className="twin-near">
          {near.slice(0, 6).map((x) => (
            <button key={x.id} type="button" aria-pressed={x === twin} onClick={() => choose(x.id)}>
              <Face person={whose(x.id)} size={34} ring={x === twin ? 'var(--b)' : undefined} /><span className="text-left"><b className="block leading-tight">{whose(x.id)?.name}</b><Muted className="text-[13px]">{percent(x.share)}</Muted></span>
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={far === twin} onClick={() => choose(far.id)}><Muted>{t('opposite')}</Muted><Face person={whose(far.id)} size={34} ring={far === twin ? 'var(--b)' : undefined} /><b>{whose(far.id)?.name}</b></button>
      </div>
    </StatsPage>
  );
}

function One({ id, right }: { id: string; right?: boolean }) {
  const at = usePlaces();
  const about = useAbout();
  const p = useStats().person(id);
  return (
    <To to={at.player(id)} className="twin-one" data-right={right ? '' : undefined}>
      <Stand hero={p?.hero ?? 0} h="var(--stage)" big className="twin-hero" />
      <span className="twin-who">
        <Face person={p} size="var(--face)" large ring={right ? 'var(--b)' : 'var(--mark)'} />
        <span className="flex-1 min-w-0"><Fit text={p?.name ?? ''} max={30} min={12} className="stat-name" /><Muted className="block">{about(id)}</Muted></span>
      </span>
    </To>
  );
}

function Between({ share, mine, theirs }: { share: number; mine: Style; theirs: Style }) {
  const t = useWords();
  const width = (v: number) => `${Math.max(3, v * 100)}%`;
  return (
    <div className="twin-mid">
      <span className="text-center"><b className="twin-share font-logik-extended-bold">{percent(share)}</b><Muted className="block mb-4">{t('sharedStyle')}</Muted></span>
      {TRAITS.map((key, i) => (
        <div key={key} className="twin-trait">
          <span><i style={{ width: width(mine[i]), background: 'var(--mark)' }} /></span>
          <span>{t(`trait.${key as 'kda'}`)}</span>
          <span><i style={{ width: width(theirs[i]), background: 'var(--b)' }} /></span>
        </div>
      ))}
    </div>
  );
}
