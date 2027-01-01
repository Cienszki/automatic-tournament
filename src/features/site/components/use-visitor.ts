'use client';

// Who is looking, asked for after the page is shown (as the bell is, WP-08), never in the static
// HTML: the visitor's team and roles from PostgreSQL (/api/v1/me/places), and, while the old site
// keeps them in Firestore, its admin and caster checks (/api/checkAdmin, /api/casters), which the
// old navbar and home page ask too. Asked once per visitor and tournament: the frame's layout stays
// mounted across moves.

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { checkIfAdmin } from '@/lib/auth';
import { GUEST, type Visitor } from '../domain/navigation';

export interface VisitorView {
  /** What the rail shows by (the team, the caster's corner). */
  places: Visitor;
  /** Signed in: the account shows the avatar and its menu. */
  signedIn: boolean;
  /** Panel organizatora in the account menu. */
  staff: boolean;
  /** Kącik castera in the account menu: a caster, or the staff, who may use the caster's tools too. */
  casterTools: boolean;
  steamId: string | null;
}

const NOBODY: VisitorView = { places: GUEST, signedIn: false, staff: false, casterTools: false, steamId: null };

interface PlacesAnswer { team: { id: string; slug: string; rival: string | null; captain: boolean; asked: string[] } | null; caster: boolean; staff: boolean; steamId: string | null }

async function json<T>(request: Promise<Response>): Promise<T | null> {
  try {
    const r = await request;
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export function useVisitorPlaces(tournamentId: string): VisitorView {
  const { user } = useAuth();
  const [view, setView] = useState<VisitorView>(NOBODY);
  useEffect(() => {
    if (!user) { setView(NOBODY); return; }
    let stop = false;
    setView({ ...NOBODY, signedIn: true });
    void (async () => {
      const headers = { Authorization: `Bearer ${await user.getIdToken()}` };
      const id = encodeURIComponent(tournamentId);
      const [mine, admin, caster] = await Promise.all([
        json<PlacesAnswer>(fetch(`/api/v1/me/places?tournamentId=${id}`, { headers })),
        checkIfAdmin(user, tournamentId).catch(() => false),
        json<{ caster?: boolean }>(fetch(`/api/casters?t=${id}&check=1`, { headers })),
      ]);
      if (stop) return;
      const isCaster = !!mine?.caster || !!caster?.caster;
      const staff = !!mine?.staff || admin;
      setView({
        places: { team: mine?.team ? { id: mine.team.id, slug: mine.team.slug, rival: mine.team.rival, captain: mine.team.captain, asked: mine.team.asked } : null, caster: isCaster, task: false },
        signedIn: true, staff, casterTools: isCaster || staff, steamId: mine?.steamId ?? null,
      });
    })();
    return () => { stop = true; };
  }, [user, tournamentId]);
  return view;
}
