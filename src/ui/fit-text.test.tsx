// The text that shrinks until it fits, where every change of size takes a millisecond (reduced motion, site.css):
// a size is measured only once it is there.
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useFitText } from './fit-text';

/** The text is ten times as wide as its letters are tall; while a transition may run, it still has the size before. */
let shown = 100;
beforeEach(() => {
  const size = (el: HTMLElement) => { if (el.style.transitionProperty === 'none') shown = parseFloat(el.style.fontSize); return shown; };
  const as = (name: string, get: (el: HTMLElement) => number) => vi.spyOn(HTMLElement.prototype, name as 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) { return get(this); });
  for (const name of ['scrollWidth', 'scrollHeight', 'clientWidth']) if (!Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)) Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get: () => 0 });
  as('scrollWidth', (el) => size(el) * 10);
  as('scrollHeight', (el) => size(el));
  as('clientWidth', () => 300);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); shown = 100; });

function Name({ text }: { text: string }) {
  return <div ref={useFitText<HTMLDivElement>(text, 60, 8)} style={{ transitionProperty: 'color' }}>{text}</div>;
}

it('has the largest size that fits, not the smallest, and gives the element its transition back', () => {
  const { container } = render(<Name text="Adaś, ile za tę robotę?" />);
  const el = container.firstElementChild as HTMLElement;
  expect(parseFloat(el.style.fontSize)).toBeGreaterThan(29);
  expect(parseFloat(el.style.fontSize)).toBeLessThanOrEqual(30.1);
  expect(el.style.transitionProperty).toBe('color');
});
