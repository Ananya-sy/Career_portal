import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ApplyForm } from "@/components/ApplyForm";
import { ReferForm } from "@/components/ReferForm";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { publicApi } from "@/lib/api";
import { EMPLOYMENT_LABEL, MODE_LABEL, fmtDate, type Job } from "@/lib/types";

export default function JobPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader active="jobs" />
      <Suspense fallback={<div className="mx-auto max-w-6xl px-6 py-12"><div className="card h-64 animate-pulse" /></div>}>
        <JobDetail params={params} />
      </Suspense>
      <SiteFooter />
    </>
  );
}

async function JobDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const job = await publicApi<Job>(`/jobs/${encodeURIComponent(slug)}`);
  if (!job) notFound();

  return (
      <main className="mx-auto grid max-w-6xl gap-10 px-6 py-12 lg:grid-cols-[1fr_380px]">
        <article>
          <Link href="/#jobs" className="text-sm text-muted hover:text-ink">← All roles</Link>
          <h1 className="mt-3 text-3xl font-bold">{job.title}</h1>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            {job.job_code && <span className="badge font-mono">Job ID: {job.job_code}</span>}
            {job.department && <span className="badge">{job.department.name}</span>}
            <span className="badge">{EMPLOYMENT_LABEL[job.employment_type]}</span>
            <span className="badge">{MODE_LABEL[job.work_mode]}</span>
            {job.location && <span className="badge">{job.location}</span>}
          </div>
          {job.salary_range && <p className="mt-3 text-sm text-muted">Compensation: {job.salary_range}</p>}
          {job.closes_at && <p className="text-sm text-muted">Applications close {fmtDate(job.closes_at)}</p>}

          <h2 className="mt-8 text-lg font-semibold">About the role</h2>
          <div className="mt-2 whitespace-pre-line leading-7 text-ink/90">{job.description}</div>
          {job.requirements && (
            <>
              <h2 className="mt-8 text-lg font-semibold">What we&apos;re looking for</h2>
              <div className="mt-2 whitespace-pre-line leading-7 text-ink/90">{job.requirements}</div>
            </>
          )}
        </article>
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <ApplyForm job={job} />
          <ReferForm job={job} />
        </aside>
      </main>
  );
}
