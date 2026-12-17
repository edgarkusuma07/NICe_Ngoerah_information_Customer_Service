import { createClient } from "@supabase/supabase-js";
import type { Database } from "../lib/database.types";

export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Isi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env.local");
  return createClient<Database>(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
