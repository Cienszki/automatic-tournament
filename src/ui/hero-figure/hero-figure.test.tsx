import { act, fireEvent, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import heroes from '../../../hero-data.json';
import { HeroFigure, heroRenderOf } from './index';

const AXE = 2;
const LINA = 25;

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); vi.useRealTimers(); });

describe('the heroes\' pictures', () => {
  it('knows every hero of Dota under Valve\'s own name', () => {
    for (const hero of Object.values(heroes)) expect(heroRenderOf(hero.id)?.name, hero.localized_name).toBe(hero.name.replace('npc_dota_hero_', ''));
  });
  it('keeps every figure and face inside its picture', () => {
    for (const { id } of Object.values(heroes)) {
      const r = heroRenderOf(id)!;
      expect(r.left < r.right && r.top < r.bottom, r.name).toBe(true);
      expect([r.left, r.top, r.right, r.bottom, r.faceX, r.faceY].every((x) => x >= 0 && x <= 1), r.name).toBe(true);
    }
  });
});

describe('HeroFigure', () => {
  it('has the picture in the first HTML, in the size it needs, and waits for it unseen', () => {
    const html = renderToString(<HeroFigure heroId={AXE} width={640} />);
    expect(html).toContain('renders%2Faxe.png&amp;w=640');
    expect(html).not.toContain('data-in');
  });
  it('is fetched only where it is shown, when only some devices show it', () => {
    expect(renderToString(<HeroFigure heroId={AXE} />)).not.toContain('loading="lazy"');
    expect(renderToString(<HeroFigure heroId={AXE} only="(min-width: 1024px)" />)).toContain('loading="lazy"');
  });
  it('comes once the picture is here', () => {
    vi.useFakeTimers();
    const { container } = render(<HeroFigure heroId={AXE} />);
    const body = container.querySelector('.hf-body')!;
    expect(body.hasAttribute('data-in')).toBe(false);
    fireEvent.load(container.querySelector('img')!);
    act(() => { vi.runAllTimers(); });
    expect(body.hasAttribute('data-in')).toBe(true);
  });
  it('takes over a hero that came before the script, without a second entrance', () => {
    const natural = vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(1000);
    const style = vi.spyOn(window, 'getComputedStyle').mockReturnValue({ opacity: '0.4' } as CSSStyleDeclaration);
    const { container } = render(<HeroFigure heroId={AXE} />);
    expect(container.querySelector('.hf-body')?.getAttribute('data-in')).toBe('early');
    expect(container.querySelector('.hf-ghost')?.hasAttribute('data-in')).toBe(false);
    style.mockRestore();
    natural.mockRestore();
  });
  it('lets the hero that stood here leave while the next one comes', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<HeroFigure heroId={AXE} />);
    rerender(<HeroFigure heroId={LINA} />);
    expect(container.querySelector('[data-out] img')?.getAttribute('src')).toContain('axe.png');
    act(() => { vi.advanceTimersByTime(300); });
    expect(container.querySelector('[data-out]')).toBeNull();
    expect(container.querySelectorAll('img')).toHaveLength(1);
  });
  it('fetches who stands here next, once its own picture is here', () => {
    const asked: string[] = [];
    vi.stubGlobal('Image', class { set src(address: string) { asked.push(address); } });
    const { container } = render(<HeroFigure heroId={AXE} width={640} next={LINA} />);
    expect(asked).toEqual([]);
    fireEvent.load(container.querySelector('img')!);
    expect(asked).toEqual([expect.stringMatching(/lina\.png&w=640/)]);
    vi.unstubAllGlobals();
  });
  it('draws nothing for a hero nobody knows', () => {
    expect(render(<HeroFigure heroId={99999} />).container.innerHTML).toBe('');
  });
});

describe('the films', () => {
  const load = async (folder: string) => { vi.stubEnv('NEXT_PUBLIC_HERO_FILMS', folder); vi.resetModules(); return import('./films'); };
  it('are off without their folder: every figure stays a still picture', async () => {
    const films = await load('');
    expect(films.filmOf('axe')).toBeNull();
    expect(films.canPlayFilms()).toBe(false);
  });
  it('come from the one folder, but for the two that do not match their pictures', async () => {
    const films = await load('https://films.example/heroes/');
    expect(films.filmOf('axe')).toBe('https://films.example/heroes/axe.webm');
    expect(films.filmOf('jakiro')).toBeNull();
  });
  it('never play on a phone or with reduced motion', async () => {
    const films = await load('/films');
    const matches = (yes: (query: string) => boolean) => { window.matchMedia = ((query: string) => ({ matches: yes(query) })) as unknown as typeof window.matchMedia; };
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Firefox/140.0' });
    matches((q) => q.includes('min-width'));
    expect(films.canPlayFilms()).toBe(true);
    matches(() => false);
    expect(films.canPlayFilms()).toBe(false);
    matches(() => true);
    expect(films.canPlayFilms()).toBe(false);
    vi.unstubAllGlobals();
  });
});
