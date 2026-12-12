"use client";
import { use, useEffect, useState } from "react";
import { JobForm } from "@/components/JobForm";
import { api } from "@/lib/api";
import type { Job } from "@/lib/types";

export default function EditJob({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Job>(`/admin/jobs/${id}`).then(setJob).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="text-red-700">{error}</p>;
  if (!job) return <p className="text-muted">Loading…</p>;
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Edit job</h1>
      <JobForm job={job} />
    </>
  );
}
