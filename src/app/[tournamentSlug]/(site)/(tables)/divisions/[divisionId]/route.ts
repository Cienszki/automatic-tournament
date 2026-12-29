import { groupPlace, moved } from '../../old-addresses';

type Context = { params: Promise<{ tournamentSlug: string; divisionId: string }> };

/** Old address of one group or division, by its id: its page is at its name now. */
export async function GET(request: Request, { params }: Context) {
  const { tournamentSlug, divisionId } = await params;
  return moved(request, tournamentSlug, (shell) => groupPlace(shell, divisionId));
}
