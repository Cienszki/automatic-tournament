// What is open over the page on a phone and the history: Back closes the newest first, closing in any
// other way leaves no entry behind, and a move takes the entry's place. And the drag that closes a sheet.
import { act, fireEvent, render, renderHook } from '@testing-library/react';
import { useRef, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closeLayers, moveFromLayers, useBackCloses, useLayer } from './layers';
import { useSheetDrag } from './use-sheet-drag';

let phone = true;
let page = 0;
beforeEach(() => {
  phone = true;
  vi.stubGlobal('matchMedia', () => ({ matches: phone }));
  // Every test starts on a page of its own, so no entry of the one before is above it.
  window.history.pushState({ page: (page += 1) }, '', `/liga/p${page}`);
});
afterEach(() => { vi.unstubAllGlobals(); });

const settled = () => act(() => new Promise<void>((r) => { setTimeout(r, 80); }));
const at = () => window.history.state as { page?: number; siteLayer?: string };
const back = async () => { window.history.back(); await settled(); };

/** Two things that open over each other, as the sheet of places and the account do. */
function layers() {
  const [a, b] = [vi.fn(), vi.fn()];
  const view = renderHook(({ on }: { on: [boolean, boolean] }) => { useBackCloses(); useLayer(on[0], a); useLayer(on[1], b); }, { initialProps: { on: [false, false] } });
  return { a, b, set: (...on: [boolean, boolean]) => view.rerender({ on }), show: async (...on: [boolean, boolean]) => { view.rerender({ on }); await settled(); }, unmount: view.unmount };
}

describe('Back', () => {
  it('closes what is open, the newest first, and stays on the page', async () => {
    const { a, b, show, unmount } = layers();
    await show(true, false);
    await show(true, true);
    expect(at()).toMatchObject({ page, siteLayer: expect.any(String) });
    await back();
    expect([a.mock.calls, b.mock.calls]).toEqual([[], [[false]]]);
    await show(true, false);
    await back();
    expect(a).toHaveBeenCalledExactlyOnceWith(false);
    expect(at()).toEqual({ page });
    expect(window.location.pathname).toBe(`/liga/p${page}`);
    unmount();
  });

  it('finds no entry of what was closed in another way, alone or with what was over it', async () => {
    const { show, unmount } = layers();
    await show(true, false);
    await show(false, false);
    expect(at()).toEqual({ page });
    await show(true, false);
    await show(true, true);
    await show(false, false);
    expect(at()).toEqual({ page });
    unmount();
  });

  it('closes what opens while the entry of something just closed is still leaving', async () => {
    const { a, b, set, show, unmount } = layers();
    await show(true, false);
    // Closed, and the step back is asked for; the browser has not gone it yet.
    set(false, false);
    await Promise.resolve();
    set(false, true);
    await settled();
    expect(at()).toMatchObject({ page, siteLayer: expect.any(String) });
    await back();
    expect([a.mock.calls, b.mock.calls]).toEqual([[], [[false]]]);
    expect(at()).toEqual({ page });
    expect(window.location.pathname).toBe(`/liga/p${page}`);
    unmount();
  });

  it('finds nothing of what opened and closed while the history was moving', async () => {
    const { a, b, set, show, unmount } = layers();
    await show(true, false);
    for (const on of [false, true, false]) { set(false, on); await Promise.resolve(); }
    await settled();
    expect([a.mock.calls, b.mock.calls]).toEqual([[], []]);
    expect(at()).toEqual({ page });
    unmount();
  });

  it('is only a page’s on a computer', async () => {
    phone = false;
    const { show, unmount } = layers();
    await show(true, false);
    expect(at()).toEqual({ page });
    unmount();
  });
});

describe('a move', () => {
  it('goes on as it is when nothing is open', () => {
    const move = vi.fn();
    moveFromLayers(move);
    expect(move).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('closes what is open at once and takes the place of its entry', async () => {
    const { a, b, show, unmount } = layers();
    await show(true, false);
    await show(true, true);
    const move = vi.fn(() => window.history.replaceState({ page: 'next' }, '', '/liga/next'));
    // Next listens to the history too, after the frame does, and drops a move that began before it heard.
    const heard = vi.fn(() => expect(move).not.toHaveBeenCalled());
    window.addEventListener('popstate', heard, { once: true });
    moveFromLayers(move);
    await settled();
    expect(heard).toHaveBeenCalledOnce();
    expect([a, b].map((f) => f.mock.calls)).toEqual([[[true]], [[true]]]);
    expect(move).toHaveBeenCalledExactlyOnceWith(true);
    await show(false, false);
    expect(window.location.pathname).toBe('/liga/next');
    await back();
    expect(at()).toEqual({ page });
    unmount();
  });

  it('waits for the history when something was closed that very moment', async () => {
    const { show, unmount } = layers();
    await show(true, false);
    const move = vi.fn();
    const shown = show(false, false);
    await Promise.resolve();
    moveFromLayers(move);
    expect(move).not.toHaveBeenCalled();
    await shown;
    expect(move).toHaveBeenCalledExactlyOnceWith(false);
    expect(at()).toEqual({ page });
    unmount();
  });

  it('takes the entry of what was closed in the same step', async () => {
    const { show, unmount } = layers();
    await show(true, false);
    const move = vi.fn(() => window.history.replaceState({ page: 'next' }, '', '/liga/next'));
    closeLayers();
    moveFromLayers(move);
    await settled();
    expect(move).toHaveBeenCalledExactlyOnceWith(true);
    expect(window.location.pathname).toBe('/liga/next');
    await show(false, false);
    unmount();
  });

  it('to the place the visitor is at only closes what is open', async () => {
    const { a, b, show, unmount } = layers();
    expect(closeLayers()).toBe(false);
    await show(true, false);
    await show(true, true);
    expect(closeLayers()).toBe(true);
    await settled();
    expect([a, b].map((f) => f.mock.calls)).toEqual([[[true]], [[true]]]);
    expect(at()).toEqual({ page });
    unmount();
  });
});

describe('a finger on a sheet', () => {
  const close = vi.fn();
  function Sheet() {
    const sheet = useRef<HTMLDivElement>(null);
    useSheetDrag(sheet, '.head', close);
    return <div ref={sheet} data-testid="sheet"><div className="head">nagłówek</div><div className="body"><p>treść</p></div></div>;
  }
  let now = 0;
  beforeEach(() => { close.mockReset(); now = 0; vi.spyOn(performance, 'now').mockImplementation(() => now); });
  afterEach(() => { vi.restoreAllMocks(); });

  /** Pulls from `el` by each of `steps` in turn over `ms`, and lets go. */
  function pull(view: ReturnType<typeof render>, text: string, steps: [number, number][], ms = 1000) {
    const el = view.getByText(text);
    const sheet = view.getByTestId('sheet');
    fireEvent.touchStart(el, { touches: [{ clientX: 100, clientY: 100 }] });
    for (const [x, y] of steps) fireEvent.touchMove(el, { touches: [{ clientX: 100 + x, clientY: 100 + y }] });
    const pulled = sheet.style.getPropertyValue('--pulled');
    now += ms;
    fireEvent.touchEnd(el);
    return { pulled, after: sheet.style.getPropertyValue('--pulled') };
  }

  it('pulls it along, and closes it from far enough', () => {
    const view = render(<Sheet />);
    expect(pull(view, 'nagłówek', [[0, 20], [0, 60]])).toEqual({ pulled: '60px', after: '' });
    expect(close).not.toHaveBeenCalled();
    expect(pull(view, 'nagłówek', [[0, 20], [0, 120]])).toEqual({ pulled: '120px', after: '120px' });
    expect(close).toHaveBeenCalledOnce();
  });

  it('closes it with a short throw', () => {
    pull(render(<Sheet />), 'nagłówek', [[0, 20], [0, 60]], 60);
    expect(close).toHaveBeenCalledOnce();
  });

  it('is a tap when it hardly moves, and the content’s own when it goes up or sideways', () => {
    const view = render(<Sheet />);
    for (const steps of [[[0, 4]], [[0, -20], [0, 120]], [[30, 10], [30, 120]]] as [number, number][][]) expect(pull(view, 'nagłówek', steps).pulled).toBe('');
    expect(close).not.toHaveBeenCalled();
  });

  it('pulls it by its content only while that stands at its top', () => {
    const view = render(<Sheet />);
    const body = view.container.querySelector('.body')!;
    body.scrollTop = 40;
    expect(pull(view, 'treść', [[0, 120]]).pulled).toBe('');
    body.scrollTop = 0;
    expect(pull(view, 'treść', [[0, 120]]).pulled).toBe('120px');
    expect(close).toHaveBeenCalledOnce();
  });

  it('is the upper sheet’s alone when that is drawn in the head of another, and there the list’s while it is scrolled', () => {
    const [lower, upper] = [vi.fn(), vi.fn()];
    function Nested({ name, onClose, children }: { name: string; onClose: () => void; children?: ReactNode }) {
      const sheet = useRef<HTMLDivElement>(null);
      useSheetDrag(sheet, '.head', onClose);
      return <dialog open><div ref={sheet} data-testid={name}><div className="head">{`głowa ${name}`}{children}</div><div className="body"><p>{`lista ${name}`}</p></div></div></dialog>;
    }
    const view = render(<Nested name="dolny" onClose={lower}><Nested name="górny" onClose={upper} /></Nested>);
    const pulled = (text: string, by: number) => {
      const el = view.getByText(text);
      fireEvent.touchStart(el, { touches: [{ clientX: 100, clientY: 100 }] });
      fireEvent.touchMove(el, { touches: [{ clientX: 100, clientY: 100 + by }] });
      const both = ['dolny', 'górny'].map((x) => view.getByTestId(x).style.getPropertyValue('--pulled'));
      now += 1000;
      fireEvent.touchEnd(el);
      return both;
    };
    const list = view.getByText('lista górny').parentElement!;
    list.scrollTop = 40;
    expect(pulled('lista górny', 120)).toEqual(['', '']);
    list.scrollTop = 0;
    expect(pulled('lista górny', 120)).toEqual(['', '120px']);
    expect(pulled('głowa górny', 120)).toEqual(['', '120px']);
    expect(upper).toHaveBeenCalledTimes(2);
    expect(lower).not.toHaveBeenCalled();
    expect(pulled('lista dolny', 120)[0]).toBe('120px');
    expect(lower).toHaveBeenCalledOnce();
  });

  it('pulls nothing on a computer', () => {
    phone = false;
    expect(pull(render(<Sheet />), 'nagłówek', [[0, 120]]).pulled).toBe('');
  });
});
