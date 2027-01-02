// src/app/api/register-pdl-team/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { registerPDLTeam, PDLTeamRegistrationData } from '@/lib/pdl-registration-actions';
import { getAdminAuth, ensureAdminInitialized } from '@/server/lib/admin';
import { checkRateLimit, type RateLimit } from '@/platform/http';
import { captainDiscord } from '@/server/accounts/discord-gate';

const LIMIT: RateLimit = {
  name: 'register-pdl-team', limit: 10, windowMs: 60 * 60_000,
  message: 'Registration limit reached. You can submit up to 10 times per hour.',
};

/**
 * POST /api/register-pdl-team
 * 
 * Register a new PDL team (tournament-scoped, no MMR requirements)
 * 
 * Request body:
 * {
 *   "tournamentId": "pdl-s1",
 *   "name": "Team Name",
 *   "tag": "TAG",
 *   "discordUsername": "captain_discord",
 *   "motto": "We are the best!",
 *   "logoUrl": "https://storage.../logo.png",
 *   "captainId": "firebase_uid",
 *   "players": [...],
 *   "coach": {...}
 * }
 */
export async function POST(req: NextRequest) {
    try {
        // Verify authentication
        const authHeader = req.headers.get('Authorization');
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json(
                { success: false, message: 'Unauthorized: Missing authentication token' },
                { status: 401 }
            );
        }

        const token = authHeader.split('Bearer ')[1];
        let authenticatedUserId: string;

        try {
            ensureAdminInitialized();
            const decodedToken = await getAdminAuth().verifyIdToken(token);
            authenticatedUserId = decodedToken.uid;
        } catch (authError) {
            console.error('[API] Token verification failed:', authError);
            return NextResponse.json(
                { success: false, message: 'Unauthorized: Invalid authentication token' },
                { status: 401 }
            );
        }

        const rateLimitRes = await checkRateLimit(req, LIMIT, { user: authenticatedUserId });
        if (rateLimitRes) return rateLimitRes;

        const body = await req.json();

        // Security check: Ensure the captainId matches the authenticated user
        if (body.captainId !== authenticatedUserId) {
            console.error(`[API] Security violation: User ${authenticatedUserId} tried to register team with captainId ${body.captainId}`);
            return NextResponse.json(
                { success: false, message: 'Unauthorized: You can only register a team for yourself' },
                { status: 403 }
            );
        }

        // Extract tournament ID (default to pdl-s1)
        const tournamentId = body.tournamentId || 'pdl-s1';

        // Prepare registration data
        const teamData: PDLTeamRegistrationData = {
            name: body.name,
            tag: body.tag,
            discordUsername: body.discordUsername,
            motto: body.motto,
            logoUrl: body.logoUrl,
            captainId: body.captainId,
            players: body.players,
            coach: body.coach,
            // Swiss: one self-reported team average used only for seeding.
            // Range-validated in validateTeamData, since this route is otherwise
            // the only gate between a crafted POST and the pairing engine.
            ...(body.seedMmr !== undefined ? { seedMmr: Number(body.seedMmr) } : {}),
        };

        // NOTE: body.mmrCap is deliberately not forwarded. The client has always
        // sent it and registerPDLTeam has always handled it, but this route never
        // passed it through, so team.mmrCap has never been written. Nothing reads
        // that field today, so wiring it up is left as a separate decision rather
        // than changing MMR-limited behaviour as a side effect of Swiss work.

        // Validate required fields
        if (!teamData.name || !teamData.tag || !teamData.captainId || !teamData.logoUrl) {
            return NextResponse.json(
                {
                    success: false,
                    message: 'Missing required fields',
                },
                { status: 400 }
            );
        }

        // Discord: the linked account's name wins over the typed one; the organizer's membership rule
        const discord = await captainDiscord(authenticatedUserId, tournamentId);
        if ('error' in discord) return NextResponse.json({ success: false, message: discord.error }, { status: 403 });
        if (discord.username) teamData.discordUsername = discord.username;

        // Call registration function
        const result = await registerPDLTeam(tournamentId, teamData);

        // Return result
        if (result.success) {
            return NextResponse.json(result, { status: 200 });
        } else {
            return NextResponse.json(result, { status: 400 });
        }

    } catch (error: any) {
        console.error('[API] PDL registration error:', error);
        return NextResponse.json(
            {
                success: false,
                message: error?.message || 'Registration failed',
            },
            { status: 500 }
        );
    }
}
