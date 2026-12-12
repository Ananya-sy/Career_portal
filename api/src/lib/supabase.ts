import { createClient } from "@supabase/supabase-js";
import { env } from "../env.js";

// Service role client: bypasses RLS. Never expose this key to the browser.
export const db = createClient(env.supabaseUrl, env.supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export const RESUME_BUCKET = "resumes";
