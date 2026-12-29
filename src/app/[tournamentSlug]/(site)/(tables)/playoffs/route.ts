import { moved, playoffsPlace } from '../old-addresses';

type Context = { params: Promise<{ tournamentSlug: string }> };

/** Old address of the playoffs: the bracket, or the LAN of a Swiss tournament. */
export async function GET(request: Request, { params }: Context) {
  return moved(request, (await params).tournamentSlug, playoffsPlace);
}
