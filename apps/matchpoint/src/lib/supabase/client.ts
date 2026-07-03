'use client';

import { createBrowserClient } from '@supabase/ssr';

/**
 * Browser Supabase client (singleton per tab).
 * Used inside client components, React Query hooks and realtime channels.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

let browserClient: ReturnType<typeof createClient> | undefined;

export function getSupabaseBrowserClient() {
  if (!browserClient) browserClient = createClient();
  return browserClient;
}
