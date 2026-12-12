"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import type { Job } from "@/lib/types";
import { useAuth } from "@/lib/auth";

export function ApplyForm({ job }: { job: Job }) {
  const { session, loading, me } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (loading) return <div className="card h-40 animate-pulse" />;

  if (!session) {
    return (
      <div className="card text-center">
        <h2 className="text-lg font-semibold">Apply for this role</h2>
        <p className="mt-2 text-sm text-muted">Sign in or create an account to apply and track your application.</p>
        <Link href={`/login?next=${encodeURIComponent(`/jobs/${job.slug}`)}`} className="btn-primary mt-4 w-full">Sign in to apply</Link>
        <Link href={`/login?mode=signup&next=${encodeURIComponent(`/jobs/${job.slug}`)}`} className="mt-2 inline-block text-sm text-brand hover:underline">New here? Create an account</Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="card text-center">
        <h2 className="text-lg font-semibold">Application sent 🎉</h2>
        <p className="mt-2 text-sm text-muted">Thanks for applying. We&apos;ll email you as things move along.</p>
        <Link href="/my-applications" className="btn-ghost mt-4 w-full">Track my applications</Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const answers: Record<string, string> = {};
    for (const q of job.questions ?? []) {
      answers[q.id] = String(form.get(`q_${q.id}`) ?? "");
      form.delete(`q_${q.id}`);
    }
    form.set("answers", JSON.stringify(answers));
    form.set("job_id", job.id);
    const file = form.get("resume");
    if (file instanceof File && file.size === 0) form.delete("resume");
    try {
      await api("/applications", { method: "POST", body: form });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const p = me?.profile;
  const savedResume = p?.resume_name;
  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      <h2 className="text-lg font-semibold">Apply for this role</h2>
      <p className="text-xs text-muted">Signed in as {session.user.email}</p>
      <div>
        <label className="label" htmlFor="full_name">Full name</label>
        <input className="input" id="full_name" name="full_name" required defaultValue={p?.full_name ?? ""} key={p?.id} />
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone</label>
        <input className="input" id="phone" name="phone" type="tel" defaultValue={p?.phone ?? ""} key={`ph${p?.id}`} />
      </div>
      <div>
        <label className="label" htmlFor="linkedin_url">LinkedIn</label>
        <input className="input" id="linkedin_url" name="linkedin_url" type="url" placeholder="https://linkedin.com/in/…" defaultValue={p?.linkedin_url ?? ""} key={`li${p?.id}`} />
      </div>
      <div>
        <label className="label" htmlFor="portfolio_url">Portfolio or website</label>
        <input className="input" id="portfolio_url" name="portfolio_url" type="url" defaultValue={p?.portfolio_url ?? ""} key={`pf${p?.id}`} />
      </div>
      <div>
        <label className="label" htmlFor="resume">Resume (PDF or Word, max 5 MB)</label>
        {savedResume && <p className="mb-1 text-xs text-muted">Using your saved resume <b>{savedResume}</b> unless you choose another file.</p>}
        <input className="input" id="resume" name="resume" type="file" required={!savedResume} accept=".pdf,.doc,.docx" />
      </div>
      {(job.questions ?? []).map((q) => (
        <div key={q.id}>
          <label className="label" htmlFor={`q_${q.id}`}>{q.label}{q.required && " *"}</label>
          <textarea className="input" id={`q_${q.id}`} name={`q_${q.id}`} rows={3} required={q.required} />
        </div>
      ))}
      <div>
        <label className="label" htmlFor="cover_letter">Cover letter (optional)</label>
        <textarea className="input" id="cover_letter" name="cover_letter" rows={4} />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Sending…" : "Submit application"}</button>
    </form>
  );
}
