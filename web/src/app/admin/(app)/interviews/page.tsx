"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Interview {
  id: string;
  scheduled_at: string;
  duration_minutes: number;
  mode: string;
  meeting_link: string | null;
  status: string;
  interviewer: { full_name: string | null } | null;
  application: { id: string; candidate: { full_name: string }; job: { title: string } };
}

export default function Interviews() {
  const [items, setItems] = useState<Interview[] | null>(null);
  useEffect(() => {
    api<Interview[]>("/admin/interviews").then(setItems).catch(() => setItems([]));
  }, []);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Upcoming interviews</h1>
      <ul className="mt-6 space-y-3">
        {items?.map((i) => (
          <li key={i.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link href={`/admin/applications/${i.application.id}`} className="font-semibold hover:text-brand">
                {i.application.candidate.full_name}
              </Link>
              <p className="text-sm text-muted">{i.application.job.title} · with {i.interviewer?.full_name ?? "TBD"}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-medium">{new Date(i.scheduled_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</p>
              <p className="capitalize text-muted">{i.mode} · {i.duration_minutes} min · {i.status}</p>
              {i.meeting_link && <a href={i.meeting_link} target="_blank" rel="noreferrer" className="text-brand">Join</a>}
            </div>
          </li>
        ))}
        {items?.length === 0 && <li className="card text-center text-muted">No upcoming interviews.</li>}
      </ul>
    </div>
  );
}
