import { moved } from '../old-addresses';

type Context = { params: Promise<{ tournamentSlug: string }> };

/** Old address of the division tables. */
export async function GET(request: Request, { params }: Context) {
  return moved(request, (await params).tournamentSlug, async () => ({ kind: 'tables' }));
}
