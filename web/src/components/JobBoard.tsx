"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { EMPLOYMENT_LABEL, MODE_LABEL, fmtDate, type Department, type Job } from "@/lib/types";

export function JobBoard({ jobs, departments }: { jobs: Job[]; departments: Department[] }) {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [mode, setMode] = useState("");
  const [type, setType] = useState("");

  const filtered = useMemo(
    () =>
      jobs.filter(
        (j) =>
          (!q || `${j.title} ${j.location} ${j.job_code ?? ""}`.toLowerCase().includes(q.toLowerCase())) &&
          (!dept || j.department?.id === dept) &&
          (!mode || j.work_mode === mode) &&
          (!type || j.employment_type === type),
      ),
    [jobs, q, dept, mode, type],
  );

  return (
    <div>
      <div className="grid gap-3 md:grid-cols-4">
        <input className="input md:col-span-1" placeholder="Search role, location or Job ID" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="">All departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select className="input" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="">Any work mode</option>
          {Object.entries(MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Any job type</option>
          {Object.entries(EMPLOYMENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <p className="mt-6 text-sm text-muted">{filtered.length} open {filtered.length === 1 ? "role" : "roles"}</p>
      <ul className="mt-3 space-y-3">
        {filtered.map((j) => (
          <li key={j.id}>
            <Link href={`/jobs/${j.slug}`} className="card flex flex-col gap-2 transition hover:border-brand md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="font-semibold">
                  {j.title}
                  {j.job_code && <span className="ml-2 rounded-md bg-canvas px-1.5 py-0.5 align-middle font-mono text-xs font-medium text-muted">{j.job_code}</span>}
                </h3>
                <p className="text-sm text-muted">
                  {[j.department?.name, j.location, MODE_LABEL[j.work_mode]].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted">
                <span className="badge">{EMPLOYMENT_LABEL[j.employment_type]}</span>
                {j.published_at && <span>Posted {fmtDate(j.published_at)}</span>}
              </div>
            </Link>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="card text-center text-muted">No roles match your filters right now. Check back soon.</li>
        )}
      </ul>
    </div>
  );
}
