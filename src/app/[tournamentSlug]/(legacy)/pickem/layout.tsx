import { featureOnly } from '../feature-only';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

/** Pick'em, only where the organizer has it. */
export default async function PickemLayout({ children, params }: Props) {
  await featureOnly(params, 'pickem');
  return children;
}
