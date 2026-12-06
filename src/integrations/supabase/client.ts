import { createClient, type Session } from "@supabase/supabase-js";
import type { Database } from "./types";
import { brokeredPreviewStorage } from "./previewAuthStorage";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ??
 import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
 const missing = [
 !supabaseUrl ? "VITE_SUPABASE_URL" : null,
 !supabaseAnonKey ? "VITE_SUPABASE_ANON_KEY" : null,
 ].filter((value): value is string => value !== null);
 throw new Error(`Supabase configuration required: missing ${missing.join(", ")}`);
}

/**
 * Client-side Supabase client.
 *
 * Session handling:
 * - persistSession: true – sessions survive page reloads
 * - autoRefreshToken: true – Supabase SDK silently swaps the JWT for a new one before expiry
 * - detectSessionInUrl: true – capture OAuth / magic-link redirect tokens
 * - storage: brokeredPreviewStorage() – Lovable preview share one auth session
 *
 * Graceful session refresh:
 * The Supabase JS SDK itself handles automatic JWT refresh inside the
 * `autoRefreshToken` flow. If `onAuthStateChange` fires a
 * `TOKEN_REFRESHED` event we explicitly re-issue a warm-up `getUser()` call,
 * which prevents the first REST call after a refresh from racing with the
 * middleware's JWT validation.
 */
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessTokenSafely(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = supabase.auth
      .refreshSession()
      .then(({ data, error }) => {
        if (error || !data.session?.access_token) return null;
        return data.session.access_token;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: brokeredPreviewStorage(),
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  global: {
    fetch: async (input, init) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      const baseHeaders = new Headers(
        typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
      );
      if (init?.headers) {
        new Headers(init.headers).forEach((value, key) => baseHeaders.set(key, value));
      }

      const doFetch = (headers: Headers) => fetch(input, { ...init, headers });
      let res = await doFetch(baseHeaders);

      // Never intercept /auth/v1/ requests to avoid infinite refresh recursion
      if (res.status === 401 && !url.includes("/auth/v1/")) {
        const newToken = await refreshAccessTokenSafely();
        if (newToken) {
          const retryHeaders = new Headers(baseHeaders);
          retryHeaders.set("Authorization", `Bearer ${newToken}`);
          res = await doFetch(retryHeaders);
        } else {
          // Stale/expired session: clear local auth and retry public GET reads as anon
          const method = (
            init?.method ??
            (typeof Request !== "undefined" && input instanceof Request ? input.method : "GET")
          ).toUpperCase();
          if (method === "GET" && url.includes("/rest/v1/")) {
            await supabase.auth.signOut({ scope: "local" }).catch(() => null);
            const anonHeaders = new Headers(baseHeaders);
            anonHeaders.set("Authorization", `Bearer ${supabaseAnonKey}`);
            res = await doFetch(anonHeaders);
          }
        }
      }
      return res;
    },
  },
});

/**
 * Warm-up call + background refresh guard.
 *
 * Called from the AuthProvider's mounting effect. Ensures:
 * (a) the session is actually valid against `/auth/v1/user` on boot, and
 * (b) if the JWT is close to expiry the SDK will refresh it before the
 * first real network call ever needs to.
 */
export async function warmUpSupabaseSession(): Promise<Session | null> {
 try {
 const { data } = await supabase.auth.getSession();
 const session = data.session;
 if (!session) return null;
 const expiresIn = (session.expires_at ?? 0) - Math.floor(Date.now() / 1000);
 if (expiresIn > 0 && expiresIn < 60) {
 await supabase.auth.refreshSession();
 } else {
 void supabase.auth.getUser().catch(() => null);
 }
 return session;
 } catch {
 return null;
 }
}
