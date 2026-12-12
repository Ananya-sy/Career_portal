import type { NextFunction, Request, Response } from "express";
import type { User } from "@supabase/supabase-js";
import { db } from "../lib/supabase.js";
import { env } from "../env.js";
import { HttpError } from "../lib/http.js";
import { explainTokenProblem } from "../lib/diagnostics.js";

export type StaffRole = "admin" | "recruiter" | "hiring_manager";

export interface Staff {
  id: string;
  email: string;
  full_name: string | null;
  role: StaffRole;
}

export interface Candidate {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: User;
      staff?: Staff;
      candidate?: Candidate;
    }
  }
}

const emailDomain = (email: string) => email.split("@")[1]?.toLowerCase() ?? "";
export const isCompanyEmail = (email: string) =>
  env.allowedDomains.length > 0 && env.allowedDomains.includes(emailDomain(email));

// Verifies the Supabase access token the frontend sends as "Authorization: Bearer <token>".
async function authUser(req: Request): Promise<User> {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "Not signed in");
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) {
    explainTokenProblem(token, error ? `${error.status ?? ""} ${error.message}`.trim() : "no user returned");
    if (error && !error.status) throw new HttpError(503, "The API can't reach Supabase. Check SUPABASE_URL in api/.env.");
    throw new HttpError(401, "Invalid session. Please sign out and sign in again.");
  }
  if (!data.user.email) {
    console.warn(`[auth] User ${data.user.id} has no email on their account.`);
    throw new HttpError(401, "Your account has no email address");
  }
  return data.user;
}

const displayName = (user: User) =>
  (user.user_metadata?.full_name as string | undefined) ??
  (user.user_metadata?.name as string | undefined) ??
  user.email!.split("@")[0];

const avatarOf = (user: User) =>
  (user.user_metadata?.avatar_url as string | undefined) ?? (user.user_metadata?.picture as string | undefined) ?? null;

// Staff = signed in with a company email (Google or email/password). Profile is created on first use.
export async function ensureStaff(user: User): Promise<Staff & { is_active: boolean }> {
  if (!isCompanyEmail(user.email!)) {
    throw new HttpError(403, "The hiring workspace is only for company email accounts");
  }
  const { data: profile } = await db
    .from("profiles")
    .select("id, email, full_name, role, is_active")
    .eq("id", user.id)
    .maybeSingle();
  if (profile) {
    // Someone added to ADMIN_EMAILS after their first sign-in still becomes admin.
    if (profile.role !== "admin" && env.adminEmails.includes(user.email!.toLowerCase())) {
      await db.from("profiles").update({ role: "admin" }).eq("id", user.id);
      profile.role = "admin";
    }
    return profile as Staff & { is_active: boolean };
  }

  const email = user.email!.toLowerCase();
  const { data: created, error } = await db
    .from("profiles")
    .insert({
      id: user.id,
      email,
      full_name: displayName(user),
      avatar_url: avatarOf(user),
      role: env.adminEmails.includes(email) ? "admin" : "hiring_manager",
    })
    .select("id, email, full_name, role, is_active")
    .single();
  if (error) throw new HttpError(500, error.message);
  return created as Staff & { is_active: boolean };
}

// Every signed-in user also has a candidate row, so anyone can apply and keep a profile.
export async function ensureCandidate(user: User): Promise<Candidate> {
  const { data: candidate } = await db
    .from("candidates")
    .select("id, user_id, email, full_name")
    .eq("user_id", user.id)
    .maybeSingle();
  if (candidate) return candidate as Candidate;

  const { data, error } = await db
    .from("candidates")
    .upsert(
      { user_id: user.id, email: user.email!.toLowerCase(), full_name: displayName(user), avatar_url: avatarOf(user) },
      { onConflict: "email" },
    )
    .select("id, user_id, email, full_name")
    .single();
  if (error) throw new HttpError(500, error.message);
  return data as Candidate;
}

export async function requireUser(req: Request, _res: Response, next: NextFunction) {
  try {
    req.user = await authUser(req);
    next();
  } catch (err) {
    next(err);
  }
}

// Hiring workspace routes.
export async function requireStaff(req: Request, _res: Response, next: NextFunction) {
  try {
    const user = await authUser(req);
    const profile = await ensureStaff(user);
    if (!profile.is_active) throw new HttpError(403, "Your account has been deactivated");
    req.user = user;
    req.staff = profile;
    next();
  } catch (err) {
    next(err);
  }
}

export const requireRole =
  (...roles: StaffRole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.staff || !roles.includes(req.staff.role)) {
      return next(new HttpError(403, "You don't have permission to do that"));
    }
    next();
  };

// Careers site routes for any signed-in user.
export async function requireCandidate(req: Request, _res: Response, next: NextFunction) {
  try {
    const user = await authUser(req);
    req.user = user;
    req.candidate = await ensureCandidate(user);
    next();
  } catch (err) {
    next(err);
  }
}
