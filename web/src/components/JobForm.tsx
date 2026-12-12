"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { EMPLOYMENT_LABEL, MODE_LABEL, type Department, type Job, type Question } from "@/lib/types";

interface StaffRow { id: string; full_name: string | null; email: string; role: string }

export function JobForm({ job }: { job?: Job }) {
  const router = useRouter();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [team, setTeam] = useState<StaffRow[]>([]);
  const [questions, setQuestions] = useState<Question[]>(job?.questions ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Department[]>("/admin/departments").then(setDepartments).catch(() => {});
    api<StaffRow[]>("/admin/users").then(setTeam).catch(() => {});
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const str = (k: string) => String(f.get(k) ?? "");
    const closes = str("closes_at");
    const payload = {
      title: str("title"),
      department_id: str("department_id") || null,
      location: str("location"),
      employment_type: str("employment_type"),
      work_mode: str("work_mode"),
      salary_range: str("salary_range") || null,
      description: str("description"),
      requirements: str("requirements"),
      status: str("status"),
      visibility: str("visibility"),
      hiring_manager_id: str("hiring_manager_id") || null,
      closes_at: closes ? new Date(closes).toISOString() : null,
      questions: questions.filter((q) => q.label.trim()),
    };
    try {
      if (job) await api(`/admin/jobs/${job.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await api("/admin/jobs", { method: "POST", body: JSON.stringify(payload) });
      router.push("/admin/jobs");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-6">
      <div className="card space-y-4">
        <div>
          <label className="label" htmlFor="title">Job title</label>
          <input className="input" id="title" name="title" required defaultValue={job?.title} />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label" htmlFor="department_id">Department</label>
            <select className="input" id="department_id" name="department_id" defaultValue={job?.department_id ?? ""}>
              <option value="">None</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="location">Location</label>
            <input className="input" id="location" name="location" defaultValue={job?.location} placeholder="e.g. Bengaluru" />
          </div>
          <div>
            <label className="label" htmlFor="employment_type">Job type</label>
            <select className="input" id="employment_type" name="employment_type" defaultValue={job?.employment_type ?? "full_time"}>
              {Object.entries(EMPLOYMENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="work_mode">Work mode</label>
            <select className="input" id="work_mode" name="work_mode" defaultValue={job?.work_mode ?? "onsite"}>
              {Object.entries(MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="salary_range">Salary range (optional)</label>
            <input className="input" id="salary_range" name="salary_range" defaultValue={job?.salary_range ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="hiring_manager_id">Hiring manager</label>
            <select className="input" id="hiring_manager_id" name="hiring_manager_id" defaultValue={job?.hiring_manager_id ?? ""}>
              <option value="">Unassigned</option>
              {team.map((t) => <option key={t.id} value={t.id}>{t.full_name ?? t.email}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="description">About the role</label>
          <textarea className="input" id="description" name="description" rows={8} defaultValue={job?.description} />
        </div>
        <div>
          <label className="label" htmlFor="requirements">Requirements</label>
          <textarea className="input" id="requirements" name="requirements" rows={6} defaultValue={job?.requirements} />
        </div>
      </div>

      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Application questions</h2>
          <button type="button" className="btn-ghost" onClick={() => setQuestions([...questions, { id: `q${Date.now()}`, label: "", required: false }])}>
            Add question
          </button>
        </div>
        {questions.length === 0 && <p className="text-sm text-muted">No extra questions. Candidates send their details and resume.</p>}
        {questions.map((q, i) => (
          <div key={q.id} className="flex items-center gap-3">
            <input className="input" value={q.label} placeholder="Question" onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
            <label className="flex items-center gap-1 text-sm whitespace-nowrap">
              <input type="checkbox" checked={q.required} onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, required: e.target.checked } : x)))} />
              Required
            </label>
            <button type="button" className="text-sm text-red-600" onClick={() => setQuestions(questions.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
      </div>

      <div className="card grid gap-4 md:grid-cols-3">
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select className="input" id="status" name="status" defaultValue={job?.status ?? "draft"}>
            <option value="draft">Draft</option>
            <option value="open">Open (accepting applications)</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="visibility">Visibility</label>
          <select className="input" id="visibility" name="visibility" defaultValue={job?.visibility ?? "public"}>
            <option value="public">Public careers site</option>
            <option value="internal">Internal only</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="closes_at">Closing date</label>
          <input className="input" id="closes_at" name="closes_at" type="date" defaultValue={job?.closes_at?.slice(0, 10) ?? ""} />
        </div>
      </div>

      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-3">
        <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : job ? "Save changes" : "Create job"}</button>
        <button type="button" className="btn-ghost" onClick={() => router.back()}>Cancel</button>
      </div>
    </form>
  );
}
