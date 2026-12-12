"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";

// Cycles through words with a typewriter effect.
export function TypeWords({ words }: { words: string[] }) {
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = words[i % words.length];
    const done = !deleting && text === word;
    const empty = deleting && text === "";
    const t = setTimeout(
      () => {
        if (done) setDeleting(true);
        else if (empty) {
          setDeleting(false);
          setI((n) => n + 1);
        } else setText(deleting ? word.slice(0, text.length - 1) : word.slice(0, text.length + 1));
      },
      done ? 1600 : deleting ? 45 : 90,
    );
    return () => clearTimeout(t);
  }, [text, deleting, i, words]);

  return (
    <span className="text-accent">
      {text}
      <span className="ml-0.5 inline-block w-[3px] animate-pulse bg-accent align-middle" style={{ height: "0.9em" }} />
    </span>
  );
}

// Counts up from 0 when scrolled into view.
export function CountUp({ to, suffix = "", decimals = 0 }: { to: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - start) / 1600);
        setVal(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{val.toFixed(decimals)}{suffix}</span>;
}

// Personal greeting in the hero once signed in.
export function HeroGreeting({ company }: { company: string }) {
  const { session, me } = useAuth();
  const first = me?.profile.full_name?.split(" ")[0];
  return (
    <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm backdrop-blur">
      <span className="relative flex h-2 w-2">
        <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
      </span>
      {session && first ? <>Welcome back, {first} 👋</> : <>We&apos;re hiring at {company}</>}
    </span>
  );
}

export function HeroActions({ company }: { company: string }) {
  const { session, me } = useAuth();
  return (
    <div className="animate-fade-up mt-8 flex flex-wrap gap-3 [animation-delay:360ms]">
      <a href="#jobs" className="btn bg-white px-6 py-3 text-navy shadow-lg shadow-brand/30 hover:bg-brand-soft">
        See open roles
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 10h12m-5-5 5 5-5 5" /></svg>
      </a>
      {session ? (
        <Link href={me?.staff ? "/admin" : "/my-applications"} className="btn border border-white/30 px-6 py-3 text-white hover:bg-white/10">
          {me?.staff ? "Open hiring workspace" : "My applications"}
        </Link>
      ) : (
        <a href="#life" className="btn border border-white/30 px-6 py-3 text-white hover:bg-white/10">Life at {company}</a>
      )}
    </div>
  );
}
