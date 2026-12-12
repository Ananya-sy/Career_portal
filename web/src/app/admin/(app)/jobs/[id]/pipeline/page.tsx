"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { fmtDate, type Job, type Stage } from "@/lib/types";

interface Card {
  id: string;
  stage_id: string;
  status: string;
  created_at: string;
  source?: string;
  referrer?: { full_name: string | null } | null;
  candidate: { full_name: string; email: string };
  feedback: { rating: number }[];
}

export default function Pipeline({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [job, setJob] = useState<Job | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [dragging, setDragging] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Job>(`/admin/jobs/${id}`).then(setJob).catch((e) => setError(e.message));
    api<Stage[]>("/admin/stages").then(setStages).catch(() => {});
    api<Card[]>(`/admin/applications?job_id=${id}`).then(setCards).catch(() => {});
  }, [id]);

  async function move(cardId: string, stageId: string) {
    const card = cards.find((c) => c.id === cardId);
    if (!card || card.stage_id === stageId) return;
    const before = cards;
    setCards(cards.map((c) => (c.id === cardId ? { ...c, stage_id: stageId } : c)));
    try {
      await api(`/admin/applications/${cardId}/stage`, { method: "PATCH", body: JSON.stringify({ stage_id: stageId }) });
    } catch (e) {
      setCards(before);
      setError(e instanceof Error ? e.message : "Could not move candidate");
    }
  }

  const avg = (f: { rating: number }[]) =>
    f.length ? (f.reduce((s, x) => s + x.rating, 0) / f.length).toFixed(1) : null;

  return (
    <div>
      <Link href="/admin/jobs" className="text-sm text-muted hover:text-ink">← Jobs</Link>
      <h1 className="mt-2 text-2xl font-bold">{job?.title ?? "Pipeline"}{job?.job_code && <span className="ml-2 align-middle font-mono text-sm font-normal text-muted">{job.job_code}</span>}</h1>
      <p className="text-sm text-muted">Drag candidates between stages.</p>
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

      <div className="mt-6 flex gap-4 overflow-x-auto pb-4">
        {stages.map((s) => {
          const inStage = cards.filter((c) => c.stage_id === s.id);
          return (
            <section
              key={s.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => dragging && move(dragging, s.id)}
              className="w-64 shrink-0 rounded-xl bg-slate-100 p-3"
            >
              <h2 className="mb-3 flex items-center justify-between px-1 text-sm font-semibold">
                {s.name} <span className="text-muted">{inStage.length}</span>
              </h2>
              <div className="min-h-24 space-y-2">
                {inStage.map((c) => (
                  <Link
                    key={c.id}
                    href={`/admin/applications/${c.id}`}
                    draggable
                    onDragStart={() => setDragging(c.id)}
                    onDragEnd={() => setDragging(null)}
                    className="block rounded-lg border border-line bg-surface p-3 text-sm shadow-sm hover:border-brand"
                  >
                    <p className="font-medium">{c.candidate.full_name}</p>
                    <p className="truncate text-xs text-muted">{c.candidate.email}</p>
                    {c.source === "referral" && (
                      <span className="mt-1.5 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                        Referred{c.referrer?.full_name ? ` by ${c.referrer.full_name}` : ""}
                      </span>
                    )}
                    <div className="mt-2 flex justify-between text-xs text-muted">
                      <span>{fmtDate(c.created_at)}</span>
                      {avg(c.feedback) && <span>★ {avg(c.feedback)}</span>}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
