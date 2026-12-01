// The old admin panel is not offered where this app renders it: its saves would write Firestore
// documents (imported tournaments keep their Firestore ids) from the adapter's values.
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { TournamentProvider } from '@/context/TournamentContext';
import type { TournamentConfig } from '@/types/tournament';
import messages from '../../../../messages/pl.json';

const updateDoc = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }), usePathname: () => '/pdl-s2/admin', useSearchParams: () => new URLSearchParams() }));
vi.mock('@/lib/firebase', () => ({ db: {}, auth: {}, storage: {}, functions: {} }));
vi.mock('firebase/firestore', async (importOriginal) => ({ ...(await importOriginal<object>()), updateDoc, setDoc: updateDoc, addDoc: updateDoc, deleteDoc: updateDoc }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: { uid: 'admin', getIdToken: async () => 't' }, loading: false }) }));
vi.mock('@/lib/auth', () => ({ checkIfAdmin: async () => true }));

const tournament = { id: 'iqsu1EY1Bj7zAeRYjTkj', slug: 'pdl-s2', name: 'PDL S2', type: 'swiss', status: 'active', theme: {} } as unknown as TournamentConfig;

async function renderAdmin() {
  const { default: AdminPage } = await import('@/app/[tournamentSlug]/(legacy)/admin/page');
  return render(
    <NextIntlClientProvider locale="pl" messages={messages}>
      <TournamentProvider tournament={tournament}><AdminPage /></TournamentProvider>
    </NextIntlClientProvider>,
  );
}

describe('the old admin panel rendered by this app', () => {
  it('shows a notice instead of the panel, with no tab to save from', async () => {
    await renderAdmin();
    expect(screen.getByText(messages.legacyAdmin.title)).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(updateDoc).not.toHaveBeenCalled();
  }, 30_000);

  it('links to the panel on the old site when the build knows its address', async () => {
    const { LegacyAdminNotice } = await import('./LegacyAdminNotice');
    render(
      <NextIntlClientProvider locale="pl" messages={messages}>
        <TournamentProvider tournament={tournament}><LegacyAdminNotice legacyOrigin="https://old.example" /></TournamentProvider>
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole('link', { name: messages.legacyAdmin.open }).getAttribute('href')).toBe('https://old.example/pdl-s2/admin');
  });
});
