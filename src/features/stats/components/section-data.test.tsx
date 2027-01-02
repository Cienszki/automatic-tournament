// What Statystyki's pages share reaches the browser once a visit: in the HTML of the first page, or from
// its own address on a move, and never again.

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import messages from '../../../../messages/pl.json';
import { shareSection } from '../section';
import type { SectionData, SectionSource } from './section-data';
import { StatsSection, useStats } from './stats-context';

const RULER = {} as SectionData['rulers']['heading'];
const season = (name: string): SectionData => ({
  directory: { format: 'swiss', people: [{ id: 'p1', name, avatar: null, team: null, role: null, slug: null, hero: 0, games: 3 }], clubs: [], heroes: {} },
  rulers: { heading: RULER, text: RULER },
});

const Name = () => <p>{useStats().people[0].name}</p>;
const Page = ({ source }: { source: SectionSource }) => (
  <NextIntlClientProvider locale="pl" messages={{ statsPages: messages.statsPages } as never}><div><StatsSection source={source}><Name /></StatsSection></div></NextIntlClientProvider>
);

/** The server's render: there, no browser stands around it. */
function html(source: SectionSource): string {
  const browser = globalThis.window;
  vi.stubGlobal('window', undefined);
  try { return renderToString(<Page source={source} />); } finally { vi.stubGlobal('window', browser); }
}

let answers: string[] = [];
beforeEach(() => {
  answers = [];
  vi.stubGlobal('fetch', vi.fn(async (href: string) => { const next = answers.shift(); if (!next) return new Response('', { status: 503 }); return new Response(next, { headers: { 'X-Asked': href } }); }));
});
afterEach(() => { cleanup(); document.body.innerHTML = ''; vi.unstubAllGlobals(); });

describe('the first page of a visit', () => {
  it('has the names in its HTML, hydrates without a difference, and asks for nothing', async () => {
    const source = shareSection('liga', season('Ola </script><b>'));
    const box = document.createElement('div');
    document.body.append(box);
    box.innerHTML = html(source);
    expect(box.querySelector('p')!.textContent).toBe('Ola </script><b>');
    const wrong = vi.spyOn(console, 'error');
    await act(async () => { hydrateRoot(box, <Page source={source} />); });
    expect(wrong).not.toHaveBeenCalled();
    expect(box.querySelector('p')!.textContent).toBe('Ola </script><b>');
    expect(fetch).not.toHaveBeenCalled();
    wrong.mockRestore();
  });

  it('gives the layout’s payload only a version and an address', () => {
    expect(shareSection('liga', season('Ola'))).toEqual({ version: expect.stringMatching(/^[\w-]{16}$/), href: expect.stringMatching(/^\/api\/v1\/stats\/section\?tournament=liga&v=[\w-]{16}$/) });
    expect(shareSection('liga', season('Ola')).version).not.toBe(shareSection('liga', season('Ala')).version);
  });

  it('is not made at all when the data is missing, rather than without names', () => {
    expect(() => html({ version: 'nobody', href: '/x' })).toThrow('shelf');
  });
});

describe('a move to the section', () => {
  const move = async (source: SectionSource) => { await act(async () => { render(<Suspense fallback="waiting"><Page source={source} /></Suspense>); }); };

  it('asks once for the version, and never again on this visit', async () => {
    const source = shareSection('liga', season('Ewa'));
    answers = [JSON.stringify(season('Ewa'))];
    await move(source);
    expect(await screen.findByText('Ewa')).toBeTruthy();
    expect(document.querySelector('script')).toBeNull();
    cleanup();
    await move(source);
    expect(screen.getByText('Ewa')).toBeTruthy();
    expect(vi.mocked(fetch).mock.calls).toEqual([[source.href]]);
  });

  it('tries a second time when the first answer does not come', async () => {
    const source = shareSection('liga', season('Iza'));
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('no network'));
    answers = [JSON.stringify(season('Iza'))];
    await move(source);
    expect(await screen.findByText('Iza')).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  // React renders again when what it waited for ends, and must not ask each time. Half a second is its own pace for a second try in a row.
  const settle = () => act(async () => { await new Promise((r) => { setTimeout(r, 700); }); });

  it.each([
    ['the address fails for good', async () => new Response('', { status: 500 })],
    ['the browser is offline', async () => { throw new TypeError('Failed to fetch'); }],
  ])('stops after two requests when %s, and says so', async (_name, answer) => {
    const source = shareSection('liga', season(`Ula ${_name}`));
    vi.mocked(fetch).mockImplementation(answer);
    await move(source);
    await settle();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('heading', { name: 'Nie udało się wczytać statystyk' })).toBeTruthy();
    expect(screen.queryByText(/^Ula/)).toBeNull();
  });

  it('asks again only when the visitor does: the button loads the page whole, a new move asks anew', async () => {
    const source = shareSection('liga', season('Ada'));
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    await move(source);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    expect(reload).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledTimes(2);
    cleanup();
    answers = [JSON.stringify(season('Ada'))];
    await move(source);
    expect(await screen.findByText('Ada')).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
