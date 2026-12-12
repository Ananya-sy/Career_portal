"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { ROLE_LABEL, fmtDate, type Education, type Experience, type Profile } from "@/lib/types";

type Tab = "overview" | "career" | "applications" | "referrals" | "resume" | "settings";
const TABS: { key: Tab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "career", label: "Experience & education" },
  { key: "applications", label: "Applications" },
  { key: "referrals", label: "My referrals" },
  { key: "resume", label: "Resume" },
  { key: "settings", label: "Settings" },
];

interface MyApplication {
  id: string;
  status: "active" | "rejected" | "hired" | "withdrawn";
  created_at: string;
  updated_at: string;
  stage: { name: string; position: number };
  job: { title: string; slug: string; location: string; department: { name: string } | null };
}

export default function ProfilePage() {
  const router = useRouter();
  const { session, me, meError, loading, refresh } = useAuth();
  // Opens a tab from the link, e.g. /profile?tab=referrals
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === "undefined") return "overview";
    const t = new URLSearchParams(window.location.search).get("tab");
    return TABS.some((x) => x.key === t) ? (t as Tab) : "overview";
  });

  useEffect(() => {
    if (!loading && !session) router.replace("/login?next=/profile");
  }, [loading, session, router]);

  const p = me?.profile;

  async function save(patch: Partial<Profile>) {
    await api("/me/profile", { method: "PATCH", body: JSON.stringify(patch) });
    await refresh();
  }

  if (!p) {
    return (
      <>
        <SiteHeader active="profile" />
        <div className="mx-auto max-w-6xl px-6 py-10">
          {meError ? (
            <div className="card mx-auto max-w-lg text-center">
              <p className="font-semibold">We couldn&apos;t load your profile</p>
              <p className="mt-2 text-sm text-muted">{meError}</p>
              <button className="btn-primary mt-5" onClick={() => refresh()}>Try again</button>
            </div>
          ) : (
            <div className="h-56 animate-pulse rounded-3xl bg-slate-200" />
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <SiteHeader active="profile" />
      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* ---------- Header card ---------- */}
        <section className="animate-fade-up overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
          <div className="relative h-36 overflow-hidden bg-gradient-to-r from-navy via-brand-dark to-brand md:h-44">
            <div className="bg-grid absolute inset-0 opacity-60" />
            <div className="animate-blob absolute -right-10 -top-16 h-64 w-64 rounded-full bg-accent opacity-40 blur-3xl" />
          </div>
          <div className="relative flex flex-col gap-4 px-6 pb-6 md:flex-row md:items-end md:justify-between md:px-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-end">
              <Avatar name={p.full_name} email={p.email} src={p.avatar_url} size={120} className="-mt-16 border-4 border-white shadow-lg" />
              <div className="md:pb-2">
                <h1 className="text-2xl font-bold md:text-3xl">{p.full_name}</h1>
                <p className="text-muted">{p.headline || "Add a headline so recruiters know what you do"}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {p.location && <Chip icon="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z">{p.location}</Chip>}
                  <Chip icon="M4 4h16v16H4zM4 7l8 6 8-6">{p.email}</Chip>
                  {me.staff && <span className="rounded-full bg-brand px-2.5 py-1 font-medium text-white">{ROLE_LABEL[me.staff.role]}</span>}
                </div>
              </div>
            </div>
            <div className="flex gap-2 md:pb-2">
              <button className="btn-ghost" onClick={() => setTab("resume")}>Resume</button>
              <button className="btn-primary" onClick={() => setTab("overview")}>Edit profile</button>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-t border-line px-4 md:px-6">
            {TABS.filter((t) => t.key !== "referrals" || me.staff).map((t) => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`relative whitespace-nowrap px-4 py-3.5 text-sm font-medium transition ${tab === t.key ? "text-brand" : "text-muted hover:text-ink"}`}>
                {t.label}
                {tab === t.key && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brand" />}
              </button>
            ))}
          </nav>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div key={tab} className="animate-fade-up space-y-6 [animation-duration:400ms]">
            {tab === "overview" && <OverviewTab p={p} save={save} />}
            {tab === "career" && <CareerTab p={p} save={save} />}
            {tab === "applications" && <ApplicationsTab />}
            {tab === "referrals" && me.staff && <ReferralsTab />}
            {tab === "resume" && <ResumeTab p={p} onChange={refresh} />}
            {tab === "settings" && <SettingsTab providers={me.providers} email={p.email} />}
          </div>

          {/* ---------- Side column ---------- */}
          <aside className="space-y-6">
            <Strength p={p} />
            <section className="card">
              <h3 className="font-semibold">Contact information</h3>
              <dl className="mt-3 space-y-3 text-sm">
                <Row label="Email" value={p.email} />
                <Row label="Phone" value={p.phone} />
                <Row label="LinkedIn" value={p.linkedin_url} link />
                <Row label="Portfolio" value={p.portfolio_url} link />
              </dl>
            </section>
            {me.staff && (
              <section className="card bg-gradient-to-br from-navy to-brand-dark text-white">
                <h3 className="font-semibold">Hiring access</h3>
                <p className="mt-1 text-sm text-white/70">You&apos;re signed in as {ROLE_LABEL[me.staff.role]}.</p>
                <div className="mt-4 grid gap-2 text-sm">
                  <Link href="/admin" className="rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20">Open hiring dashboard →</Link>
                  <Link href="/admin/jobs" className="rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20">Jobs &amp; pipeline →</Link>
                  {me.staff.role === "admin" && <Link href="/admin/settings" className="rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20">Team &amp; settings →</Link>}
                </div>
              </section>
            )}
            <p className="px-1 text-xs text-muted">Member since {fmtDate(p.created_at)}</p>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

/* ---------- Pieces ---------- */

function Chip({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1 text-muted ring-1 ring-line">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2"><path d={icon} /></svg>
      {children}
    </span>
  );
}

function Row({ label, value, link }: { label: string; value: string | null; link?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="truncate">{value ? (link ? <a href={value} target="_blank" rel="noreferrer" className="text-brand hover:underline">{value.replace(/^https?:\/\/(www\.)?/, "")}</a> : value) : <span className="text-muted">Not added</span>}</dd>
    </div>
  );
}

function Strength({ p }: { p: Profile }) {
  const checks = useMemo(
    () => [
      ["Headline", !!p.headline],
      ["Location", !!p.location],
      ["About you", !!p.about],
      ["Skills", p.skills.length > 0],
      ["Experience", p.experience.length > 0],
      ["Education", p.education.length > 0],
      ["Phone", !!p.phone],
      ["Resume", !!p.resume_name],
    ] as const,
    [p],
  );
  const pct = Math.round((checks.filter(([, ok]) => ok).length / checks.length) * 100);
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <section className="card">
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
          <circle cx="40" cy="40" r={r} fill="none" stroke="var(--brand-soft)" strokeWidth="8" />
          <circle cx="40" cy="40" r={r} fill="none" stroke="var(--brand)" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="transition-all duration-1000" />
        </svg>
        <div>
          <p className="text-2xl font-bold">{pct}%</p>
          <p className="text-sm text-muted">Profile strength</p>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-1.5 text-xs">
        {checks.map(([label, ok]) => (
          <li key={label} className={`flex items-center gap-1.5 ${ok ? "text-ink" : "text-muted"}`}>
            <span className={`grid h-4 w-4 place-items-center rounded-full text-[10px] ${ok ? "bg-emerald-500 text-white" : "bg-slate-200"}`}>{ok ? "✓" : ""}</span>
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Section({ title, editing, onEdit, children }: { title: string; editing?: boolean; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <section className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {onEdit && !editing && (
          <button onClick={onEdit} className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-canvas hover:text-brand" aria-label={`Edit ${title}`}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z" /></svg>
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function useSaver(save: (patch: Partial<Profile>) => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(patch: Partial<Profile>, done: () => void) {
    setBusy(true);
    setError("");
    try {
      await save(patch);
      done();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

function FormButtons({ busy, onCancel, error }: { busy: boolean; onCancel: () => void; error: string }) {
  return (
    <>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </>
  );
}

function OverviewTab({ p, save }: { p: Profile; save: (patch: Partial<Profile>) => Promise<void> }) {
  const [edit, setEdit] = useState<"" | "basic" | "about" | "skills">("");
  const { busy, error, run } = useSaver(save);
  const [skills, setSkills] = useState<string[]>(p.skills);
  const [skillInput, setSkillInput] = useState("");

  return (
    <>
      <Section title="Personal details" editing={edit === "basic"} onEdit={() => setEdit("basic")}>
        {edit === "basic" ? (
          <form className="grid gap-4 md:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const v = (k: string) => String(f.get(k) ?? "").trim();
            run({ full_name: v("full_name"), headline: v("headline") || null, location: v("location") || null, phone: v("phone") || null, linkedin_url: v("linkedin_url") || null, portfolio_url: v("portfolio_url") || null }, () => setEdit(""));
          }}>
            <Field name="full_name" label="Full name" defaultValue={p.full_name} required />
            <Field name="headline" label="Headline" defaultValue={p.headline} placeholder="e.g. Frontend Developer · React & TypeScript" />
            <Field name="location" label="Location" defaultValue={p.location} placeholder="City, Country" />
            <Field name="phone" label="Phone" defaultValue={p.phone} type="tel" />
            <Field name="linkedin_url" label="LinkedIn URL" defaultValue={p.linkedin_url} type="url" />
            <Field name="portfolio_url" label="Portfolio / website" defaultValue={p.portfolio_url} type="url" />
            <div className="md:col-span-2 space-y-2"><FormButtons busy={busy} error={error} onCancel={() => setEdit("")} /></div>
          </form>
        ) : (
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <Row label="Full name" value={p.full_name} />
            <Row label="Headline" value={p.headline} />
            <Row label="Location" value={p.location} />
            <Row label="Phone" value={p.phone} />
          </dl>
        )}
      </Section>

      <Section title="About" editing={edit === "about"} onEdit={() => setEdit("about")}>
        {edit === "about" ? (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run({ about: String(new FormData(e.currentTarget).get("about") ?? "").trim() || null }, () => setEdit("")); }}>
            <textarea name="about" className="input" rows={6} defaultValue={p.about ?? ""} placeholder="A few lines about you, what you enjoy working on and what you're looking for next." />
            <FormButtons busy={busy} error={error} onCancel={() => setEdit("")} />
          </form>
        ) : p.about ? (
          <p className="whitespace-pre-line text-sm leading-6 text-ink/90">{p.about}</p>
        ) : (
          <Empty onClick={() => setEdit("about")}>Tell recruiters a bit about yourself.</Empty>
        )}
      </Section>

      <Section title="Skills" editing={edit === "skills"} onEdit={() => { setSkills(p.skills); setEdit("skills"); }}>
        {edit === "skills" ? (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run({ skills }, () => setEdit("")); }}>
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span key={s} className="badge gap-1.5">{s}<button type="button" onClick={() => setSkills(skills.filter((x) => x !== s))}>×</button></span>
              ))}
            </div>
            <input className="input" value={skillInput} placeholder="Type a skill and press Enter" onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  const v = skillInput.trim();
                  if (v && !skills.includes(v)) setSkills([...skills, v]);
                  setSkillInput("");
                }
              }} />
            <FormButtons busy={busy} error={error} onCancel={() => setEdit("")} />
          </form>
        ) : p.skills.length ? (
          <div className="flex flex-wrap gap-2">{p.skills.map((s) => <span key={s} className="badge">{s}</span>)}</div>
        ) : (
          <Empty onClick={() => setEdit("skills")}>Add skills like React, Python or Project management.</Empty>
        )}
      </Section>
    </>
  );
}

function CareerTab({ p, save }: { p: Profile; save: (patch: Partial<Profile>) => Promise<void> }) {
  const { busy, error, run } = useSaver(save);
  const [exp, setExp] = useState<Experience[] | null>(null);
  const [edu, setEdu] = useState<Education[] | null>(null);

  return (
    <>
      <Section title="Work experience" editing={!!exp} onEdit={() => setExp(p.experience.length ? p.experience : [{ title: "", company: "" }])}>
        {exp ? (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run({ experience: exp.filter((x) => x.title && x.company) }, () => setExp(null)); }}>
            {exp.map((x, i) => (
              <div key={i} className="grid gap-3 rounded-xl border border-line p-4 md:grid-cols-2">
                <Input label="Job title" value={x.title} onChange={(v) => setExp(exp.map((y, j) => (j === i ? { ...y, title: v } : y)))} />
                <Input label="Company" value={x.company} onChange={(v) => setExp(exp.map((y, j) => (j === i ? { ...y, company: v } : y)))} />
                <Input label="From" value={x.start ?? ""} placeholder="Jan 2022" onChange={(v) => setExp(exp.map((y, j) => (j === i ? { ...y, start: v } : y)))} />
                <Input label="To" value={x.end ?? ""} placeholder="Present" onChange={(v) => setExp(exp.map((y, j) => (j === i ? { ...y, end: v } : y)))} />
                <div className="md:col-span-2">
                  <label className="label">What you did</label>
                  <textarea className="input" rows={3} value={x.description ?? ""} onChange={(e) => setExp(exp.map((y, j) => (j === i ? { ...y, description: e.target.value } : y)))} />
                </div>
                <button type="button" className="text-left text-sm text-red-600" onClick={() => setExp(exp.filter((_, j) => j !== i))}>Remove</button>
              </div>
            ))}
            <button type="button" className="btn-ghost" onClick={() => setExp([...exp, { title: "", company: "" }])}>+ Add another role</button>
            <FormButtons busy={busy} error={error} onCancel={() => setExp(null)} />
          </form>
        ) : p.experience.length ? (
          <Timeline items={p.experience.map((x) => ({ title: x.title, sub: x.company, when: [x.start, x.end || "Present"].filter(Boolean).join(" – "), body: x.description }))} />
        ) : (
          <Empty onClick={() => setExp([{ title: "", company: "" }])}>Add your work history.</Empty>
        )}
      </Section>

      <Section title="Education" editing={!!edu} onEdit={() => setEdu(p.education.length ? p.education : [{ school: "" }])}>
        {edu ? (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run({ education: edu.filter((x) => x.school) }, () => setEdu(null)); }}>
            {edu.map((x, i) => (
              <div key={i} className="grid gap-3 rounded-xl border border-line p-4 md:grid-cols-2">
                <Input label="School / university" value={x.school} onChange={(v) => setEdu(edu.map((y, j) => (j === i ? { ...y, school: v } : y)))} />
                <Input label="Degree" value={x.degree ?? ""} onChange={(v) => setEdu(edu.map((y, j) => (j === i ? { ...y, degree: v } : y)))} />
                <Input label="From" value={x.start ?? ""} placeholder="2018" onChange={(v) => setEdu(edu.map((y, j) => (j === i ? { ...y, start: v } : y)))} />
                <Input label="To" value={x.end ?? ""} placeholder="2022" onChange={(v) => setEdu(edu.map((y, j) => (j === i ? { ...y, end: v } : y)))} />
                <button type="button" className="text-left text-sm text-red-600" onClick={() => setEdu(edu.filter((_, j) => j !== i))}>Remove</button>
              </div>
            ))}
            <button type="button" className="btn-ghost" onClick={() => setEdu([...edu, { school: "" }])}>+ Add another</button>
            <FormButtons busy={busy} error={error} onCancel={() => setEdu(null)} />
          </form>
        ) : p.education.length ? (
          <Timeline items={p.education.map((x) => ({ title: x.school, sub: x.degree ?? "", when: [x.start, x.end].filter(Boolean).join(" – ") }))} />
        ) : (
          <Empty onClick={() => setEdu([{ school: "" }])}>Add your education.</Empty>
        )}
      </Section>
    </>
  );
}

function Timeline({ items }: { items: { title: string; sub: string; when: string; body?: string }[] }) {
  return (
    <ol className="space-y-5 border-l-2 border-brand-soft pl-5">
      {items.map((x, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-brand ring-2 ring-brand-soft" />
          <p className="font-medium">{x.title}</p>
          <p className="text-sm text-muted">{x.sub}{x.when && ` · ${x.when}`}</p>
          {x.body && <p className="mt-1 whitespace-pre-line text-sm text-ink/80">{x.body}</p>}
        </li>
      ))}
    </ol>
  );
}

const STATUS_TEXT = { active: "In progress", hired: "Hired", rejected: "Not selected", withdrawn: "Withdrawn" };
const STEPS = ["Applied", "Screening", "Interview", "Offer"];

function ApplicationsTab() {
  const [apps, setApps] = useState<MyApplication[] | null>(null);
  useEffect(() => {
    api<MyApplication[]>("/me/applications").then(setApps).catch(() => setApps([]));
  }, []);
  if (!apps) return <div className="card h-32 animate-pulse" />;
  if (!apps.length) return <div className="card text-center text-muted">No applications yet. <Link href="/#jobs" className="text-brand">Browse open roles</Link></div>;
  return (
    <>
      {apps.map((a) => {
        const idx = a.status === "hired" ? STEPS.length : STEPS.indexOf(a.stage.name);
        return (
          <section key={a.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <Link href={`/jobs/${a.job.slug}`} className="font-semibold hover:text-brand">{a.job.title}</Link>
                <p className="text-sm text-muted">{[a.job.department?.name, a.job.location].filter(Boolean).join(" · ")} · Applied {fmtDate(a.created_at)}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${a.status === "rejected" ? "bg-slate-100 text-slate-600" : a.status === "hired" ? "bg-emerald-50 text-emerald-700" : "bg-brand-soft text-brand-dark"}`}>
                {a.status === "active" ? a.stage.name : STATUS_TEXT[a.status]}
              </span>
            </div>
            {a.status !== "rejected" && a.status !== "withdrawn" && (
              <ol className="mt-4 grid grid-cols-4 gap-2">
                {STEPS.map((s, i) => (
                  <li key={s}>
                    <div className={`h-1.5 rounded-full ${i <= idx ? "bg-brand" : "bg-slate-200"}`} />
                    <p className={`mt-1 text-[11px] ${i <= idx ? "text-ink" : "text-muted"}`}>{s}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        );
      })}
    </>
  );
}

interface MyReferral {
  id: string;
  status: "active" | "rejected" | "hired" | "withdrawn";
  created_at: string;
  referral_note: string | null;
  candidate: { full_name: string; email: string } | null;
  job: { title: string; slug: string; job_code: string } | null;
  stage: { name: string } | null;
}

function ReferralsTab() {
  const [refs, setRefs] = useState<MyReferral[] | null>(null);
  useEffect(() => {
    api<MyReferral[]>("/me/referrals").then(setRefs).catch(() => setRefs([]));
  }, []);
  if (!refs) return <div className="card h-32 animate-pulse" />;
  if (!refs.length)
    return (
      <div className="card text-center text-muted">
        You haven&apos;t referred anyone yet. Open any job and use <b>Refer a candidate</b>. <Link href="/#jobs" className="text-brand">Browse open roles</Link>
      </div>
    );
  return (
    <>
      {refs.map((r) => (
        <section key={r.id} className="card flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-semibold">{r.candidate?.full_name}</p>
            <p className="text-sm text-muted">{r.candidate?.email}</p>
            {r.job && (
              <p className="mt-1 text-sm">
                <Link href={`/jobs/${r.job.slug}`} className="hover:text-brand">{r.job.title}</Link>
                <span className="ml-2 font-mono text-xs text-muted">{r.job.job_code}</span>
              </p>
            )}
            <p className="text-xs text-muted">Referred {fmtDate(r.created_at)}</p>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${r.status === "rejected" ? "bg-slate-100 text-slate-600" : r.status === "hired" ? "bg-emerald-50 text-emerald-700" : "bg-brand-soft text-brand-dark"}`}>
            {r.status === "active" ? r.stage?.name : STATUS_TEXT[r.status]}
          </span>
        </section>
      ))}
    </>
  );
}

function ResumeTab({ p, onChange }: { p: Profile; onChange: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("resume", file);
      await api("/me/resume", { method: "POST", body: form });
      await onChange();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function view() {
    try {
      const { url } = await api<{ url: string }>("/me/resume");
      window.open(url, "_blank", "noopener");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Section title="Resume">
      {p.resume_name && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-line bg-canvas p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-red-50 text-xs font-bold text-red-600">{p.resume_name.split(".").pop()?.toUpperCase()}</span>
            <div>
              <p className="font-medium">{p.resume_name}</p>
              <p className="text-xs text-muted">Uploaded {fmtDate(p.resume_uploaded_at)}</p>
            </div>
          </div>
          <button className="btn-ghost" onClick={view}>View</button>
        </div>
      )}
      <label className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line p-10 text-center transition hover:border-brand hover:bg-brand-soft/40 ${busy ? "opacity-60" : ""}`}>
        <svg viewBox="0 0 24 24" className="h-10 w-10 text-brand" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v4h16v-4" /></svg>
        <p className="mt-3 font-medium">{busy ? "Uploading…" : p.resume_name ? "Replace your resume" : "Upload your resume"}</p>
        <p className="text-sm text-muted">PDF or Word, up to 5 MB. We&apos;ll use it when you apply.</p>
        <input type="file" accept=".pdf,.doc,.docx" className="hidden" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
    </Section>
  );
}

function SettingsTab({ providers, email }: { providers: string[]; email: string }) {
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const hasPassword = providers.includes("email");

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setError("");
    if (pw.length < 8) return setError("Use at least 8 characters.");
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) setError(error.message);
    else {
      setMsg(hasPassword ? "Password updated." : "Password set. You can now also sign in with your email and password.");
      setPw("");
    }
  }

  return (
    <>
      <Section title="Sign-in methods">
        <ul className="space-y-2 text-sm">
          <li className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2">
            <span>Google</span>
            <span className={providers.includes("google") ? "text-emerald-600" : "text-muted"}>{providers.includes("google") ? "Connected" : "Not connected"}</span>
          </li>
          <li className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2">
            <span>Email &amp; password ({email})</span>
            <span className={hasPassword ? "text-emerald-600" : "text-muted"}>{hasPassword ? "Active" : "Not set"}</span>
          </li>
        </ul>
      </Section>
      <Section title={hasPassword ? "Change password" : "Set a password"}>
        <form onSubmit={changePassword} className="flex flex-col gap-3 sm:flex-row">
          <input className="input" type="password" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          <button className="btn-primary whitespace-nowrap">Save password</button>
        </form>
        {msg && <p className="mt-2 text-sm text-emerald-700">{msg}</p>}
        {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      </Section>
    </>
  );
}

function Field({ name, label, defaultValue, ...rest }: { name: string; label: string; defaultValue?: string | null } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "defaultValue">) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input className="input" id={name} name={name} defaultValue={defaultValue ?? ""} {...rest} />
    </div>
  );
}

function Input({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Empty({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full rounded-xl border border-dashed border-line p-4 text-left text-sm text-muted hover:border-brand hover:text-brand">
      + {children}
    </button>
  );
}
