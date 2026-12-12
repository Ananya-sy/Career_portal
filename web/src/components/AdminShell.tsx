"use client";
import { Logo } from "@/components/Logo";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { Avatar } from "@/components/Avatar";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/types";
import type { Staff } from "@/lib/types";

const StaffContext = createContext<Staff | null>(null);
export const useStaff = () => useContext(StaffContext)!;

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/jobs", label: "Jobs" },
  { href: "/admin/interviews", label: "Interviews" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [staff, setStaff] = useState<Staff | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Staff>("/admin/me")
      .then(setStaff)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) router.replace("/login?next=/admin");
        else setError(e.message);
      });
  }, [router]);

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login?next=/admin");
  }

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center px-6">
        <div className="card max-w-sm text-center">
          <p>{error}</p>
          <button className="btn-ghost mt-4" onClick={signOut}>Sign in with another account</button>
        </div>
      </main>
    );
  }
  if (!staff) return <p className="p-10 text-center text-muted">Loading…</p>;

  return (
    <StaffContext.Provider value={staff}>
      <AdminFrame staff={staff} pathname={pathname} onSignOut={signOut}>{children}</AdminFrame>
    </StaffContext.Provider>
  );
}

const ICONS: Record<string, string> = {
  "/admin": "M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z",
  "/admin/jobs": "M4 7h16v13H4zM9 7V4h6v3",
  "/admin/interviews": "M8 2v4M16 2v4M3 10h18M5 4h14v17H5z",
  "/admin/settings": "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4",
};

function AdminFrame({ staff, pathname, onSignOut, children }: { staff: Staff; pathname: string; onSignOut: () => void; children: React.ReactNode }) {
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = (
    <nav className="space-y-1">
      {NAV.map((n) => {
        const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
        return (
          <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active ? "bg-white/15 font-medium text-white shadow-inner" : "text-white/65 hover:bg-white/10 hover:text-white"}`}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[n.href]} /></svg>
            {n.label}
          </Link>
        );
      })}
      <div className="my-3 border-t border-white/10" />
      <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/65 hover:bg-white/10 hover:text-white">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z" /></svg>
        Careers site
      </Link>
      <Link href="/profile" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/65 hover:bg-white/10 hover:text-white">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" /></svg>
        My profile
      </Link>
    </nav>
  );
  const footer = (
    <div className="mt-auto flex items-center gap-3 rounded-xl bg-white/10 p-3 text-sm">
      <Avatar name={staff.full_name} email={staff.email} src={me?.profile.avatar_url} size={36} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-white">{staff.full_name ?? staff.email}</p>
        <p className="text-xs text-white/60">{ROLE_LABEL[staff.role]}</p>
      </div>
      <button onClick={onSignOut} title="Sign out" className="text-white/60 hover:text-white">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9" /></svg>
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="relative hidden w-64 shrink-0 flex-col gap-6 overflow-hidden bg-navy p-4 md:flex">
        <div className="animate-blob pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-brand opacity-40 blur-3xl" />
        <Link href="/admin" className="relative flex items-center gap-2.5 px-2 pt-2 font-semibold text-white">
          <Logo size={34} /> Hiring workspace
        </Link>
        <div className="relative flex flex-1 flex-col">{nav}{footer}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between bg-navy px-4 py-3 text-white md:hidden">
          <Link href="/admin" className="flex items-center gap-2 font-semibold"><Logo size={28} /> Hiring</Link>
          <button onClick={() => setOpen((o) => !o)} aria-label="Menu" className="grid h-9 w-9 place-items-center">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
          </button>
        </header>
        {open && <div className="flex flex-col gap-4 bg-navy p-4 md:hidden">{nav}{footer}</div>}
        <main className="animate-fade-up flex-1 overflow-x-auto p-6 md:p-10 [animation-duration:400ms]">{children}</main>
      </div>
    </div>
  );
}
