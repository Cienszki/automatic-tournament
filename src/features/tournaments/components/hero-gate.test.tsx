// The home page's loading screen (HeroGate): only over hero videos, only on the first page of a
// visit, gone when every video signals, and never past its cap.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/image', () => ({ default: (props: { alt: string }) => <span role="img" aria-label={props.alt} /> }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/**
 * Fresh modules each time: "first page of the visit" is module state, as in a browser tab. The
 * stand-in video signals through the same fresh context module the gate provides.
 */
async function load() {
  vi.resetModules();
  const { HeroGate, HERO_GATE_MAX_MS } = await import('./HeroGate');
  const { useSignalHeroMediaReady } = await import('@/context/HeroMediaGateContext');
  function Video({ src }: { src: string }) {
    const signal = useSignalHeroMediaReady();
    return <button onClick={() => signal(src)}>{src}</button>;
  }
  return { HeroGate, HERO_GATE_MAX_MS, Video };
}

const loader = () => screen.queryByLabelText('Loading');

describe('HeroGate', () => {
  it('shows nothing over content when the hero has no video', async () => {
    const { HeroGate } = await load();
    render(<HeroGate videos={[]}><p>content</p></HeroGate>);
    expect(screen.getByText('content')).toBeTruthy();
    expect(loader()).toBeNull();
  });

  it('covers the hero until every video signals, then fades out', async () => {
    const { HeroGate, Video } = await load();
    render(<HeroGate videos={['a.mp4', 'b.mp4']}><Video src="a.mp4" /><Video src="b.mp4" /></HeroGate>);
    expect(loader()).not.toBeNull();
    act(() => screen.getByText('a.mp4').click());
    expect(loader()).not.toBeNull();
    act(() => screen.getByText('b.mp4').click());
    act(() => { vi.advanceTimersByTime(400); });
    expect(loader()).toBeNull();
  });

  it('never stays past the cap, and the cap is also a CSS animation for before JavaScript runs', async () => {
    const { HeroGate, HERO_GATE_MAX_MS, Video } = await load();
    const { container } = render(<HeroGate videos={['slow.mp4']}><Video src="slow.mp4" /></HeroGate>);
    expect((container.querySelector('[style*="hero-gate-out"]') as HTMLElement).style.animation).toContain(`${HERO_GATE_MAX_MS}ms`);
    act(() => { vi.advanceTimersByTime(HERO_GATE_MAX_MS + 400); });
    expect(loader()).toBeNull();
  });

  it('stays hidden when a video signals after the cap', async () => {
    const { HeroGate, HERO_GATE_MAX_MS, Video } = await load();
    const { container } = render(<HeroGate videos={['late.mp4']}><Video src="late.mp4" /></HeroGate>);
    act(() => { vi.advanceTimersByTime(HERO_GATE_MAX_MS + 100); });
    act(() => screen.getByText('late.mp4').click());
    // The cap's animation (which hides it in a browser) is still on, so the gate does not reappear.
    expect(container.querySelector('[style*="hero-gate-out"]')).not.toBeNull();
    act(() => { vi.advanceTimersByTime(400); });
    expect(loader()).toBeNull();
  });

  it('ends only with its own cap animation, not one that bubbles up from inside', async () => {
    const { HeroGate, Video } = await load();
    const { container } = render(<HeroGate videos={['a.mp4']}><Video src="a.mp4" /></HeroGate>);
    const gate = container.querySelector('[style*="hero-gate-out"]') as HTMLElement;
    // React listens under the name the environment supports; jsdom has no AnimationEvent.
    const end = (el: Element) => act(() => { for (const type of ['animationend', 'webkitAnimationEnd']) fireEvent(el, new Event(type, { bubbles: true })); });
    end(gate.querySelector('div') as HTMLElement);
    expect(loader()).not.toBeNull();
    end(gate);
    expect(loader()).toBeNull();
  });

  it('does not come back on a later page of the same visit', async () => {
    const { HeroGate, Video } = await load();
    const first = render(<HeroGate videos={[]}><p>teams</p></HeroGate>);
    first.unmount();
    render(<HeroGate videos={['a.mp4']}><Video src="a.mp4" /></HeroGate>);
    expect(loader()).toBeNull();
  });
});
