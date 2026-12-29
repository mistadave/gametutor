import { withSupabase } from '@supabase/server';
import { parseLinkRequest } from './logic.ts';

interface AccountRow {
  user_id: string;
  email: string | null;
  joined_at: string | null;
}

const noStore = { 'Cache-Control': 'no-store' };
const fail = (status: number, code: string) => Response.json({ code }, { status, headers: noStore });

export default {
  fetch: withSupabase({ auth: 'user' }, async (request, context) => {
    if (request.method !== 'POST') return fail(405, 'method_not_allowed');
    const input = parseLinkRequest(await request.json().catch(() => null));
    if (!input) return fail(400, 'invalid_request');

    // The caller's own session reaches this function. Check the current database role before
    // touching the privileged client, so a JWT from before suspension cannot grant access.
    const list = await context.supabase.rpc('admin_list_accounts');
    if (list.error) {
      if (list.error.code === '42501') return fail(403, 'not_admin');
      if (list.status === 401) return fail(401, 'unauthorized');
      return fail(500, 'failed');
    }
    const rows = list.data as AccountRow[];
    const account = rows.find((row) => input.action === 'invite'
      ? row.email?.toLowerCase() === input.email
      : row.user_id === input.userId);
    const joined = Boolean(account?.joined_at);
    if (input.action === 'invite' && joined) return fail(409, 'already_member');

    const email = input.action === 'invite' ? input.email : account?.email;
    if (!email) return fail(404, 'no_such_account');

    // An unconfirmed account gets a replacement invite, which supersedes its earlier invite.
    // A confirmed account can only renew through recovery, whether or not it has finished joining.
    let type: 'invite' | 'recovery' = joined ? 'recovery' : 'invite';
    let earlier = account !== undefined;
    let link = await context.supabaseAdmin.auth.admin.generateLink({ type, email });
    // Two first invites at the same moment: the auth server fails the slower one with a plain 500 (auth-js drops its code).
    // The account exists by then, so a second try renews it.
    if (type === 'invite' && link.error?.status === 500) {
      earlier = true;
      link = await context.supabaseAdmin.auth.admin.generateLink({ type, email });
    }
    if (type === 'invite' && link.error?.code === 'email_exists') {
      type = 'recovery';
      earlier = true;
      link = await context.supabaseAdmin.auth.admin.generateLink({ type, email });
    }
    if (link.error || !link.data.properties?.hashed_token || !link.data.user?.id) return fail(500, 'failed');

    return Response.json({
      userId: link.data.user.id,
      tokenHash: link.data.properties.hashed_token,
      type,
      joined,
      earlier,
    }, { headers: noStore });
  }),
};
