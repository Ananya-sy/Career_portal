import { env } from "../env.js";
import { db } from "./supabase.js";

// Reads a JWT's payload WITHOUT verifying it. Only used to explain errors in the logs.
export function peekJwt(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    return JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

// "https://abcd.supabase.co" -> "abcd"
export function projectRef(url: string): string | null {
  try {
    const host = new URL(url).hostname;
    return host.endsWith(".supabase.co") ? host.split(".")[0] : host;
  } catch {
    return null;
  }
}

// Explains why a user token was rejected, without printing the token itself.
export function explainTokenProblem(token: string, reason: string) {
  const claims = peekJwt(token);
  const apiRef = projectRef(env.supabaseUrl);
  const lines = [`[auth] Token rejected by Supabase: ${reason}`];
  if (!claims) {
    lines.push("[auth] The Authorization header is not a JWT. The web app may be sending the wrong value.");
  } else {
    const iss = String(claims.iss ?? "");
    const tokenRef = projectRef(iss.replace(/\/auth\/v1\/?$/, ""));
    if (tokenRef && apiRef && tokenRef !== apiRef) {
      lines.push(
        `[auth] PROJECT MISMATCH: the user signed in to Supabase project "${tokenRef}" (web/.env.local) but the API is set to "${apiRef}" (api/.env). Use the same project in both.`,
      );
    }
    const exp = Number(claims.exp ?? 0);
    if (exp && exp * 1000 < Date.now()) lines.push("[auth] The token has expired. Sign out and sign in again.");
  }
  console.warn(lines.join("\n"));
}

// Runs once at startup and prints what works, never the secrets themselves.
export async function startupCheck() {
  const ref = projectRef(env.supabaseUrl);
  console.log(`[check] SUPABASE_URL project: ${ref ?? "INVALID URL"}`);
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(env.supabaseUrl)) {
    console.warn("[check] SUPABASE_URL should look like https://<project-ref>.supabase.co (no path, no trailing text).");
  }

  const key = env.supabaseServiceKey;
  if (key.startsWith("sb_publishable_")) {
    console.warn("[check] SUPABASE_SERVICE_ROLE_KEY is a publishable key. Use the secret key (sb_secret_...) or the legacy service_role key.");
  } else if (!key.startsWith("sb_secret_")) {
    const claims = peekJwt(key);
    if (!claims) console.warn("[check] SUPABASE_SERVICE_ROLE_KEY doesn't look like a Supabase key. Copy it again from Project Settings > API Keys.");
    else {
      if (claims.role !== "service_role") {
        console.warn(`[check] SUPABASE_SERVICE_ROLE_KEY has role "${claims.role}". You probably pasted the anon key. Use the service_role key.`);
      }
      if (claims.ref && ref && claims.ref !== ref) {
        console.warn(`[check] SUPABASE_SERVICE_ROLE_KEY belongs to project "${claims.ref}" but SUPABASE_URL is project "${ref}".`);
      }
    }
  }

  try {
    const res = await fetch(`${env.supabaseUrl.replace(/\/$/, "")}/auth/v1/settings`, { headers: { apikey: key } });
    if (res.ok) console.log("[check] Supabase Auth reachable and key accepted: OK");
    else console.warn(`[check] Supabase Auth answered ${res.status}. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.`);
  } catch (e) {
    console.warn(`[check] Could not reach SUPABASE_URL: ${(e as Error).message}`);
  }

  const { error } = await db.from("profiles").select("id", { head: true, count: "exact" });
  if (!error) console.log("[check] Database reachable and tables exist: OK");
  else if (/relation .* does not exist|Could not find the table/i.test(error.message)) {
    console.warn("[check] Tables are missing. Run supabase/migrations/0001_init.sql in the Supabase SQL Editor.");
  } else console.warn(`[check] Database query failed: ${error.message}`);
}
