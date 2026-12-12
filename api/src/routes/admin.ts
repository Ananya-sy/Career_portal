import { Router, type Request } from "express";
import { z } from "zod";
import { db, RESUME_BUCKET } from "../lib/supabase.js";
import { ah, check, HttpError, must, param } from "../lib/http.js";
import { requireRole, requireStaff } from "../middleware/auth.js";
import { slugify } from "../lib/slug.js";
import { escapeHtml, sendMail } from "../lib/mail.js";

export const adminRouter = Router();
adminRouter.use(requireStaff);

const isManager = (req: Request) => req.staff!.role === "hiring_manager";
const recruiterOnly = requireRole("admin", "recruiter");
const adminOnly = requireRole("admin");

// Hiring managers only see jobs they own. Throws if the application is out of scope.
async function loadApplication(req: Request, id: string) {
  const { data } = await db
    .from("applications")
    .select("id, job_id, stage_id, status, candidate:candidates(full_name, email), job:jobs(title, hiring_manager_id)")
    .eq("id", id)
    .maybeSingle();
  if (!data) throw new HttpError(404, "Application not found");
  const job = data.job as unknown as { title: string; hiring_manager_id: string | null };
  if (isManager(req) && job.hiring_manager_id !== req.staff!.id) {
    throw new HttpError(403, "You don't have access to this application");
  }
  return data;
}

// ---------- Me / dashboard ----------
adminRouter.get("/me", (req, res) => res.json(req.staff));

adminRouter.get(
  "/dashboard",
  ah(async (req, res) => {
    let jobsQuery = db.from("jobs").select("id, title, status").eq("status", "open");
    if (isManager(req)) jobsQuery = jobsQuery.eq("hiring_manager_id", req.staff!.id);
    const openJobs = check(await jobsQuery);
    const jobIds = openJobs.map((j) => j.id);

    const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    const apps = jobIds.length
      ? check(
          await db
            .from("applications")
            .select("id, created_at, stage:pipeline_stages(name)")
            .in("job_id", jobIds)
            .eq("status", "active"),
        )
      : [];

    const byStage: Record<string, number> = {};
    for (const a of apps) {
      const name = (a.stage as unknown as { name: string }).name;
      byStage[name] = (byStage[name] ?? 0) + 1;
    }

    res.json({
      open_jobs: openJobs.length,
      active_applications: apps.length,
      new_this_week: apps.filter((a) => a.created_at >= weekAgo).length,
      by_stage: byStage,
    });
  }),
);

// ---------- Lookups ----------
adminRouter.get(
  "/stages",
  ah(async (_req, res) => {
    res.json(check(await db.from("pipeline_stages").select("*").order("position")));
  }),
);

adminRouter.get(
  "/departments",
  ah(async (_req, res) => {
    res.json(check(await db.from("departments").select("*").order("name")));
  }),
);

adminRouter.post(
  "/departments",
  adminOnly,
  ah(async (req, res) => {
    const { name } = z.object({ name: z.string().trim().min(1).max(80) }).parse(req.body);
    res.status(201).json(check(await db.from("departments").insert({ name }).select().single()));
  }),
);

adminRouter.delete(
  "/departments/:id",
  adminOnly,
  ah(async (req, res) => {
    must(await db.from("departments").delete().eq("id", param(req, "id")));
    res.status(204).end();
  }),
);

// ---------- Team ----------
adminRouter.get(
  "/users",
  ah(async (_req, res) => {
    res.json(
      check(
        await db
          .from("profiles")
          .select("id, email, full_name, role, is_active, department:departments(id, name)")
          .order("full_name"),
      ),
    );
  }),
);

adminRouter.patch(
  "/users/:id",
  adminOnly,
  ah(async (req, res) => {
    const body = z
      .object({
        role: z.enum(["admin", "recruiter", "hiring_manager"]).optional(),
        is_active: z.boolean().optional(),
        department_id: z.string().uuid().nullable().optional(),
      })
      .parse(req.body);
    if (param(req, "id") === req.staff!.id && (body.role && body.role !== "admin" || body.is_active === false)) {
      throw new HttpError(400, "You can't remove your own admin access");
    }
    res.json(check(await db.from("profiles").update(body).eq("id", param(req, "id")).select().single()));
  }),
);

// ---------- Jobs ----------
const jobSchema = z.object({
  title: z.string().trim().min(2).max(150),
  department_id: z.string().uuid().nullable().optional(),
  location: z.string().max(150).default(""),
  employment_type: z.enum(["full_time", "part_time", "contract", "internship"]).default("full_time"),
  work_mode: z.enum(["onsite", "remote", "hybrid"]).default("onsite"),
  description: z.string().max(20000).default(""),
  requirements: z.string().max(20000).default(""),
  salary_range: z.string().max(100).nullable().optional(),
  status: z.enum(["draft", "open", "closed"]).default("draft"),
  visibility: z.enum(["public", "internal"]).default("public"),
  hiring_manager_id: z.string().uuid().nullable().optional(),
  closes_at: z.string().datetime().nullable().optional(),
  questions: z
    .array(z.object({ id: z.string().min(1).max(40), label: z.string().min(1).max(300), required: z.boolean().default(false) }))
    .max(20)
    .default([]),
});

adminRouter.get(
  "/jobs",
  ah(async (req, res) => {
    let query = db
      .from("jobs")
      .select(
        "id, job_code, title, slug, status, visibility, location, employment_type, work_mode, published_at, created_at, department:departments(id, name), hiring_manager:profiles!jobs_hiring_manager_id_fkey(id, full_name), applications(count)",
      )
      .order("created_at", { ascending: false });
    if (isManager(req)) query = query.eq("hiring_manager_id", req.staff!.id);
    res.json(check(await query));
  }),
);

adminRouter.get(
  "/jobs/:id",
  ah(async (req, res) => {
    const { data } = await db.from("jobs").select("*").eq("id", param(req, "id")).maybeSingle();
    if (!data) throw new HttpError(404, "Job not found");
    if (isManager(req) && data.hiring_manager_id !== req.staff!.id) throw new HttpError(403, "No access");
    res.json(data);
  }),
);

adminRouter.post(
  "/jobs",
  recruiterOnly,
  ah(async (req, res) => {
    const body = jobSchema.parse(req.body);
    const job = check(
      await db
        .from("jobs")
        .insert({
          ...body,
          slug: slugify(body.title),
          created_by: req.staff!.id,
          published_at: body.status === "open" ? new Date().toISOString() : null,
        })
        .select()
        .single(),
    );
    res.status(201).json(job);
  }),
);

adminRouter.patch(
  "/jobs/:id",
  recruiterOnly,
  ah(async (req, res) => {
    const body = jobSchema.partial().parse(req.body);
    const update: Record<string, unknown> = { ...body };
    if (body.status === "open") {
      const { data: current } = await db.from("jobs").select("published_at").eq("id", param(req, "id")).single();
      if (!current?.published_at) update.published_at = new Date().toISOString();
    }
    res.json(check(await db.from("jobs").update(update).eq("id", param(req, "id")).select().single()));
  }),
);

adminRouter.delete(
  "/jobs/:id",
  adminOnly,
  ah(async (req, res) => {
    must(await db.from("jobs").delete().eq("id", param(req, "id")));
    res.status(204).end();
  }),
);

// ---------- Applications ----------
adminRouter.get(
  "/applications",
  ah(async (req, res) => {
    const q = z
      .object({
        job_id: z.string().uuid().optional(),
        stage_id: z.string().uuid().optional(),
        status: z.enum(["active", "rejected", "hired", "withdrawn"]).optional(),
      })
      .parse(req.query);

    let query = db
      .from("applications")
      .select(
        "id, status, source, created_at, updated_at, stage_id, job_id, candidate:candidates(id, full_name, email), job:jobs!inner(id, job_code, title, hiring_manager_id), referrer:profiles!applications_referred_by_fkey(full_name, email), feedback(rating)",
      )
      .order("created_at", { ascending: false });
    if (q.job_id) query = query.eq("job_id", q.job_id);
    if (q.stage_id) query = query.eq("stage_id", q.stage_id);
    if (q.status) query = query.eq("status", q.status);
    if (isManager(req)) query = query.eq("job.hiring_manager_id", req.staff!.id);

    res.json(check(await query));
  }),
);

adminRouter.get(
  "/applications/:id",
  ah(async (req, res) => {
    await loadApplication(req, param(req, "id"));
    const data = check(
      await db
        .from("applications")
        .select(
          `*, candidate:candidates(*), job:jobs(id, job_code, title, questions),
           referrer:profiles!applications_referred_by_fkey(full_name, email),
           stage:pipeline_stages(id, name),
           history:stage_history(id, changed_at, note, from_stage_id, to_stage_id, changed_by:profiles(full_name)),
           notes(id, body, created_at, author:profiles(full_name)),
           feedback(id, rating, recommendation, comments, created_at, author:profiles(full_name)),
           interviews(id, scheduled_at, duration_minutes, mode, meeting_link, status, interviewer:profiles(id, full_name))`,
        )
        .eq("id", param(req, "id"))
        .single(),
    );
    res.json(data);
  }),
);

adminRouter.get(
  "/applications/:id/resume",
  ah(async (req, res) => {
    await loadApplication(req, param(req, "id"));
    const { data: app } = await db.from("applications").select("resume_path").eq("id", param(req, "id")).single();
    if (!app?.resume_path) throw new HttpError(404, "No resume on file");
    const { data, error } = await db.storage.from(RESUME_BUCKET).createSignedUrl(app.resume_path, 300);
    if (error || !data) throw new HttpError(500, "Could not open resume");
    res.json({ url: data.signedUrl });
  }),
);

adminRouter.patch(
  "/applications/:id/stage",
  ah(async (req, res) => {
    const body = z
      .object({ stage_id: z.string().uuid(), note: z.string().max(2000).optional(), notify: z.boolean().default(false) })
      .parse(req.body);
    const app = await loadApplication(req, param(req, "id"));
    const stage = check(await db.from("pipeline_stages").select("id, name").eq("id", body.stage_id).single());

    const status = stage.name === "Hired" ? "hired" : stage.name === "Rejected" ? "rejected" : "active";
    must(await db.from("applications").update({ stage_id: stage.id, status }).eq("id", app.id));
    must(
      await db.from("stage_history").insert({
        application_id: app.id,
        from_stage_id: app.stage_id,
        to_stage_id: stage.id,
        changed_by: req.staff!.id,
        note: body.note ?? null,
      }),
    );

    if (body.notify) {
      const c = app.candidate as unknown as { full_name: string; email: string };
      const j = app.job as unknown as { title: string };
      await sendMail(
        c.email,
        `Update on your application for ${j.title}`,
        stage.name === "Rejected"
          ? `<p>Hi ${escapeHtml(c.full_name)},</p><p>Thank you for your interest in <b>${escapeHtml(j.title)}</b>. After careful review, we've decided not to move forward at this time. We wish you the best.</p>`
          : `<p>Hi ${escapeHtml(c.full_name)},</p><p>Your application for <b>${escapeHtml(j.title)}</b> has moved to <b>${escapeHtml(stage.name)}</b>. We'll be in touch with next steps.</p>`,
      );
    }
    res.json({ ok: true, stage_id: stage.id, status });
  }),
);

adminRouter.post(
  "/applications/:id/notes",
  ah(async (req, res) => {
    const { body } = z.object({ body: z.string().trim().min(1).max(5000) }).parse(req.body);
    await loadApplication(req, param(req, "id"));
    res
      .status(201)
      .json(check(await db.from("notes").insert({ application_id: param(req, "id"), author_id: req.staff!.id, body }).select().single()));
  }),
);

adminRouter.post(
  "/applications/:id/feedback",
  ah(async (req, res) => {
    const body = z
      .object({
        rating: z.number().int().min(1).max(5),
        recommendation: z.enum(["strong_yes", "yes", "no", "strong_no"]).optional(),
        comments: z.string().max(5000).optional(),
      })
      .parse(req.body);
    await loadApplication(req, param(req, "id"));
    res
      .status(201)
      .json(check(await db.from("feedback").insert({ ...body, application_id: param(req, "id"), author_id: req.staff!.id }).select().single()));
  }),
);

// ---------- Interviews ----------
const interviewSchema = z.object({
  interviewer_id: z.string().uuid().nullable().optional(),
  scheduled_at: z.string().datetime(),
  duration_minutes: z.number().int().min(10).max(480).default(45),
  mode: z.enum(["video", "phone", "onsite"]).default("video"),
  meeting_link: z.string().url().max(500).nullable().optional(),
});

adminRouter.post(
  "/applications/:id/interviews",
  recruiterOnly,
  ah(async (req, res) => {
    const body = interviewSchema.parse(req.body);
    await loadApplication(req, param(req, "id"));
    res.status(201).json(check(await db.from("interviews").insert({ ...body, application_id: param(req, "id") }).select().single()));
  }),
);

adminRouter.patch(
  "/interviews/:id",
  recruiterOnly,
  ah(async (req, res) => {
    const body = interviewSchema
      .partial()
      .extend({ status: z.enum(["scheduled", "completed", "cancelled", "no_show"]).optional() })
      .parse(req.body);
    res.json(check(await db.from("interviews").update(body).eq("id", param(req, "id")).select().single()));
  }),
);

adminRouter.get(
  "/interviews",
  ah(async (req, res) => {
    let query = db
      .from("interviews")
      .select(
        "id, scheduled_at, duration_minutes, mode, meeting_link, status, interviewer:profiles(id, full_name), application:applications(id, candidate:candidates(full_name), job:jobs(title))",
      )
      .gte("scheduled_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString())
      .order("scheduled_at");
    if (isManager(req)) query = query.eq("interviewer_id", req.staff!.id);
    res.json(check(await query));
  }),
);
