import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type TypedSupabaseClient = SupabaseClient<Database>;

/**
 * Checks whether the privileged service-role key is present in the server runtime
 * BEFORE touching the lazy Proxy in `@/integrations/supabase/client.server` (which throws if unset).
 */
export function hasServiceRoleKey(): boolean {
  const url =
    process.env.SUPABASE_URL || (import.meta.env && import.meta.env.VITE_SUPABASE_URL);
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(url && serviceKey);
}

/**
 * Safely resolves the single `supabaseAdmin` client when `SUPABASE_SERVICE_ROLE_KEY` is configured,
 * or returns `null` instead of throwing a 500 exception in environments lacking service-role env vars.
 */
export async function getAdminSupabaseOrNull(): Promise<TypedSupabaseClient | null> {
  if (!hasServiceRoleKey()) {
    return null;
  }
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return supabaseAdmin as unknown as TypedSupabaseClient;
  } catch {
    return null;
  }
}

/**
 * Resolves the best available server database client for RLS-compatible queries:
 * prefers `supabaseAdmin` when available, otherwise falls back cleanly to the authenticated user's client.
 */
export async function getServerDbClient(
  userSupabase: TypedSupabaseClient,
): Promise<{ db: TypedSupabaseClient; isAdminClient: boolean }> {
  const admin = await getAdminSupabaseOrNull();
  if (admin) {
    return { db: admin, isAdminClient: true };
  }
  return { db: userSupabase, isAdminClient: false };
}

/**
 * Resolves a server client suitable for public RPC calls (e.g., `lookup_certificate_public`):
 * uses `supabaseAdmin` when configured, otherwise uses the publishable anon key.
 */
export async function getPublicRpcClient(): Promise<TypedSupabaseClient | null> {
  const admin = await getAdminSupabaseOrNull();
  if (admin) return admin;

  const url =
    process.env.SUPABASE_URL || (import.meta.env && import.meta.env.VITE_SUPABASE_URL);
  const anonKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    (import.meta.env &&
      (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY));

  if (!url || !anonKey) return null;

  return createClient<Database>(url, anonKey, {
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
