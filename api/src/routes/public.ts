import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { db, RESUME_BUCKET } from "../lib/supabase.js";
import { ah, check, HttpError, must, param } from "../lib/http.js";
import { requireCandidate } from "../middleware/auth.js";
import { RESUME_TYPES, resumeUpload } from "./me.js";
import { escapeHtml, sendMail } from "../lib/mail.js";
import { env } from "../env.js";

export const publicRouter = Router();

const applyLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 });

const PUBLIC_JOB_FIELDS =
  "id, job_code, title, slug, location, employment_type, work_mode, salary_range, published_at, closes_at, department:departments(id, name)";

publicRouter.get(
  "/departments",
  ah(async (_req, res) => {
    res.json(check(await db.from("departments").select("id, name").order("name")));
  }),
);

publicRouter.get(
  "/jobs",
  ah(async (req, res) => {
    const q = z
      .object({
        q: z.string().max(100).optional(),
        department: z.string().uuid().optional(),
        type: z.enum(["full_time", "part_time", "contract", "internship"]).optional(),
        mode: z.enum(["onsite", "remote", "hybrid"]).optional(),
        location: z.string().max(100).optional(),
      })
      .parse(req.query);

    let query = db
      .from("jobs")
      .select(PUBLIC_JOB_FIELDS)
      .eq("status", "open")
      .eq("visibility", "public")
      .order("published_at", { ascending: false });

    if (q.q) {
      const term = q.q.replace(/[%_,()*]/g, "").trim();
      if (term) query = query.or(`title.ilike.%${term}%,job_code.ilike.%${term}%`);
    }
    if (q.department) query = query.eq("department_id", q.department);
    if (q.type) query = query.eq("employment_type", q.type);
    if (q.mode) query = query.eq("work_mode", q.mode);
    if (q.location) query = query.ilike("location", `%${q.location.replace(/[%_,]/g, "")}%`);

    res.json(check(await query));
  }),
);

publicRouter.get(
  "/jobs/:slug",
  ah(async (req, res) => {
    // Accepts the URL slug or a Job ID such as TFZ-1001.
    const key = param(req, "slug");
    const byCode = /^tfz-\d+$/i.test(key);
    const { data } = await db
      .from("jobs")
      .select(`${PUBLIC_JOB_FIELDS}, description, requirements, questions`)
      .eq(byCode ? "job_code" : "slug", byCode ? key.toUpperCase() : key)
      .eq("status", "open")
      .eq("visibility", "public")
      .maybeSingle();
    if (!data) throw new HttpError(404, "Job not found");
    res.json(data);
  }),
);

const applicationSchema = z.object({
  job_id: z.string().uuid(),
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  linkedin_url: z.string().trim().url().max(300).optional().or(z.literal("")),
  portfolio_url: z.string().trim().url().max(300).optional().or(z.literal("")),
  cover_letter: z.string().max(5000).optional(),
  answers: z
    .string()
    .optional()
    .transform((s) => (s ? (JSON.parse(s) as Record<string, string>) : {}))
    .pipe(z.record(z.string(), z.string().max(5000))),
});

publicRouter.post(
  "/applications",
  applyLimiter,
  requireCandidate,
  resumeUpload.single("resume"),
  ah(async (req, res) => {
    const body = applicationSchema.parse(req.body);
    const candidate = req.candidate!;

    const { data: job } = await db
      .from("jobs")
      .select("id, title, status, visibility, questions")
      .eq("id", body.job_id)
      .maybeSingle();
    if (!job || job.status !== "open" || job.visibility !== "public") {
      throw new HttpError(404, "This job is no longer accepting applications");
    }

    const questions = (job.questions ?? []) as { id: string; label: string; required?: boolean }[];
    for (const q of questions) {
      if (q.required && !body.answers[q.id]?.trim()) {
        throw new HttpError(400, `Please answer: ${q.label}`);
      }
    }

    const { data: existing } = await db
      .from("applications")
      .select("id")
      .eq("job_id", job.id)
      .eq("candidate_id", candidate.id)
      .maybeSingle();
    if (existing) throw new HttpError(409, "You have already applied for this job");

    must(
      await db
        .from("candidates")
        .update({
          full_name: body.full_name,
          phone: body.phone || null,
          linkedin_url: body.linkedin_url || null,
          portfolio_url: body.portfolio_url || null,
        })
        .eq("id", candidate.id),
    );

    // Use the uploaded file, or fall back to the resume saved on the candidate's profile.
    let path: string;
    if (req.file) {
      path = `${job.id}/${candidate.id}-${Date.now()}.${RESUME_TYPES[req.file.mimetype]}`;
      const { error: uploadError } = await db.storage
        .from(RESUME_BUCKET)
        .upload(path, req.file.buffer, { contentType: req.file.mimetype });
      if (uploadError) throw new HttpError(500, "Could not upload resume");
    } else {
      const { data: saved } = await db.from("candidates").select("resume_path").eq("id", candidate.id).single();
      if (!saved?.resume_path) throw new HttpError(400, "Please attach your resume");
      path = saved.resume_path;
    }

    const applied = check(
      await db.from("pipeline_stages").select("id").eq("name", "Applied").single(),
    );

    const application = check(
      await db
        .from("applications")
        .insert({
          job_id: job.id,
          candidate_id: candidate.id,
          stage_id: applied.id,
          resume_path: path,
          cover_letter: body.cover_letter || null,
          answers: body.answers,
        })
        .select("id")
        .single(),
    );

    must(await db.from("stage_history").insert({ application_id: application.id, to_stage_id: applied.id }));

    const dashboardUrl = `${env.webUrl}/my-applications`;
    await sendMail(
      candidate.email,
      `We received your application for ${job.title}`,
      `<p>Hi ${escapeHtml(body.full_name)},</p>
       <p>Thanks for applying for <b>${escapeHtml(job.title)}</b>. Our team will review your application soon.</p>
       <p>You can track its status any time at <a href="${dashboardUrl}">${dashboardUrl}</a>.</p>`,
    );

    res.status(201).json({ id: application.id });
  }),
);
