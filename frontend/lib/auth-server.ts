import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export const USERNAME_RE = /^[a-z0-9][a-z0-9_.]{2,23}$/;
const EMAIL_SHAPE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
export const isEmail = (v: string) => v.length <= 254 && EMAIL_SHAPE.test(v);

export function adminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

/** Supabase client bound to the request cookies, so sign-in sets the session cookie. */
export function sessionClient() {
  const store = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            /* read-only context */
          }
        },
      },
    }
  );
}

/** Usernames live in user_metadata.username_lc. Scans pages of users; fine for a small user base. */
export async function findUserByUsername(admin: SupabaseClient, username: string): Promise<User | null> {
  const target = username.toLowerCase();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const hit = data.users.find((u) => u.user_metadata?.username_lc === target);
    if (hit) return hit;
    if (data.users.length < 1000) return null;
  }
  return null;
}

const hits = new Map<string, number[]>();
/** Best-effort per-key limiter (per server instance). */
export function tooMany(key: string, max = 15, windowMs = 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > max;
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}
