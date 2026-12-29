import { render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Moved } from './Moved';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

it('an address that only looks readable goes on to the readable one, without a step back to it', () => {
  render(<Moved to="/liga/teams/alfa" />);
  expect(router.replace).toHaveBeenCalledExactlyOnceWith('/liga/teams/alfa', { scroll: false });
});
