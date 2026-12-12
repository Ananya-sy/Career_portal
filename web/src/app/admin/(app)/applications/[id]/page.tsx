"use client";
import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useStaff } from "@/components/AdminShell";
import { fmtDate, type Question, type Stage } from "@/lib/types";

interface Detail {
  id: string;
  status: string;
  stage_id: string;
  created_at: string;
  cover_letter: string | null;
  source: string;
  referral_note: string | null;
  referrer: { full_name: string | null; email: string } | null;
  answers: Record<string, string>;
  candidate: { full_name: string; email: string; phone: string | null; linkedin_url: string | null; portfolio_url: string | null };
  job: { id: string; job_code?: string; title: string; questions: Question[] };
  stage: { id: string; name: string };
  history: { id: string; changed_at: string; note: string | null; to_stage_id: string; changed_by: { full_name: string | null } | null }[];
  notes: { id: string; body: string; created_at: string; author: { full_name: string | null } | null }[];
  feedback: { id: string; rating: number; recommendation: string | null; comments: string | null; created_at: string; author: { full_name: string | null } | null }[];
  interviews: { id: string; scheduled_at: string; mode: string; meeting_link: string | null; status: string; interviewer: { full_name: string | null } | null }[];
}

interface Member { id: string; full_name: string | null; email: string }

export default function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const staff = useStaff();
  const [d, setD] = useState<Detail | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [team, setTeam] = useState<Member[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<Detail>(`/admin/applications/${id}`).then(setD).catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    load();
    api<Stage[]>("/admin/stages").then(setStages).catch(() => {});
    api<Member[]>("/admin/users").then(setTeam).catch(() => {});
  }, [load]);

  async function run(fn: () => Promise<unknown>) {
    setError("");
    try {
      await fn();
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  async function openResume() {
    const { url } = await api<{ url: string }>(`/admin/applications/${id}/resume`);
    window.open(url, "_blank", "noopener");
  }

  if (!d) return <p className="text-muted">{error || "Loading…"}</p>;
  const stageName = (sid: string) => stages.find((s) => s.id === sid)?.name ?? "";
  const c = d.candidate;

  return (
    <div className="max-w-6xl">
      <Link href={`/admin/jobs/${d.job.id}/pipeline`} className="text-sm text-muted hover:text-ink">← {d.job.title}</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{c.full_name}</h1>
          <p className="text-sm text-muted">{d.source === "referral" ? "Referred" : "Applied"} {fmtDate(d.created_at)} · <span className="capitalize">{d.status}</span>{d.job.job_code && <> · <span className="font-mono">{d.job.job_code}</span></>}</p>
          {d.source === "referral" && (
            <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Referred by <b>{d.referrer?.full_name ?? d.referrer?.email ?? "an employee"}</b>
              {d.referral_note && <p className="mt-1 whitespace-pre-line text-amber-900/80">&ldquo;{d.referral_note}&rdquo;</p>}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => run(openResume)}>View resume</button>
          <StageMover key={d.stage_id} stages={stages} current={d.stage_id} onMove={(stage_id, notify, note) =>
            run(() => api(`/admin/applications/${id}/stage`, { method: "PATCH", body: JSON.stringify({ stage_id, notify, note }) }))
          } />
        </div>
      </div>
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card">
            <h2 className="font-semibold">Application</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Email</dt><dd><a className="text-brand" href={`mailto:${c.email}`}>{c.email}</a></dd></div>
              <div><dt className="text-muted">Phone</dt><dd>{c.phone ?? "–"}</dd></div>
              <div><dt className="text-muted">LinkedIn</dt><dd>{c.linkedin_url ? <a className="text-brand" href={c.linkedin_url} target="_blank" rel="noreferrer">Profile</a> : "–"}</dd></div>
              <div><dt className="text-muted">Portfolio</dt><dd>{c.portfolio_url ? <a className="text-brand" href={c.portfolio_url} target="_blank" rel="noreferrer">Link</a> : "–"}</dd></div>
            </dl>
            {d.job.questions?.map((q) => (
              <div key={q.id} className="mt-4 text-sm">
                <p className="font-medium">{q.label}</p>
                <p className="mt-1 whitespace-pre-line text-ink/80">{d.answers?.[q.id] || "–"}</p>
              </div>
            ))}
            {d.cover_letter && (
              <div className="mt-4 text-sm">
                <p className="font-medium">Cover letter</p>
                <p className="mt-1 whitespace-pre-line text-ink/80">{d.cover_letter}</p>
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="font-semibold">Feedback</h2>
            <FeedbackForm onSubmit={(body) => run(() => api(`/admin/applications/${id}/feedback`, { method: "POST", body: JSON.stringify(body) }))} />
            <ul className="mt-4 space-y-3">
              {d.feedback.map((f) => (
                <li key={f.id} className="rounded-lg bg-canvas p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium">{f.author?.full_name ?? "Someone"}</span>
                    <span>{"★".repeat(f.rating)}{"☆".repeat(5 - f.rating)}</span>
                  </div>
                  {f.recommendation && <p className="text-xs capitalize text-muted">{f.recommendation.replace("_", " ")}</p>}
                  {f.comments && <p className="mt-1 whitespace-pre-line">{f.comments}</p>}
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <h2 className="font-semibold">Notes</h2>
            <NoteForm onSubmit={(body) => run(() => api(`/admin/applications/${id}/notes`, { method: "POST", body: JSON.stringify({ body }) }))} />
            <ul className="mt-4 space-y-3">
              {d.notes.map((n) => (
                <li key={n.id} className="text-sm">
                  <p className="text-xs text-muted">{n.author?.full_name ?? "Someone"} · {fmtDate(n.created_at)}</p>
                  <p className="whitespace-pre-line">{n.body}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card">
            <h2 className="font-semibold">Interviews</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {d.interviews.map((i) => (
                <li key={i.id} className="rounded-lg bg-canvas p-3">
                  <p className="font-medium">{new Date(i.scheduled_at).toLocaleString()}</p>
                  <p className="text-xs capitalize text-muted">{i.mode} · {i.status} · {i.interviewer?.full_name ?? "No interviewer"}</p>
                  {i.meeting_link && <a className="text-xs text-brand" href={i.meeting_link} target="_blank" rel="noreferrer">Join link</a>}
                </li>
              ))}
              {d.interviews.length === 0 && <li className="text-muted">None scheduled.</li>}
            </ul>
            {staff.role !== "hiring_manager" && (
              <InterviewForm team={team} onSubmit={(body) => run(() => api(`/admin/applications/${id}/interviews`, { method: "POST", body: JSON.stringify(body) }))} />
            )}
          </section>

          <section className="card">
            <h2 className="font-semibold">Timeline</h2>
            <ol className="mt-3 space-y-3 border-l border-line pl-4 text-sm">
              {[...d.history].sort((a, b) => b.changed_at.localeCompare(a.changed_at)).map((h) => (
                <li key={h.id}>
                  <p>Moved to <b>{stageName(h.to_stage_id)}</b></p>
                  <p className="text-xs text-muted">{h.changed_by?.full_name ?? "Candidate"} · {fmtDate(h.changed_at)}</p>
                  {h.note && <p className="text-xs">{h.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}

function StageMover({ stages, current, onMove }: { stages: Stage[]; current: string; onMove: (id: string, notify: boolean, note?: string) => void }) {
  const [target, setTarget] = useState(current);
  const [notify, setNotify] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <select className="input w-auto" value={target} onChange={(e) => setTarget(e.target.value)}>
        {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <label className="flex items-center gap-1 text-xs whitespace-nowrap text-muted">
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email candidate
      </label>
      <button className="btn-primary" disabled={target === current} onClick={() => onMove(target, notify)}>Move</button>
    </div>
  );
}

function NoteForm({ onSubmit }: { onSubmit: (body: string) => Promise<void> }) {
  const [body, setBody] = useState("");
  return (
    <form className="mt-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (body.trim()) { await onSubmit(body); setBody(""); } }}>
      <input className="input" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add a private note for the team" />
      <button className="btn-ghost">Add</button>
    </form>
  );
}

function FeedbackForm({ onSubmit }: { onSubmit: (b: { rating: number; recommendation?: string; comments?: string }) => Promise<void> }) {
  const [rating, setRating] = useState(0);
  const [rec, setRec] = useState("");
  const [comments, setComments] = useState("");
  return (
    <form className="mt-3 space-y-2" onSubmit={async (e) => {
      e.preventDefault();
      if (!rating) return;
      await onSubmit({ rating, recommendation: rec || undefined, comments: comments || undefined });
      setRating(0); setRec(""); setComments("");
    }}>
      <div className="flex items-center gap-3">
        <div className="text-xl">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} onClick={() => setRating(n)} className={n <= rating ? "text-amber-500" : "text-slate-300"}>★</button>
          ))}
        </div>
        <select className="input w-auto" value={rec} onChange={(e) => setRec(e.target.value)}>
          <option value="">Recommendation</option>
          <option value="strong_yes">Strong yes</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
          <option value="strong_no">Strong no</option>
        </select>
      </div>
      <textarea className="input" rows={2} value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Comments" />
      <button className="btn-ghost" disabled={!rating}>Submit feedback</button>
    </form>
  );
}

function InterviewForm({ team, onSubmit }: { team: Member[]; onSubmit: (b: object) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  if (!open) return <button className="btn-ghost mt-3 w-full" onClick={() => setOpen(true)}>Schedule interview</button>;
  return (
    <form className="mt-3 space-y-2" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      await onSubmit({
        scheduled_at: new Date(String(f.get("when"))).toISOString(),
        mode: f.get("mode"),
        interviewer_id: f.get("interviewer_id") || null,
        meeting_link: f.get("meeting_link") || null,
      });
      setOpen(false);
    }}>
      <input className="input" name="when" type="datetime-local" required />
      <select className="input" name="mode" defaultValue="video">
        <option value="video">Video</option>
        <option value="phone">Phone</option>
        <option value="onsite">On-site</option>
      </select>
      <select className="input" name="interviewer_id" defaultValue="">
        <option value="">Interviewer</option>
        {team.map((t) => <option key={t.id} value={t.id}>{t.full_name ?? t.email}</option>)}
      </select>
      <input className="input" name="meeting_link" type="url" placeholder="Meeting link (optional)" />
      <div className="flex gap-2">
        <button className="btn-primary">Save</button>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
