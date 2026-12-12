"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { ConfigBanner } from "@/components/ConfigBanner";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/lib/auth";
import { COMPANY_NAME } from "@/lib/supabase";
import { ROLE_LABEL } from "@/lib/types";

type NavKey = "home" | "jobs" | "applications" | "profile" | "none";

export function SiteHeader({ active = "none" }: { active?: NavKey; overHero?: boolean }) {
  const { session, me, loading, signOut } = useAuth();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const staff = me?.staff;
  const name = me?.profile.full_name ?? session?.user.email ?? "";

  const links: { key: NavKey; href: string; label: string; show: boolean }[] = [
    { key: "home", href: "/", label: "Home", show: true },
    { key: "jobs", href: "/#jobs", label: "Open roles", show: true },
    { key: "applications", href: "/my-applications", label: "My applications", show: !!session },
  ];

  async function handleSignOut() {
    setMenuOpen(false);
    setMobileOpen(false);
    await signOut();
    router.push("/");
  }

  return (
    <>
      <ConfigBanner />
      <header className={`site-nav ${scrolled ? "is-scrolled" : ""}`}>
        <div className="site-nav__inner">
          <div className="site-nav__left">
            <Link href="/" className="site-nav__brand">
              <Logo size={36} />
              <span className="site-nav__brand-name">
                {COMPANY_NAME}
                <span className="site-nav__brand-sub">Careers</span>
              </span>
            </Link>
            <nav className="site-nav__links" aria-label="Main">
              {links.filter((l) => l.show).map((l) => (
                <Link key={l.key} href={l.href} className={`site-nav__link ${active === l.key ? "is-active" : ""}`}>
                  {l.label}
                </Link>
              ))}
              {staff && (
                <Link href="/admin" className="site-nav__link site-nav__link--staff">
                  <span className="site-nav__dot" />
                  Hiring workspace
                </Link>
              )}
            </nav>
          </div>

          <div className="site-nav__right">
            {loading ? (
              <span className="h-9 w-9 animate-pulse rounded-full bg-slate-300/40" />
            ) : session ? (
              <div ref={menuRef} className="relative">
                <button onClick={() => setMenuOpen((o) => !o)} className="site-nav__account" aria-haspopup="menu" aria-expanded={menuOpen}>
                  <Avatar name={name} email={session.user.email} src={me?.profile.avatar_url} size={32} />
                  <span className="max-w-[140px] truncate text-sm font-medium text-ink">{me?.profile.full_name?.split(" ")[0] ?? "Account"}</span>
                  <svg viewBox="0 0 20 20" className={`h-4 w-4 text-muted transition ${menuOpen ? "rotate-180" : ""}`} fill="currentColor"><path d="M5.2 7.2a.75.75 0 0 1 1.06 0L10 10.94l3.74-3.74a.75.75 0 1 1 1.06 1.06l-4.27 4.27a.75.75 0 0 1-1.06 0L5.2 8.26a.75.75 0 0 1 0-1.06z" /></svg>
                </button>
                {menuOpen && (
                  <div role="menu" className="animate-fade-up absolute right-0 mt-3 w-72 overflow-hidden rounded-2xl border border-line bg-white shadow-2xl [animation-duration:250ms]">
                    <div className="flex items-center gap-3 bg-gradient-to-br from-navy to-brand-dark p-4 text-white">
                      <Avatar name={name} email={session.user.email} src={me?.profile.avatar_url} size={44} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{name}</p>
                        <p className="truncate text-xs text-white/70">{session.user.email}</p>
                        {staff && <span className="mt-1 inline-block rounded-full bg-white/15 px-2 py-0.5 text-[11px]">{ROLE_LABEL[staff.role]}</span>}
                      </div>
                    </div>
                    <div className="p-2 text-sm">
                      <MenuLink href="/profile" onClick={() => setMenuOpen(false)} icon="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z">My profile</MenuLink>
                      <MenuLink href="/my-applications" onClick={() => setMenuOpen(false)} icon="M9 12h6M9 16h6M7 3h7l5 5v13H7z">My applications</MenuLink>
                      {staff && (
                        <>
                          <div className="my-2 border-t border-line" />
                          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Hiring</p>
                          <MenuLink href="/admin" onClick={() => setMenuOpen(false)} icon="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z">Dashboard</MenuLink>
                          <MenuLink href="/admin/jobs" onClick={() => setMenuOpen(false)} icon="M4 7h16v13H4zM9 7V4h6v3">Jobs &amp; pipeline</MenuLink>
                          <MenuLink href="/admin/interviews" onClick={() => setMenuOpen(false)} icon="M8 2v4M16 2v4M3 10h18M5 4h14v17H5z">Interviews</MenuLink>
                          {staff.role === "admin" && (
                            <MenuLink href="/admin/settings" onClick={() => setMenuOpen(false)} icon="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4.6V4.5a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 1 1 0 4z">Team &amp; settings</MenuLink>
                          )}
                        </>
                      )}
                      <div className="my-2 border-t border-line" />
                      <button onClick={handleSignOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9" /></svg>
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/login" className="site-nav__signin">Sign in</Link>
                <Link href="/login?mode=signup" className="btn-primary">Create account</Link>
              </>
            )}
            <button className="site-nav__burger" onClick={() => setMobileOpen((o) => !o)} aria-label="Menu">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
                {mobileOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="site-nav__mobile animate-fade-up [animation-duration:250ms]">
            {session && (
              <div className="mb-2 flex items-center gap-3 px-3 py-2">
                <Avatar name={name} email={session.user.email} src={me?.profile.avatar_url} size={40} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{name}</p>
                  <p className="truncate text-xs text-muted">{session.user.email}</p>
                </div>
              </div>
            )}
            {links.filter((l) => l.show).map((l) => (
              <Link key={l.key} href={l.href} onClick={() => setMobileOpen(false)} className={active === l.key ? "is-active" : ""}>{l.label}</Link>
            ))}
            {session && <Link href="/profile" onClick={() => setMobileOpen(false)}>My profile</Link>}
            {staff && <Link href="/admin" onClick={() => setMobileOpen(false)} style={{ color: "var(--brand)" }}>Hiring workspace</Link>}
            {session ? (
              <button onClick={handleSignOut} style={{ color: "#dc2626" }}>Sign out</button>
            ) : (
              <Link href="/login" onClick={() => setMobileOpen(false)} style={{ color: "var(--brand)", fontWeight: 600 }}>Sign in / Create account</Link>
            )}
          </div>
        )}
      </header>
    </>
  );
}

function MenuLink({ href, icon, children, onClick }: { href: string; icon: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <Link href={href} onClick={onClick} role="menuitem" className="flex items-center gap-3 rounded-lg px-3 py-2 text-ink hover:bg-canvas">
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
      {children}
    </Link>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-muted md:flex-row">
        <div className="flex items-center gap-2">
          <Logo size={24} />
          <span>© {COMPANY_NAME}. All rights reserved.</span>
        </div>
        <div className="flex gap-5">
          <Link href="/#jobs" className="hover:text-ink">Open roles</Link>
          <Link href="/my-applications" className="hover:text-ink">My applications</Link>
          <Link href="/profile" className="hover:text-ink">Profile</Link>
        </div>
      </div>
    </footer>
  );
}
