// @vitest-environment node
// The preview image always answers with a PNG, whatever the theme: no gradient (every seed
// tournament), an unusual gradient, or a colour the renderer cannot read.
import { describe, expect, it } from 'vitest';
import type { Theme } from '@/platform/db/schema/json';
import { tournamentImage } from './tournament-image';

const theme = (colors: Partial<Theme['colors']> = {}): Theme => ({
  version: 1,
  colors: {
    primary: '#8B1538', secondary: '#D4AF37', accent: '#8B1538', background: 'hsl(240 17% 6%)', card: 'hsl(240 15% 10%)',
    text: 'hsl(0 0% 100%)', mutedText: 'hsl(240 8% 66%)', border: 'hsl(240 16% 20%)', ...colors,
  },
  fonts: { header: '', body: '', custom: [] }, background: {}, navbar: { style: 'solid' }, card: {}, mode: 'dark', logos: {},
});

const PNG = [0x89, 0x50, 0x4e, 0x47];
async function png(res: Response): Promise<number[]> {
  expect(res.status).toBe(200);
  expect(res.headers.get('content-type')).toBe('image/png');
  return [...new Uint8Array(await res.arrayBuffer()).slice(0, 4)];
}

describe('tournamentImage', () => {
  it('draws a theme with no gradient', async () => {
    expect(await png(await tournamentImage('Liga', theme(), null))).toEqual(PNG);
  }, 30_000);

  it('draws a theme with a gradient', async () => {
    const t = theme({ backgroundGradient: 'linear-gradient(135deg, hsl(240 17% 6%) 0%, hsl(240 15% 10%) 100%)' });
    expect(await png(await tournamentImage('Liga', t, null))).toEqual(PNG);
  }, 30_000);

  it('falls back to a plain background for a gradient or colour it cannot draw', async () => {
    const odd = theme({ backgroundGradient: 'conic-gradient(from 1turn, nonsense)', background: 'not-a-colour(1)' });
    expect(await png(await tournamentImage('Liga', odd, null))).toEqual(PNG);
  }, 30_000);

  it('leaves out a logo the renderer refuses', async () => {
    const broken = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><g').toString('base64')}`;
    expect(await png(await tournamentImage('Liga', theme(), broken))).toEqual(PNG);
  }, 30_000);
});
