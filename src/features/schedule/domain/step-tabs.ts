// The steps as folder tabs. The step Terminarz opens on is the tab of `/schedule` itself, so the
// section's own address and that step are one place, marked as one. Pure.

import type { Place } from '@/features/site';
import type { ScheduleView } from './view';
import { stepName, type Translator } from './words';

export interface StepTab { key: string; place: Place; label: string; title?: string; group: string; dot: boolean }

export const stepTabs = (view: ScheduleView, t: Translator): StepTab[] => view.steps.map((s) => ({
  key: s.key,
  place: s.key === view.opening?.key ? { kind: 'schedule' } : { kind: 'schedule', step: s.key },
  label: stepName(t, s.name, view.season),
  ...(s.name.kind === 'days' ? { title: stepName(t, s.name, view.season, 'long') } : {}),
  group: s.group.kind === 'leg' ? `leg-${s.group.n}` : s.group.kind,
  dot: s.matches.some((m) => m.status === 'live'),
}));
