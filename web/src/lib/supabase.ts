import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
const API_URL = process.env.NEXT_PUBLIC_API_URL?.trim() ?? "";

const looksPlaceholder = (v: string) => !v || /YOUR-PROJECT|your-anon-key|example/i.test(v);

// Problems with web/.env.local. Shown as a banner on the site and the staff login
// so a missing or placeholder value is obvious instead of failing silently.
export const configProblems: string[] = [
  looksPlaceholder(SUPABASE_URL) || !/^https?:\/\//.test(SUPABASE_URL)
    ? "NEXT_PUBLIC_SUPABASE_URL is missing or still a placeholder (expected https://<project>.supabase.co)."
    : "",
  looksPlaceholder(SUPABASE_ANON_KEY) ? "NEXT_PUBLIC_SUPABASE_ANON_KEY is missing or still a placeholder." : "",
  !API_URL ? "NEXT_PUBLIC_API_URL is missing (e.g. http://localhost:4000)." : "",
].filter(Boolean);

if (configProblems.length && typeof window !== "undefined") {
  console.error(
    "[careers-portal] Check web/.env.local, then restart `npm run dev`:\n- " + configProblems.join("\n- "),
  );
}

export const supabase = createClient(
  configProblems.length ? "https://not-configured.invalid" : SUPABASE_URL,
  SUPABASE_ANON_KEY || "not-configured",
  { auth: { flowType: "pkce", persistSession: true, detectSessionInUrl: false } },
);

export class ConfigError extends Error {}
export function assertConfigured() {
  if (configProblems.length) {
    throw new ConfigError(`Sign-in isn't set up yet. ${configProblems.join(" ")} Fix web/.env.local and restart the dev server.`);
  }
}

export const COMPANY_NAME = process.env.NEXT_PUBLIC_COMPANY_NAME ?? "Techforcz";
export const COMPANY_DOMAINS = (process.env.NEXT_PUBLIC_COMPANY_EMAIL_DOMAIN ?? "")
  .split(",")
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean);

export const isCompanyEmail = (email: string) =>
  COMPANY_DOMAINS.includes(email.split("@")[1]?.toLowerCase() ?? "");
