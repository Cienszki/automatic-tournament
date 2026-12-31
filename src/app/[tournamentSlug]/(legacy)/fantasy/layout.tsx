import { featureOnly } from '../feature-only';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

/** Fantasy, only where the organizer has it. */
export default async function FantasyLayout({ children, params }: Props) {
  await featureOnly(params, 'fantasy');
  return children;
}
