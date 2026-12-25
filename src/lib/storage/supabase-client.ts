import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";

/**
 * Creates a server-side Supabase client using the latest Publishable Key
 * (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) or legacy anon fallback.
 * Returns null if Supabase credentials are not configured.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  const { supabaseUrl, supabasePublishableKey } = getServerEnv();
  if (!supabaseUrl || !supabasePublishableKey) return null;

  return createClient(supabaseUrl, supabasePublishableKey, {
    auth: { persistSession: false },
  });
}
