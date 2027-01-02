import { act, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { toast } from '@/hooks/use-toast';
import { Toasts } from './Toasts';

it('brings the toasts with the first one, and shows that one', async () => {
  const { container } = render(<Toasts />);
  expect(container.innerHTML).toBe('');
  act(() => { toast({ title: 'Zalogowano' }); });
  expect(await screen.findByText('Zalogowano', {}, { timeout: 15_000 })).toBeTruthy();
}, 30_000);
