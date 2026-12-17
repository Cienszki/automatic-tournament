'use client';

// The caster corner (/[slug]/caster): everything a caster needs to talk about a series as if
// they had followed the whole tournament, laid out as one board (built from the brief in
// src/lib/caster-corner/brief.ts). Casters and admins of the tournament only — anyone else can ask
// to cast. The owner kept this version, the first of five prototypes (2026-12-03, WP-70).

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTournament } from '@/context/TournamentContext';
import { C, useHeaderFont } from '@/components/stats-lab/kit';
import { FitStage } from '@/components/team/ui';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CornerProvider } from './data';
import V1Board from './versions/V1Board';

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="h-full flex flex-col items-center justify-center gap-5 text-center px-6" style={{ color: C.muted }}>{children}</div>;
}

/** Not a caster: one click asks the organisers */
function AskToCast({ error }: { error: string }) {
  const { user } = useAuth();
  const { tournament } = useTournament();
  const font = useHeaderFont();
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [msg, setMsg] = useState<string | null>(null);
  const send = async () => {
    setState('busy'); setMsg(null);
    try {
      const r = await fetch('/api/caster-requests', { method: 'POST', headers: { Authorization: `Bearer ${await user!.getIdToken()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ t: tournament!.id }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Nie udało się wysłać zgłoszenia');
      setState('sent');
    } catch (e) { setMsg((e as Error).message); setState('idle'); }
  };
  return (
    <Centered>
      <div className="font-logik-extended-bold uppercase text-[28px]" style={{ color: C.heading, ...font }}>{error}</div>
      {state === 'sent' ? <div className="text-[15px]">Zgłoszenie wysłane. Dostaniesz powiadomienie, gdy organizatorzy je przyjmą.</div> : (
        <button type="button" onClick={send} disabled={state === 'busy'} className="rounded-full px-8 py-3 font-bold uppercase tracking-widest text-white text-[13px] disabled:opacity-50" style={{ background: C.primary }}>
          Zgłoś się na castera
        </button>
      )}
      {msg && <div className="text-[13px] font-bold" style={{ color: C.loss }}>{msg}</div>}
    </Centered>
  );
}

export default function CasterCorner() {
  const { user, loading, signIn } = useAuth();
  const font = useHeaderFont();
  const frame = (children: React.ReactNode) => <div className="w-full" style={{ height: 'calc(100svh - 3.5rem)' }}>{children}</div>;
  if (loading) return null;
  if (!user) {
    return frame(
      <Centered>
        <button type="button" onClick={signIn} className="rounded-full px-10 py-4 font-logik-extended-bold uppercase tracking-widest text-white text-[15px]" style={{ background: C.primary, ...font }}>Zaloguj się</button>
      </Centered>,
    );
  }
  return frame(
    <TooltipProvider delayDuration={120}>
      <CornerProvider fallback={s => (
        s.state === 'denied' ? <AskToCast error={s.error} />
          : s.state === 'error' ? <Centered><span style={{ color: C.loss }}>{s.error}</span></Centered>
          : <Centered><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2" style={{ borderColor: C.primary }} /></Centered>
      )}>
        {() => <FitStage><V1Board /></FitStage>}
      </CornerProvider>
    </TooltipProvider>,
  );
}

