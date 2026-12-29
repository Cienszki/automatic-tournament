import { groupPlace, moved } from '../old-addresses';

type Context = { params: Promise<{ tournamentSlug: string }> };

/** Old address of the group tables; `?group=<id>` opened one of them. */
export async function GET(request: Request, { params }: Context) {
  return moved(request, (await params).tournamentSlug, (shell) => groupPlace(shell, new URL(request.url).searchParams.get('group')));
}
