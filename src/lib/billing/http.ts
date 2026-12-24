/**
 * Shared bits for the billing routes: JSON errors in the repo's
 * `{ success: false, error }` shape, the signed-in user from a Supabase
 * access token, and a small per-IP rate limit.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

export function fail(status: number, error: string, extra: Record<string, unknown> = {}): Response {
  return json({ success: false, error, ...extra }, status);
}

export interface AuthUser {
  id: string;
  email: string | null;
}

export type VerifyToken = (token: string) => Promise<AuthUser | null>;

/** `Authorization: Bearer <token>` value, or null. */
export function bearerToken(req: Request): string | null {
  const h = req.headers.get('authorization') || '';
  const m = h.match(/^Bearer\s+(\S+)$/i);
  return m ? m[1] : null;
}

/**
 * Verifies a Supabase access token with the service-role client. The user id
 * always comes from the token, never from the request body.
 */
export function supabaseTokenVerifier(admin: SupabaseClient): VerifyToken {
  return async (token) => {
    try {
      const { data, error } = await admin.auth.getUser(token);
      if (error || !data?.user) return null;
      return { id: data.user.id, email: data.user.email ?? null };
    } catch {
      return null;
    }
  };
}

/**
 * Result of reading the optional user: `user` null for a guest; `invalid`
 * when a token was sent but does not verify (the routes answer 401 then,
 * rather than silently treating a signed-in buyer as a guest).
 */
export async function optionalUser(req: Request, verify: VerifyToken): Promise<{ user: AuthUser | null; invalid: boolean }> {
  const token = bearerToken(req);
  if (!token) return { user: null, invalid: false };
  const user = await verify(token);
  return { user, invalid: !user };
}

/**
 * In-memory sliding window per key (client IP). Serverless instances do not
 * share memory, so this is a speed bump against scripted guessing, not a
 * hard global limit.
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
    }
    return true;
  };
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd ? fwd.split(',')[0] : req.headers.get('x-real-ip') || 'unknown').trim();
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
