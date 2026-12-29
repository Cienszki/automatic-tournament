import { render, screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { Component, type ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

vi.mock('@/lib/error-reporting', () => ({ reportComponentError: vi.fn() }));
beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

/** Stands for Next's boundary above the page. */
class Above extends Component<{ children: ReactNode }, { digest: string | null }> {
  state = { digest: null as string | null };
  static getDerivedStateFromError(e: Error & { digest?: string }) { return { digest: e.digest ?? 'none' }; }
  render() { return this.state.digest ?? this.props.children; }
}

it('shows its card for an error of the page', () => {
  const Broken = (): ReactNode => { throw new Error('broken'); };
  render(<Above><ErrorBoundary section="tournament"><Broken /></ErrorBoundary></Above>);
  expect(screen.getByRole('button', { name: /Try again/ })).toBeInTheDocument();
});

it('leaves a page that is not there to Next', () => {
  const Missing = (): ReactNode => notFound();
  const { container } = render(<Above><ErrorBoundary section="tournament"><Missing /></ErrorBoundary></Above>);
  expect(container).toHaveTextContent('NEXT_HTTP_ERROR_FALLBACK;404');
});
