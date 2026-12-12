"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Job } from "@/lib/types";

// Shown only to company email accounts: refer someone for this job.
export function ReferForm({ job }: { job: Job }) {
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  if (!me?.staff) return null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setBusy(true);
    setError("");
    const form = new FormData(formEl);
    form.set("job_id", job.id);
    try {
      await api("/referrals", { method: "POST", body: form });
      setDone(String(form.get("full_name") ?? ""));
      formEl.reset();
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card mt-4 border-brand/30 bg-brand-soft/40">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-white">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" /></svg>
        </span>
        <div>
          <h2 className="font-semibold">Know someone great?</h2>
          <p className="text-sm text-muted">As a Techforcz employee you can refer a candidate for this role.</p>
        </div>
      </div>

      {done && (
        <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          Thanks! {done} has been referred. Track it under <Link href="/profile?tab=referrals" className="font-medium underline">My referrals</Link>.
        </p>
      )}

      {!open ? (
        <button type="button" className="btn-primary mt-4 w-full" onClick={() => { setOpen(true); setDone(""); }}>Refer a candidate</button>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          <div>
            <label className="label" htmlFor="ref_name">Candidate&apos;s full name</label>
            <input className="input" id="ref_name" name="full_name" required minLength={2} />
          </div>
          <div>
            <label className="label" htmlFor="ref_email">Candidate&apos;s email</label>
            <input className="input" id="ref_email" name="email" type="email" required />
          </div>
          <div>
            <label className="label" htmlFor="ref_phone">Phone (optional)</label>
            <input className="input" id="ref_phone" name="phone" />
          </div>
          <div>
            <label className="label" htmlFor="ref_linkedin">LinkedIn URL (optional)</label>
            <input className="input" id="ref_linkedin" name="linkedin_url" type="url" placeholder="https://linkedin.com/in/..." />
          </div>
          <div>
            <label className="label" htmlFor="ref_resume">Resume (PDF or Word, max 5 MB)</label>
            <input className="input" id="ref_resume" name="resume" type="file" accept=".pdf,.doc,.docx" required />
          </div>
          <div>
            <label className="label" htmlFor="ref_note">Why are they a good fit? (optional)</label>
            <textarea className="input min-h-24" id="ref_note" name="note" maxLength={2000} />
          </div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={busy}>{busy ? "Sending…" : "Submit referral"}</button>
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
