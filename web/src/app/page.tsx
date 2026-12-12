import { Suspense } from "react";
import { JobBoard } from "@/components/JobBoard";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Reveal } from "@/components/Reveal";
import { HeroVisual } from "@/components/home/HeroVisual";
import { CollaborateArt, GrowArt, LearnArt } from "@/components/home/Illustrations";
import { HeroActions, HeroGreeting, TypeWords } from "@/components/home/Motion";
import { HeroBackdrop, NetworkScene, Parallax, Photo } from "@/components/home/Media";
import { PHOTOS } from "@/lib/media";
import { publicApi } from "@/lib/api";
import { COMPANY_NAME } from "@/lib/supabase";
import type { Department, Job } from "@/lib/types";

async function OpenRoles() {
  const [jobs, departments] = await Promise.all([
    publicApi<Job[]>("/jobs"),
    publicApi<Department[]>("/departments"),
  ]);
  if (jobs === null) {
    return <p className="card text-muted">We couldn&apos;t load jobs right now. Please try again shortly.</p>;
  }
  return <JobBoard jobs={jobs} departments={departments ?? []} />;
}

// Deterministic "random" particles so server and browser render the same thing.
const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  x: (i * 37) % 100,
  s: 2 + (i % 4),
  d: 10 + ((i * 7) % 14),
  delay: (i * 3) % 20,
  o: 0.15 + ((i * 13) % 40) / 100,
}));


// Our people, shown as scrolling cards. Edit names, roles and the line under each card here.
// The line describes the team's work; replace it with a real quote from the person if you like.
const PEOPLE = [
  { name: "Jayalakshmi", role: "Managing Director", text: "I shipped to production in my first week. The team trusts you from day one." },
  { name: "Harish Sable", role: "Program Manager", text: "Every project teaches me something new, and there's always someone to learn from." },
  { name: "Pruthvi Raj HN", role: "Architect", text: "Design has a real seat at the table here. Our ideas actually ship." },
  { name: "Ananya Yadav", role: "Full Stack Developer", text: "Flexible hours and great mentors made growing my career feel natural." },
  { name: "Menika", role: "Full Stack Developer", text: "Quality is everyone's job here, and that makes work genuinely enjoyable." },
  { name: "Charan", role: "Full Stack Developer", text: "We celebrate wins together and look out for each other. It feels like family." },
  { name: "Aditya", role: "Full Stack Developer", text: "I shipped to production in my first week. The team trusts you from day one." },
  { name: "Priyanka", role: "DevOps Engineer", text: "Every project teaches me something new, and there's always someone to learn from." },
  { name: "Noel", role: "DevOps Engineer", text: "Design has a real seat at the table here. Our ideas actually ship." },
  { name: "Vivek", role: "DevOps Engineer", text: "Flexible hours and great mentors made growing my career feel natural." },
  { name: "Subramanyam", role: "AI / ML Engineer", text: "Quality is everyone's job here, and that makes work genuinely enjoyable." },
  { name: "Prajakta", role: "AI / ML Engineer", text: "We celebrate wins together and look out for each other. It feels like family." },
];
const PEOPLE_ROWS = [PEOPLE.slice(0, 6), PEOPLE.slice(6)];
const initialsOf = (n: string) => n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

const SKILLS = [
  "Cloud Engineering", "AI & Machine Learning", "Full-Stack Development", "DevOps", "Data Engineering",
  "Cybersecurity", "UI/UX Design", "Product Management", "Quality Engineering", "Mobile Apps",
];

const PERKS = [
  { title: "Real impact", text: "Ship work that clients use every day, from day one.", icon: "M13 2 3 14h9l-1 8 10-12h-9l1-8z" },
  { title: "Learn constantly", text: "Certifications, mentors and time set aside to level up.", icon: "M12 3 2 8l10 5 10-5-10-5zM6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5" },
  { title: "Flexible work", text: "Hybrid and remote options that fit how you work best.", icon: "M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" },
  { title: "Health & wellbeing", text: "Medical cover for you and your family, plus wellness days.", icon: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z" },
  { title: "Grow your career", text: "Clear paths, regular reviews and room to take on more.", icon: "M3 17l6-6 4 4 8-8M14 7h7v7" },
  { title: "Great people", text: "A friendly, curious team that celebrates wins together.", icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" },
];

const LIFE = [
  { title: "Build together", text: "Small, cross-functional teams that own problems end to end.", Art: CollaborateArt },
  { title: "Never stop learning", text: "Workshops, tech talks and a budget for courses you choose.", Art: LearnArt },
  { title: "Grow fast", text: "Take on bigger challenges as quickly as you're ready for them.", Art: GrowArt },
];

const STEPS = [
  { n: "01", title: "Apply", text: "Sign in with Google and send your resume in a couple of minutes." },
  { n: "02", title: "Screening", text: "Our team reviews your profile and reaches out within a week." },
  { n: "03", title: "Interviews", text: "Meet the people you'd work with. Ask us anything." },
  { n: "04", title: "Offer", text: "Get a clear offer and a warm welcome to the team." },
];

export default function CareersHome() {
  return (
    <>
      <SiteHeader active="home" />

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-navy text-white">
        <HeroBackdrop />
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div className="animate-blob absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand opacity-50 blur-3xl" />
        <div className="animate-blob absolute -right-24 top-20 h-[24rem] w-[24rem] rounded-full bg-accent opacity-30 blur-3xl [animation-delay:-6s]" />
        <div className="animate-blob absolute bottom-[-10rem] left-1/3 h-[22rem] w-[22rem] rounded-full bg-indigo-500 opacity-30 blur-3xl [animation-delay:-12s]" />

        {PARTICLES.map((pt, i) => (
          <span key={i} className="particle absolute rounded-full bg-white" style={{ left: `${pt.x}%`, bottom: "-10px", width: pt.s, height: pt.s, animationDuration: `${pt.d}s`, animationDelay: `-${pt.delay}s`, opacity: pt.o }} />
        ))}

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 md:py-24 lg:grid-cols-2">
          <div>
            <HeroGreeting company={COMPANY_NAME} />
            <h1 className="animate-fade-up mt-6 text-4xl font-bold leading-tight tracking-tight [animation-delay:120ms] md:text-6xl">
              Engineering Intelligence.
              <br />
              <span className="text-shimmer">Enabling Excellence.</span>
            </h1>
            <p className="animate-fade-up mt-6 max-w-xl text-lg text-white/75 [animation-delay:240ms]">
              Join {COMPANY_NAME} as a{" "}
              <TypeWords words={["Software Engineer", "UI/UX Designer", "Data Scientist", "Cloud Architect", "Problem Solver"]} />
              <br />
              Find a role that fits you and apply in minutes.
            </p>
            <HeroActions company={COMPANY_NAME} />
          </div>
          <div className="animate-fade-up [animation-delay:300ms]">
            <Parallax>
              <HeroVisual />
            </Parallax>
          </div>
        </div>

        {/* skills marquee */}
        <div className="relative border-t border-white/10 bg-white/5 py-4 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
          <div className="animate-marquee flex w-max gap-10 whitespace-nowrap text-sm font-medium text-white/70">
            {[...SKILLS, ...SKILLS].map((s, i) => (
              <span key={i} className="flex items-center gap-10">{s}<span className="text-accent">✦</span></span>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Why join ---------- */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="badge">Why {COMPANY_NAME}</span>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">A place to do your best work</h2>
          <p className="mt-3 text-muted">We invest in people first. Here&apos;s what you can expect when you join us.</p>
        </Reveal>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PERKS.map((p, i) => (
            <Reveal key={p.title} delay={i * 80}>
              <div className="card group h-full transition duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/10">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent text-white shadow-lg shadow-brand/20 transition group-hover:scale-110">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={p.icon} /></svg>
                </span>
                <h3 className="mt-4 font-semibold">{p.title}</h3>
                <p className="mt-1 text-sm text-muted">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- Life at ---------- */}
      <section id="life" className="bg-gradient-to-b from-brand-soft/60 to-canvas py-20">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal className="max-w-2xl">
            <span className="badge">Life at {COMPANY_NAME}</span>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">Work that challenges you. People who support you.</h2>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {LIFE.map(({ title, text, Art }, i) => {
              const photo = [PHOTOS.meeting, PHOTOS.laptop, PHOTOS.desk][i];
              return (
              <Reveal key={title} delay={i * 120}>
                <article className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                  {/* photo by default, illustration fades in on hover */}
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <div className="absolute inset-0"><Art /></div>
                    <Photo src={photo} alt={title} className="absolute inset-0 transition-opacity duration-500 group-hover:opacity-0" imgClassName="transition duration-700 group-hover:scale-110" />
                  </div>
                  <div className="p-5">
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-sm text-muted">{text}</p>
                  </div>
                </article>
              </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- Our people ---------- */}
      <section className="relative overflow-hidden bg-navy py-20 text-white">
        <NetworkScene className="pointer-events-none absolute inset-0 h-full w-full opacity-60" />
        <Reveal className="relative mx-auto max-w-2xl px-6 text-center">
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-accent">Our people</span>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">Hear it from the team</h2>
        </Reveal>
        <div className="relative mt-12 space-y-5 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
          {PEOPLE_ROWS.map((row, r) => (
            <div key={r} className={`flex w-max gap-5 ${r === 0 ? "animate-marquee" : "animate-marquee-reverse"} hover:[animation-play-state:paused]`}>
              {[...row, ...row, ...row].map((q, i) => (
                <figure key={i} className="w-80 shrink-0 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                  <blockquote className="text-sm leading-6 text-white/85">“{q.text}”</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-xs font-semibold">{initialsOf(q.name)}</span>
                    <span>
                      <span className="block text-sm font-medium">{q.name}</span>
                      <span className="block text-xs text-white/60">{q.role}</span>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Hiring process ---------- */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="badge">How we hire</span>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">Simple, transparent, quick</h2>
        </Reveal>
        <Reveal>
        <ol className="relative mt-12 grid gap-6 md:grid-cols-4">
          <div className="absolute left-0 right-0 top-7 hidden h-0.5 bg-line md:block" />
          <div className="process-line absolute left-0 right-0 top-7 hidden h-0.5 bg-gradient-to-r from-brand via-accent to-brand md:block" />
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 120}>
              <li className="relative text-center">
                <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-full bg-navy text-lg font-bold text-white ring-8 ring-canvas">{s.n}</span>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
        </Reveal>
      </section>

      {/* ---------- Open roles ---------- */}
      <section id="jobs" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-14">
        <Reveal>
          <h2 className="mb-6 text-3xl font-bold">Open roles</h2>
        </Reveal>
        <Suspense fallback={<div className="card h-32 animate-pulse" />}>
          <OpenRoles />
        </Suspense>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="mx-auto max-w-6xl px-6 pt-10">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-navy px-8 py-14 text-center text-white">
            <Photo src={PHOTOS.office} alt="" className="absolute inset-0" imgClassName="kenburns opacity-30" />
            <div className="absolute inset-0 bg-gradient-to-br from-navy via-navy/80 to-brand-dark/70" />
            <div className="animate-blob absolute -left-10 -top-20 h-64 w-64 rounded-full bg-brand opacity-60 blur-3xl" />
            <div className="animate-blob absolute -bottom-20 right-0 h-64 w-64 rounded-full bg-accent opacity-40 blur-3xl [animation-delay:-8s]" />
            <div className="relative">
              <h2 className="text-3xl font-bold md:text-4xl">Don&apos;t see the right role?</h2>
              <p className="mx-auto mt-3 max-w-xl text-white/75">We&apos;re always happy to meet great people. Sign in, keep an eye on new openings, and apply the moment one fits.</p>
              <a href="#jobs" className="btn mt-8 bg-white px-6 py-3 text-navy hover:bg-brand-soft">Browse all roles</a>
            </div>
          </div>
        </Reveal>
      </section>

      <SiteFooter />
    </>
  );
}
