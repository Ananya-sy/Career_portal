import { existsSync } from "node:fs";

// Load api/.env for local development. On Render there is no .env file and the
// variables come from the service's Environment settings instead.
if (existsSync(".env")) process.loadEnvFile(".env");

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy api/.env.example to api/.env and fill it in (or set it in Render).`,
    );
  }
  return value;
}

const list = (v: string | undefined) =>
  (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export const env = {
  port: Number(process.env.PORT ?? 4000),
  supabaseUrl: required("SUPABASE_URL"),
  supabaseServiceKey: required("SUPABASE_SERVICE_ROLE_KEY"),
  allowedDomains: list(process.env.ALLOWED_EMAIL_DOMAIN).map((d) => d.toLowerCase()),
  // Company emails that become admins on first sign-in (comma-separated)
  adminEmails: list(process.env.ADMIN_EMAILS).map((e) => e.toLowerCase()),
  corsOrigins: list(process.env.CORS_ORIGINS),
  webUrl: process.env.WEB_URL ?? "http://localhost:3000",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  mailFrom: process.env.MAIL_FROM ?? "Careers <careers@example.com>",
};
