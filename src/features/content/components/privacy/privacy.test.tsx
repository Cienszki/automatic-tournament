import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PrivacyView } from './PrivacyPolicy';

describe('Prywatność', () => {
  it('has the ten sections of the policy, each led to from the contents, and its date at the top', () => {
    const { container } = render(<PrivacyView title="Prywatność" />);
    const sections = [...container.querySelectorAll('section')];
    expect(sections).toHaveLength(10);
    expect([...container.querySelectorAll('nav a')].map((a) => a.getAttribute('href'))).toEqual(sections.map((s) => `#${s.id}`));
    expect(sections.every((s) => (s.textContent ?? '').length > 200)).toBe(true);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Prywatność');
    expect(container.querySelector('article')?.firstElementChild).toHaveTextContent('Ostatnia aktualizacja: 12 stycznia 2026');
  });
});
