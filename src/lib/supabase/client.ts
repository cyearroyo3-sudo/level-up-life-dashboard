import { createBrowserClient } from "@supabase/ssr";

// Table row types live in @/lib/types/database and are applied at each call
// site (see e.g. src/app/dashboard/page.tsx) rather than as a client generic,
// since the installed supabase-js version's generated-types shape is still
// evolving between versions.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
