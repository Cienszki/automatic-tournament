// WP-69, the navigation prototypes. One server page for every address: it reads the tournament once
// and hands the bundle to the client, which makes every later move from memory. Without ?v the index
// of designs. See ../_shared/README.md.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { preload } from 'react-dom';
import { chromeImages, firstScreen, themeStyle } from '@/features/tournaments';
import { assetOrigin } from '@/platform/origins';
import { Index } from '../_shared/Index';
import { choiceOf } from '../_shared/choice';
import { loadBundle } from '../_shared/load';
import { BASE, placeOfSegments, pathOf } from '../_shared/places';
import { PrototypeRoot } from '../_shared/PrototypeRoot';
import { CQ_SCRIPT } from '../_shared/cq-script';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { absolute: 'Prototyp nawigacji' } };

type Search = Record<string, string | string[] | undefined>;
const toParams = (search: Search) => new URLSearchParams(Object.entries(search).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : [])));

export default async function NavigationPrototypePage({ params, searchParams }: { params: Promise<{ path?: string[] }>; searchParams: Promise<Search> }) {
  const query = toParams(await searchParams);
  const choice = choiceOf(query);
  if (choice.v < 0) return <Index />;
  const loaded = await loadBundle(choice.t);
  if (!loaded) notFound();
  const { shell, bundle } = loaded;
  const style = themeStyle(shell.theme);
  const needs = firstScreen(shell.theme, assetOrigin());
  for (const { href, type } of needs.fonts) preload(href, { as: 'font', type, crossOrigin: 'anonymous' });
  const path = `${BASE}${pathOf(placeOfSegments((await params).path ?? []))}`;
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: style.css }} />
      {style.googleFontUrls.map((href) => <link key={href} rel="stylesheet" href={href} />)}
      {/* Before the first paint: responsive classes inside a screen follow their pane (README, "Panes"). */}
      <script dangerouslySetInnerHTML={{ __html: CQ_SCRIPT }} />
      {/* As the tournament's layout does: the old per-tournament styles match these two. */}
      <div lang={shell.locale} data-tournament={shell.slug} className={`contents theme-${shell.slug}`}>
        <PrototypeRoot bundle={bundle} images={chromeImages(shell.theme)} path={path} search={query.size ? `?${query.toString()}` : ''} />
      </div>
    </>
  );
}
