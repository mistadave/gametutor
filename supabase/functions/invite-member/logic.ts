export type LinkRequest = { action: 'invite'; email: string } | { action: 'recovery'; userId: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseLinkRequest(body: unknown): LinkRequest | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null;
  const input = body as Record<string, unknown>;
  if (input.action === 'invite' && typeof input.email === 'string') {
    const email = input.email.trim().toLowerCase();
    return email.length <= 254 && EMAIL.test(email) ? { action: 'invite', email } : null;
  }
  if (input.action === 'recovery' && typeof input.userId === 'string' && UUID.test(input.userId)) {
    return { action: 'recovery', userId: input.userId.toLowerCase() };
  }
  return null;
}
