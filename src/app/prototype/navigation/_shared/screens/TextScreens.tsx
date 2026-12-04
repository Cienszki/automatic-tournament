'use client';

// The rules with their question field (answered from the rules' own text), the prizes, the privacy policy.

import { Search } from 'lucide-react';
import dynamic from 'next/dynamic';
import React, { useMemo, useRef, useState } from 'react';
import { RuleText } from '@/components/rules/RuleText';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { useSeason } from '../context';
import { PlaceLink } from '../nav';
import { Empty } from '../pieces/basics';
import { useSocialLinks } from '../pieces/links';
import { fold } from '../season/slugs';
import { ruleSlug } from '../season/search';
import type { BundleRuleParagraph, BundleRuleSection } from '../types';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { Screen, type ScreenProps } from './Screen';

interface Numbered { p: BundleRuleParagraph; number: string; depth: number }
/** The paragraphs of a section in reading order, with their numbers (2.1, 2.1.1). */
export function numbered(section: BundleRuleSection, n: number): Numbered[] {
  const out: Numbered[] = [];
  const walk = (parent: string | null, prefix: string, depth: number) => {
    section.paragraphs.filter((p) => p.parentId === parent).forEach((p, i) => { const number = `${prefix}.${i + 1}`; out.push({ p, number, depth }); walk(p.id, number, depth + 1); });
  };
  walk(null, String(n), 0);
  return out;
}

/** The paragraphs that answer a question best: shared word stems, rarer words first. No network. */
export function answer(sections: readonly BundleRuleSection[], question: string, max = 3): { section: BundleRuleSection; hit: Numbered }[] {
  const stem = (w: string) => w.slice(0, 5);
  const ask = [...new Set(fold(question).split(' ').filter((w) => w.length > 2).map(stem))];
  if (!ask.length) return [];
  const all = sections.flatMap((section, i) => numbered(section, i + 1).map((hit) => ({ section, hit, words: new Set(fold(`${section.title} ${hit.p.body}`).split(' ').map(stem)) })));
  const weight = new Map(ask.map((w) => [w, Math.log(1 + all.length / (1 + all.filter((x) => x.words.has(w)).length))]));
  return all.map((x) => ({ ...x, score: ask.reduce((s, w) => s + (x.words.has(w) ? weight.get(w)! : 0), 0) / (1 + x.hit.p.body.length / 900) }))
    .filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, max).map(({ section, hit }) => ({ section, hit }));
}

function Ask() {
  const { bundle } = useSeason().world;
  const [text, setText] = useState('');
  const [asked, setAsked] = useState('');
  const hits = useMemo(() => answer(bundle.rules, asked), [bundle.rules, asked]);
  return (
    <div className="mx-auto max-w-3xl mb-9">
      <form onSubmit={(e) => { e.preventDefault(); setAsked(text); }} className="flex items-center gap-3 border-b" style={{ borderColor: 'var(--line-strong)' }}>
        <Search className="w-5 h-5 shrink-0" style={{ color: 'var(--ink-muted)' }} aria-hidden />
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label={t('rules.ask')} placeholder={t('rules.placeholder')} className="flex-1 min-w-0 h-12 bg-transparent text-[17px] outline-none placeholder:text-[color:var(--ink-muted)]" style={{ color: 'var(--ink)' }} />
        <button type="submit" className="px-2 py-3 font-bold" style={{ color: 'var(--ink-heading)' }}>{t('rules.ask')}</button>
      </form>
      {asked && (
        <div className="pt-4 grid gap-4 nav-in" aria-live="polite">
          {!hits.length && <p style={{ color: 'var(--ink-muted)' }}>{t('rules.noAnswer')}</p>}
          {hits.map(({ section, hit }) => (
            <div key={hit.p.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
              <PlaceLink to={{ kind: 'rules', section: ruleSlug(section.title) }} className="tabular-nums font-bold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{hit.number}</PlaceLink>
              <RuleText content={hit.p.body} linkColor="var(--ink-heading)" className="text-[16px] leading-relaxed" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Section({ section, n, heading }: { section: BundleRuleSection; n: number; heading: boolean }) {
  return (
    <section id={ruleSlug(section.title)} className="scroll-mt-4">
      {heading && <h2 className="font-logik-extended-bold text-lg sm:text-xl mb-4" style={{ color: 'var(--ink-heading)' }}><PlaceLink to={{ kind: 'rules', section: ruleSlug(section.title) }} className="hover:underline underline-offset-4">{section.title}</PlaceLink></h2>}
      <div className="grid gap-4">
        {numbered(section, n).map(({ p, number, depth }) => (
          <div key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4" style={{ paddingLeft: depth * 20 }}>
            <span className="tabular-nums text-[15px] pt-0.5" style={{ color: 'var(--ink-muted)' }}>{number}</span>
            <div><RuleText content={p.body} linkColor="var(--ink-heading)" className="font-rules-content text-[16px] leading-relaxed" />{p.commentary && <RuleText content={p.commentary} linkColor="var(--ink-heading)" className="mt-1 text-[14px] leading-relaxed opacity-75 border-l-2 pl-3 border-[var(--accent)]" />}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** With a section: that one, its neighbours beside it. Without: the whole rulebook. */
export function RulesScreen({ section: id, ...props }: ScreenProps & { section?: string }) {
  const { bundle } = useSeason().world;
  const links = useSocialLinks();
  const body = useRef<HTMLDivElement>(null);
  const at = id ? bundle.rules.findIndex((s) => ruleSlug(s.title) === id || s.id === id) : -1;
  if (id && at < 0) return <NotFoundScreen {...props} />;
  const discord = links.find((l) => l.key === 'discord');
  if (!bundle.rules.length) {
    return <Screen {...props} heading={t('places.rules')}><Empty>{discord ? <a href={discord.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{t('rules.onDiscord')}</a> : t('rules.none')}</Empty></Screen>;
  }
  return (
    <Screen {...props} heading={id ? bundle.rules[at].title : t('places.rules')} density={id ? 'compact' : props.density}>
      {!id && <Ask />}
      <div ref={body} className="mx-auto max-w-6xl grid gap-x-12 gap-y-8 lg:grid-cols-[250px_minmax(0,1fr)]">
        <nav className="lg:sticky lg:top-0 lg:self-start lg:max-h-[80cqh] overflow-y-auto nav-scroll max-lg:order-2" aria-label={t('places.rules')}>
          <ul>{bundle.rules.map((s, i) => <li key={s.id}><PlaceLink to={{ kind: 'rules', section: ruleSlug(s.title) }} className={cn('block py-2 text-[15px] hover:underline underline-offset-4 [overflow-wrap:anywhere]', i === at && 'font-bold')} style={{ color: i === at ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{s.title}</PlaceLink></li>)}</ul>
        </nav>
        <div className="grid gap-10 max-w-3xl">{(id ? [bundle.rules[at]] : bundle.rules).map((s) => <Section key={s.id} section={s} n={bundle.rules.indexOf(s) + 1} heading={!id} />)}</div>
      </div>
    </Screen>
  );
}

export function PrizesScreen(props: ScreenProps) {
  const season = useSeason();
  const { tournament } = useTournament();
  if (!season.has.prizes) return <NotFoundScreen {...props} />;
  const { prizes } = season.world.bundle;
  const image = tournament?.prizesDisplayMode === 'image' ? tournament.prizesImageUrl : undefined;
  return (
    <Screen {...props} heading={t('places.prizes')}>
      {/* A wide graphic stays readable on a narrow pane: it keeps its size there and is swiped sideways. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image ? <div className="overflow-x-auto nav-scroll -mx-[var(--site-gutter)] px-[var(--site-gutter)] sm:mx-0 sm:px-0"><img src={image} alt={[...prizes.map((p) => `${p.category} ${p.details ?? p.description}`)].join(', ') || t('places.prizes')} className="mx-auto w-[760px] max-w-none sm:w-full sm:max-w-[1100px] object-contain" /></div>
        : <ul className="mx-auto max-w-3xl">{prizes.map((p) => <li key={p.id} className="flex flex-wrap justify-between gap-4 py-4" style={{ borderBottom: '1px solid var(--line)' }}><span className="font-logik-extended-bold text-xl" style={{ color: 'var(--ink-heading)' }}>{p.category}</span><span>{[p.description, p.details].filter(Boolean).join(', ')}</span></li>)}</ul>}
    </Screen>
  );
}

// The live page, whose text is written into its file; its boxes are taken off (shared.css, .nav-privacy).
const Privacy = dynamic(() => import('@/app/[tournamentSlug]/(legacy)/privacy/page'));
export function PrivacyScreen(props: ScreenProps) {
  return <Screen {...props} heading={t('places.privacy')}><div className="nav-privacy mx-auto max-w-3xl"><Privacy /></div></Screen>;
}
