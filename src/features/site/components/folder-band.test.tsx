// The folder tabs' band as a tabbed section draws it (`PageColumn` with its rows), kept as a fixture
// that flow 1 (scripts/smoke/shell.spec.ts) puts on every page of the frame to check that the band's
// first tab stands at one place on every page, tab and window size. When the band's markup changes,
// this test fails until the fixture is written again: `UPDATE_FIXTURES=1 npx vitest run folder-band`.
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { FrameData } from '../frame-data';
import { FrameProvider, type TabRow } from './frame-context';
import { PageColumn } from './PageColumn';

vi.mock('next/navigation', () => ({ usePathname: () => '/t/schedule/round-1', useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false }) }));

const FIXTURE = path.resolve(__dirname, '../../../../scripts/smoke/fixtures/folder-band.html');
const DATA = {
  tournamentId: 't', base: '/t', name: 'T', features: { pickem: false, fantasy: false, cards: false }, tables: 'tables', prizes: false,
  logos: { organizer: null, inline: null }, light: false, rail: { font: null, ink: null },
} satisfies FrameData;
const ROWS: TabRow[] = [{
  label: 'Terminarz',
  tabs: [
    { key: 'r1', place: { kind: 'schedule', step: 'round-1' }, label: 'Runda 1' },
    { key: 'r2', place: { kind: 'schedule', step: 'round-2' }, label: 'Runda 2' },
    { key: 'p', place: { kind: 'schedule', step: 'playoffs' }, label: 'Playoffy', group: 'playoffs' },
  ],
}];

describe('the folder tabs band', () => {
  it('is the markup flow 1 measures on every page', () => {
    const html = renderToStaticMarkup(<FrameProvider data={DATA}><PageColumn tabs={ROWS}><p>strona</p></PageColumn></FrameProvider>);
    expect(html).toContain('class="site-col"');
    expect(html).toContain('aria-current="page"');
    if (process.env.UPDATE_FIXTURES) fs.writeFileSync(FIXTURE, `${html}\n`);
    expect(`${html}\n`).toBe(fs.readFileSync(FIXTURE, 'utf8').replace(/\r\n/g, '\n'));
  });
});
