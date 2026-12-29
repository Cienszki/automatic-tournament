// The page under a match opened from a page outside the frame (an old section still to be rebuilt):
// Next has no page of the frame to keep there, so Terminarz stands under it.

import { notFound } from 'next/navigation';
import { loadSchedule } from './schedule/load';
import { StepPage } from './step-page';

export default async function UnderSheet({ params }: { params: Promise<{ tournamentSlug: string }> }) {
  const data = await loadSchedule((await params).tournamentSlug);
  if (!data) notFound();
  return <StepPage data={data} step={data.view.opening} />;
}
