"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useStaff } from "@/components/AdminShell";
import { fmtDate } from "@/lib/types";

interface AdminJob {
  id: string;
  job_code: string;
  title: string;
  slug: string;
  status: "draft" | "open" | "closed";
  visibility: "public" | "internal";
  location: string;
  created_at: string;
  department: { name: string } | null;
  hiring_manager: { full_name: string | null } | null;
  applications: { count: number }[];
}

const STATUS_STYLE = {
  open: "bg-green-50 text-green-700",
  draft: "bg-slate-100 text-slate-600",
  closed: "bg-red-50 text-red-700",
};

export default function AdminJobs() {
  const staff = useStaff();
  const [jobs, setJobs] = useState<AdminJob[] | null>(null);
  const [filter, setFilter] = useState<"all" | "open" | "draft" | "closed">("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api<AdminJob[]>("/admin/jobs").then(setJobs).catch(() => setJobs([]));
  }, []);

  const term = search.trim().toLowerCase();
  const shown = (jobs ?? []).filter(
    (j) => (filter === "all" || j.status === filter) && (!term || `${j.title} ${j.job_code ?? ""}`.toLowerCase().includes(term)),
  );

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Jobs</h1>
        {staff.role !== "hiring_manager" && <Link href="/admin/jobs/new" className="btn-primary">New job</Link>}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <input className="input mr-2 w-64" placeholder="Search title or Job ID" value={search} onChange={(e) => setSearch(e.target.value)} />
        {(["all", "open", "draft", "closed"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3 py-1 text-sm capitalize ${filter === f ? "bg-ink text-white" : "bg-surface text-muted border border-line"}`}>
            {f}
          </button>
        ))}
      </div>
      <div className="card mt-4 overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-muted">
            <tr>
              <th className="p-4 font-medium">Role</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium">Hiring manager</th>
              <th className="p-4 font-medium">Applicants</th>
              <th className="p-4 font-medium">Created</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody>
            {shown.map((j) => (
              <tr key={j.id} className="border-b border-line last:border-0">
                <td className="p-4">
                  <p className="font-medium">{j.title} <span className="ml-1 font-mono text-xs font-normal text-muted">{j.job_code}</span></p>
                  <p className="text-xs text-muted">{[j.department?.name, j.location].filter(Boolean).join(" · ")}{j.visibility === "internal" && " · Internal only"}</p>
                </td>
                <td className="p-4"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_STYLE[j.status]}`}>{j.status}</span></td>
                <td className="p-4 text-muted">{j.hiring_manager?.full_name ?? "–"}</td>
                <td className="p-4">{j.applications?.[0]?.count ?? 0}</td>
                <td className="p-4 text-muted">{fmtDate(j.created_at)}</td>
                <td className="p-4 text-right whitespace-nowrap">
                  <Link href={`/admin/jobs/${j.id}/pipeline`} className="text-brand hover:underline">Pipeline</Link>
                  {staff.role !== "hiring_manager" && (
                    <Link href={`/admin/jobs/${j.id}`} className="ml-4 text-muted hover:text-ink">Edit</Link>
                  )}
                </td>
              </tr>
            ))}
            {jobs && shown.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-muted">No jobs here yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
