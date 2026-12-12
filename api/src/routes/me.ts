import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { db, RESUME_BUCKET } from "../lib/supabase.js";
import { ah, check, HttpError, must } from "../lib/http.js";
import { ensureStaff, isCompanyEmail, requireCandidate } from "../middleware/auth.js";

export const meRouter = Router();

export const RESUME_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

export const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (RESUME_TYPES[file.mimetype]) cb(null, true);
    else cb(new HttpError(400, "Resume must be a PDF or Word document"));
  },
});

const PROFILE_FIELDS =
  "id, email, full_name, phone, linkedin_url, portfolio_url, headline, location, about, avatar_url, skills, experience, education, resume_name, resume_uploaded_at, created_at, updated_at";

// Who am I? Returns the candidate profile and, for company accounts, the staff role.
meRouter.get(
  "/me",
  requireCandidate,
  ah(async (req, res) => {
    const user = req.user!;
    const profile = check(await db.from("candidates").select(PROFILE_FIELDS).eq("id", req.candidate!.id).single());

    let staff = null;
    if (isCompanyEmail(user.email!)) {
      const s = await ensureStaff(user);
      if (s.is_active) staff = { id: s.id, role: s.role, full_name: s.full_name, email: s.email };
    }

    const providers = (user.app_metadata?.providers as string[] | undefined) ?? [user.app_metadata?.provider ?? "email"];
    res.json({ profile, staff, providers });
  }),
);

const yearMonth = z.string().max(20).optional().or(z.literal(""));
const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  headline: z.string().trim().max(160).nullable().optional(),
  location: z.string().trim().max(120).nullable().optional(),
  about: z.string().max(4000).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  linkedin_url: z.string().trim().url().max(300).nullable().optional().or(z.literal("")),
  portfolio_url: z.string().trim().url().max(300).nullable().optional().or(z.literal("")),
  skills: z.array(z.string().trim().min(1).max(40)).max(40).optional(),
  experience: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        company: z.string().trim().min(1).max(120),
        start: yearMonth,
        end: yearMonth,
        description: z.string().max(2000).optional().or(z.literal("")),
      }),
    )
    .max(20)
    .optional(),
  education: z
    .array(
      z.object({
        school: z.string().trim().min(1).max(160),
        degree: z.string().trim().max(160).optional().or(z.literal("")),
        start: yearMonth,
        end: yearMonth,
      }),
    )
    .max(10)
    .optional(),
});

meRouter.patch(
  "/me/profile",
  requireCandidate,
  ah(async (req, res) => {
    const body = profileSchema.parse(req.body);
    const update: Record<string, unknown> = { ...body };
    for (const k of ["linkedin_url", "portfolio_url"] as const) if (body[k] === "") update[k] = null;
    res.json(check(await db.from("candidates").update(update).eq("id", req.candidate!.id).select(PROFILE_FIELDS).single()));
  }),
);

meRouter.get(
  "/me/applications",
  requireCandidate,
  ah(async (req, res) => {
    res.json(
      check(
        await db
          .from("applications")
          .select("id, status, created_at, updated_at, stage:pipeline_stages(name, position), job:jobs(title, slug, location, department:departments(name))")
          .eq("candidate_id", req.candidate!.id)
          .order("created_at", { ascending: false }),
      ),
    );
  }),
);

meRouter.post(
  "/me/resume",
  requireCandidate,
  resumeUpload.single("resume"),
  ah(async (req, res) => {
    if (!req.file) throw new HttpError(400, "Choose a file to upload");
    const c = req.candidate!;
    const path = `profiles/${c.id}/${Date.now()}.${RESUME_TYPES[req.file.mimetype]}`;
    const { error } = await db.storage.from(RESUME_BUCKET).upload(path, req.file.buffer, { contentType: req.file.mimetype });
    if (error) throw new HttpError(500, "Could not upload resume");
    must(
      await db
        .from("candidates")
        .update({ resume_path: path, resume_name: req.file.originalname.slice(0, 200), resume_uploaded_at: new Date().toISOString() })
        .eq("id", c.id),
    );
    res.status(201).json({ resume_name: req.file.originalname });
  }),
);

meRouter.get(
  "/me/resume",
  requireCandidate,
  ah(async (req, res) => {
    const { data } = await db.from("candidates").select("resume_path").eq("id", req.candidate!.id).single();
    if (!data?.resume_path) throw new HttpError(404, "No resume uploaded yet");
    const { data: signed, error } = await db.storage.from(RESUME_BUCKET).createSignedUrl(data.resume_path, 300);
    if (error || !signed) throw new HttpError(500, "Could not open resume");
    res.json({ url: signed.signedUrl });
  }),
);

