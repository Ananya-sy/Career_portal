"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useStaff } from "@/components/AdminShell";

interface Dashboard {
  open_jobs: number;
  active_applications: number;
  new_this_week: number;
  by_stage: Record<string, number>;
}

const STAGE_ORDER = ["Applied", "Screening", "Interview", "Offer"];

export default function AdminDashboard() {
  const staff = useStaff();
  const [d, setD] = useState<Dashboard | null>(null);

  useEffect(() => {
    api<Dashboard>("/admin/dashboard").then(setD).catch(() => {});
  }, []);

  const max = Math.max(1, ...STAGE_ORDER.map((s) => d?.by_stage[s] ?? 0));

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-bold">Hi {staff.full_name?.split(" ")[0] ?? "there"} 👋</h1>
      <p className="text-muted">Here&apos;s what&apos;s happening in hiring.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ["Open roles", d?.open_jobs],
          ["Active candidates", d?.active_applications],
          ["New this week", d?.new_this_week],
        ].map(([label, value]) => (
          <div key={label as string} className="card">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 text-3xl font-semibold">{value ?? "–"}</p>
          </div>
        ))}
      </div>

      <div className="card mt-6">
        <h2 className="font-semibold">Candidates by stage</h2>
        <div className="mt-4 space-y-3">
          {STAGE_ORDER.map((s) => {
            const n = d?.by_stage[s] ?? 0;
            return (
              <div key={s} className="flex items-center gap-3 text-sm">
                <span className="w-24 text-muted">{s}</span>
                <div className="h-3 flex-1 rounded-full bg-canvas">
                  <div className="h-3 rounded-full bg-brand" style={{ width: `${(n / max) * 100}%` }} />
                </div>
                <span className="w-8 text-right font-medium">{n}</span>
              </div>
            );
          })}
        </div>
      </div>

      {staff.role !== "hiring_manager" && (
        <Link href="/admin/jobs/new" className="btn-primary mt-6">Post a new job</Link>
      )}
    </div>
  );
}
