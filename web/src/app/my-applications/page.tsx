"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/types";
import { useAuth } from "@/lib/auth";

interface MyApplication {
  id: string;
  status: "active" | "rejected" | "hired" | "withdrawn";
  created_at: string;
  stage: { name: string };
  job: { title: string; slug: string; location: string };
}

const STATUS_TEXT: Record<MyApplication["status"], string> = {
  active: "In review",
  hired: "Offer accepted",
  rejected: "Not selected",
  withdrawn: "Withdrawn",
};

export default function MyApplications() {
  const { session, loading } = useAuth();
  const [apps, setApps] = useState<MyApplication[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    api<MyApplication[]>("/me/applications").then(setApps).catch((e) => setError(e.message));
  }, [session]);

  return (
    <>
      <SiteHeader active="applications" />
      <main className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-2xl font-bold">My applications</h1>
        {!loading && !session && (
          <div className="card mt-6 text-center">
            <p className="text-muted">Sign in to see the roles you&apos;ve applied for.</p>
            <Link href="/login?next=/my-applications" className="btn-primary mt-4">Sign in</Link>
          </div>
        )}
        {error && <p className="card mt-6 text-center text-muted">{error}</p>}
        {apps && (
          <ul className="mt-6 space-y-3">
            {apps.map((a) => (
              <li key={a.id} className="card flex items-center justify-between">
                <div>
                  <Link href={`/jobs/${a.job.slug}`} className="font-semibold hover:text-brand">{a.job.title}</Link>
                  <p className="text-sm text-muted">Applied {fmtDate(a.created_at)}</p>
                </div>
                <span className="badge">{a.status === "active" ? a.stage.name : STATUS_TEXT[a.status]}</span>
              </li>
            ))}
            {apps.length === 0 && (
              <li className="card text-center text-muted">
                You haven&apos;t applied for anything yet. <Link href="/#jobs" className="text-brand">Browse open roles</Link>
              </li>
            )}
          </ul>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
