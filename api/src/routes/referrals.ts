import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { db, RESUME_BUCKET } from "../lib/supabase.js";
import { ah, check, HttpError, must } from "../lib/http.js";
import { requireStaff } from "../middleware/auth.js";
import { RESUME_TYPES, resumeUpload } from "./me.js";
import { escapeHtml, sendMail } from "../lib/mail.js";

// Employees (company email accounts) can refer a candidate for an open job.
export const referralsRouter = Router();

const referLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });

const referralSchema = z.object({
  job_id: z.string().uuid(),
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  linkedin_url: z.string().trim().url().max(300).optional().or(z.literal("")),
  note: z.string().trim().max(2000).optional().or(z.literal("")),
});

referralsRouter.post(
  "/referrals",
  referLimiter,
  requireStaff,
  resumeUpload.single("resume"),
  ah(async (req, res) => {
    const body = referralSchema.parse(req.body);
    const referrer = req.staff!;
    if (body.email === referrer.email.toLowerCase()) throw new HttpError(400, "You can't refer yourself. Apply to the job instead.");
    if (!req.file) throw new HttpError(400, "Please attach the candidate's resume");

    const { data: job } = await db.from("jobs").select("id, title, job_code, status").eq("id", body.job_id).maybeSingle();
    if (!job || job.status !== "open") throw new HttpError(404, "This job is not open for referrals");

    // Reuse the candidate if they already exist (same email), otherwise create them.
    let { data: candidate } = await db.from("candidates").select("id").eq("email", body.email).maybeSingle();
    if (!candidate) {
      candidate = check(
        await db
          .from("candidates")
          .insert({ email: body.email, full_name: body.full_name, phone: body.phone || null, linkedin_url: body.linkedin_url || null })
          .select("id")
          .single(),
      );
    }

    const { data: existing } = await db
      .from("applications")
      .select("id")
      .eq("job_id", job.id)
      .eq("candidate_id", candidate.id)
      .maybeSingle();
    if (existing) throw new HttpError(409, "This person has already applied or been referred for this job");

    const path = `${job.id}/${candidate.id}-ref-${Date.now()}.${RESUME_TYPES[req.file.mimetype]}`;
    const { error: uploadError } = await db.storage.from(RESUME_BUCKET).upload(path, req.file.buffer, { contentType: req.file.mimetype });
    if (uploadError) throw new HttpError(500, "Could not upload resume");

    const applied = check(await db.from("pipeline_stages").select("id").eq("name", "Applied").single());
    const application = check(
      await db
        .from("applications")
        .insert({
          job_id: job.id,
          candidate_id: candidate.id,
          stage_id: applied.id,
          source: "referral",
          referred_by: referrer.id,
          referral_note: body.note || null,
          resume_path: path,
        })
        .select("id")
        .single(),
    );
    must(
      await db
        .from("stage_history")
        .insert({ application_id: application.id, to_stage_id: applied.id, changed_by: referrer.id, note: "Referred by an employee" }),
    );

    await sendMail(
      body.email,
      `You've been referred for ${job.title} at Techforcz`,
      `<p>Hi ${escapeHtml(body.full_name)},</p>
       <p>${escapeHtml(referrer.full_name ?? "A Techforcz team member")} referred you for <b>${escapeHtml(job.title)}</b> (${escapeHtml(job.job_code)}). Our hiring team will review your profile and get in touch.</p>`,
    );

    res.status(201).json({ id: application.id });
  }),
);

// The referrals I have made, with their current stage.
referralsRouter.get(
  "/me/referrals",
  requireStaff,
  ah(async (req, res) => {
    res.json(
      check(
        await db
          .from("applications")
          .select("id, status, created_at, referral_note, candidate:candidates(full_name, email), job:jobs(title, slug, job_code), stage:pipeline_stages(name)")
          .eq("referred_by", req.staff!.id)
          .order("created_at", { ascending: false }),
      ),
    );
  }),
);
