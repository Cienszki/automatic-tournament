import { afterEach, describe, expect, it, vi } from 'vitest';

const shell = vi.hoisted(() => ({ current: null as null | { features: Record<string, { enabled: boolean }> } }));
vi.mock('../load-shell', () => ({ loadShell: async () => shell.current }));
import { featureOnly } from './feature-only';

const params = Promise.resolve({ tournamentSlug: 'pdl-s2' });
afterEach(() => { shell.current = null; });

describe('featureOnly', () => {
  it('answers 404 where the organizer has not switched the thing on', async () => {
    shell.current = { features: { cards: { enabled: true }, pickem: { enabled: false }, fantasy: { enabled: true } } };
    await expect(featureOnly(params, 'cards')).resolves.toBeUndefined();
    await expect(featureOnly(params, 'fantasy')).resolves.toBeUndefined();
    await expect(featureOnly(params, 'pickem')).rejects.toThrow(/404|NOT_FOUND/);
  });

  it('answers 404 for a tournament nobody may see', async () => {
    await expect(featureOnly(params, 'cards')).rejects.toThrow(/404|NOT_FOUND/);
  });
});
