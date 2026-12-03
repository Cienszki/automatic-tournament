'use client';

// Signing a team up: part of the account, while registration is open. Nothing is sent anywhere.

import { Check, Minus } from 'lucide-react';
import { useState } from 'react';
import { useSeason } from '../context';
import { PlaceLink } from '../nav';
import { Label } from '../pieces/basics';
import { PrimaryButton } from '../pieces/links';
import { Countdown } from '../pieces/matches';
import { ROLES } from '../season/world';
import { t } from '../text';

const BOX = 'w-full h-11 bg-transparent border-0 border-b px-1 text-[16px] focus:outline-none focus:border-[var(--accent)]';

function Field({ label, name, type = 'text', list, optional, value }: { label: string; name: string; type?: string; list?: readonly string[]; optional?: boolean; value?: string }) {
  return (
    <label className="block min-w-0">
      <span className="text-[13px]" style={{ color: 'var(--ink-muted)' }}>{label}</span>
      {list ? <select name={name} defaultValue={value} className={BOX} style={{ borderColor: 'var(--line-strong)' }}>{list.map((x) => <option key={x} style={{ color: '#111' }}>{x}</option>)}</select>
        : <input name={name} type={type} required={!optional} autoComplete="off" className={BOX} style={{ borderColor: 'var(--line-strong)' }} />}
    </label>
  );
}

export function RegisterForm() {
  const season = useSeason();
  const [done, setDone] = useState<string | null>(null);
  const [rows, setRows] = useState(5);
  const cap = season.world.bundle.config.mmrCap;
  if (done !== null) {
    return (
      <div className="py-12 text-center">
        <Check className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--win)' }} aria-hidden />
        <p className="text-xl font-bold" role="status">{t('register.done', { team: done })}</p>
        <p className="mt-4"><PlaceLink to={{ kind: 'teams' }} className="py-2 underline underline-offset-4">{t('places.teams')}</PlaceLink></p>
      </div>
    );
  }
  return (
    <form className="max-w-4xl" onSubmit={(e) => { e.preventDefault(); setDone(String(new FormData(e.currentTarget).get('team') ?? '')); }}>
      <p className="mb-6 tabular-nums" style={{ color: 'var(--ink-muted)' }}>
        {t('register.closes')} <Countdown to={season.registration.closes} className="font-bold" />{[cap ? t('register.cap', { n: cap }) : null, t('common.teams', { n: season.teams.length })].filter(Boolean).map((x) => ` · ${x}`).join('')}
      </p>
      <Label>{t('register.team')}</Label>
      <div className="grid gap-x-8 gap-y-4 sm:grid-cols-[2fr_1fr_2fr] mb-9"><Field label={t('register.name')} name="team" /><Field label={t('register.tag')} name="tag" optional /><Field label={t('register.motto')} name="motto" optional /></div>
      <Label>{t('register.players')}</Label>
      <div className="grid gap-y-4">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="grid gap-x-6 gap-y-3 grid-cols-2 sm:grid-cols-[1.4fr_1.6fr_1fr_0.8fr_44px] items-end pb-4" style={{ borderBottom: '1px solid var(--line)' }}>
            <Field label={t('register.nick')} name={`nick${i}`} optional={i > 4} /><Field label={t('register.steam')} name={`steam${i}`} optional={i > 4} />
            <Field label={t('account.fields.position')} name={`role${i}`} list={i > 4 ? [t('team.substitute')] : ROLES} value={ROLES[i]} /><Field label="MMR" name={`mmr${i}`} type="number" optional={i > 4} />
            {i > 4 && i === rows - 1 && <button type="button" aria-label={t('register.remove')} onClick={() => setRows(rows - 1)} className="h-11 w-11 grid place-items-center"><Minus className="w-4 h-4" aria-hidden /></button>}
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        {rows < 7 ? <button type="button" onClick={() => setRows(rows + 1)} className="py-2 hover:underline underline-offset-4">{t('register.addSub')}</button> : <span />}
        <PrimaryButton type="submit">{t('account.tabs.register')}</PrimaryButton>
      </div>
      <p className="mt-5 text-[14px]" style={{ color: 'var(--ink-muted)' }}><PlaceLink to={{ kind: 'rules' }} className="underline underline-offset-4">{t('places.rules')}</PlaceLink> · <PlaceLink to={{ kind: 'privacy' }} className="underline underline-offset-4">{t('places.privacy')}</PlaceLink></p>
    </form>
  );
}
