// The page Next sends for a 500 (src/pages/500.tsx). Its test stands here, because every file in src/pages is a page.

import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import ServerErrorPage, { config, getStaticProps } from '@/pages/500';

it('says in Polish that the page did not come, leads on, and needs no script', () => {
  const { container } = render(<ServerErrorPage {...getStaticProps().props} />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Nie udało się wczytać strony');
  expect(container.querySelector('main')!.lang).toBe('pl');
  // Not by role: the empty address, which is the one that failed, is no link to testing-library.
  expect([...container.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['Spróbuj ponownie', ''], ['Strona główna', '/']]);
  expect(config.unstable_runtimeJS).toBe(false);
});
