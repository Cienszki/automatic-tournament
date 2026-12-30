// The notes over the pages: under the pointer, and under a finger.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Tips } from './Tips';

const followed = vi.fn();
function Page() {
  const root = useRef<HTMLDivElement>(null);
  return (
    <div ref={root} className="site">
      <button type="button" data-tip="Średnio 5000">MMR</button>
      <a href="#koty" data-tip="Koty" data-tip-tap="" onClick={(e) => { e.preventDefault(); followed(); }}>herb</a>
      <a href="#psy"><span data-tip="Psy">nazwa</span></a>
      <Tips root={root} />
    </div>
  );
}
const point = (el: Element, type: string, pointerType: string) => {
  fireEvent(el, Object.assign(new MouseEvent(type, { bubbles: true }), { pointerType }));
  act(() => { vi.advanceTimersByTime(200); });
};
const note = () => screen.queryByRole('tooltip')?.textContent ?? null;

beforeEach(() => { vi.useFakeTimers(); followed.mockReset(); render(<Page />); });
afterEach(() => { vi.useRealTimers(); });

describe('the notes', () => {
  it('open under the pointer, and Escape closes the note alone', () => {
    const fact = screen.getByRole('button');
    point(fact, 'pointerover', 'mouse');
    expect(note()).toBe('Średnio 5000');
    expect(fact.getAttribute('aria-describedby')).toBe(screen.getByRole('tooltip').id);
    const page = vi.fn();
    window.addEventListener('keydown', page);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(note()).toBeNull();
    expect(page).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(page).toHaveBeenCalledTimes(1);
    window.removeEventListener('keydown', page);
  });

  it('say the name of a crest at a finger’s first tap; the second one follows it', () => {
    const crest = screen.getByText('herb');
    const tap = () => { point(crest, 'pointerdown', 'touch'); fireEvent.click(crest); act(() => { vi.advanceTimersByTime(200); }); };
    tap();
    expect([note(), followed.mock.calls.length]).toEqual(['Koty', 0]);
    tap();
    expect(followed).toHaveBeenCalledTimes(1);
  });

  it('leave a link’s own words to the link under a finger', () => {
    point(screen.getByText('nazwa'), 'pointerdown', 'touch');
    expect(note()).toBeNull();
  });
});
