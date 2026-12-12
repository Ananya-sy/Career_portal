import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ConfigBanner } from "@/components/ConfigBanner";
import { COMPANY_NAME } from "@/lib/supabase";
import { PHOTOS } from "@/lib/media";

// Floating illustrated scenes and sparkles behind the sign-in card.
// All styles live in this file (inline + the <style> block below) so the
// background works even if globals.css is out of date or cached.
type Box = React.CSSProperties;
const TILES: { src: string; style: Box }[] = [
  { src: PHOTOS.team, style: { left: "4%", top: "10%", width: 260, animationDelay: "0s" } },
  { src: PHOTOS.code, style: { right: "5%", top: "8%", width: 230, animationDelay: "-3s" } },
  { src: PHOTOS.collab, style: { left: "7%", bottom: "8%", width: 230, animationDelay: "-5s" } },
  { src: PHOTOS.meeting, style: { right: "6%", bottom: "10%", width: 270, animationDelay: "-1.5s" } },
];
const SPARKS = Array.from({ length: 24 }, (_, i) => ({
  x: (i * 41) % 100,
  s: 2 + (i % 4),
  d: 12 + ((i * 7) % 14),
  delay: (i * 3) % 20,
  o: 0.15 + ((i * 13) % 40) / 100,
}));

const fill: Box = { position: "absolute", inset: 0, width: "100%", height: "100%" };
const blob: Box = { position: "absolute", width: "26rem", height: "26rem", borderRadius: 9999, filter: "blur(64px)", opacity: 0.5, animation: "authBlob 18s ease-in-out infinite" };

const AUTH_CSS = `
@keyframes authPan { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
@keyframes authZoom { from { transform: scale(1); } to { transform: scale(1.12) translate(-2%, -2%); } }
@keyframes authBlob { 0%, 100% { transform: translate(0, 0) scale(1); } 33% { transform: translate(40px, -30px) scale(1.08); } 66% { transform: translate(-30px, 20px) scale(0.95); } }
@keyframes authDrift { 0%, 100% { transform: translateY(0) rotate(-1.5deg); } 50% { transform: translateY(-18px) rotate(1.5deg); } }
@keyframes authRise { from { transform: translateY(0); } to { transform: translateY(-110vh); } }
@media (max-width: 900px) { .auth-tile-x { display: none !important; } }
@media (prefers-reduced-motion: reduce) { .auth-bg-x * { animation: none !important; } }
`;

// Centered white card on a full-screen animated background.
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: "relative", minHeight: "100vh", overflow: "hidden", background: "#0a1f44" }}>
      <style>{AUTH_CSS}</style>
      <div className="auth-bg-x" aria-hidden style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", overflow: "hidden" }}>
        <div style={{ ...fill, background: "linear-gradient(120deg, #0a1f44, #1e5bd8, #0f3d91, #38bdf8, #0a1f44)", backgroundSize: "300% 300%", animation: "authPan 16s ease infinite" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PHOTOS.office} alt="" style={{ ...fill, objectFit: "cover", opacity: 0.14, mixBlendMode: "luminosity", animation: "authZoom 18s ease-in-out infinite alternate" }} />
        <div style={{ ...blob, left: "-8rem", top: "-8rem", background: "#1e5bd8" }} />
        <div style={{ ...blob, right: "-6rem", top: "30%", background: "#38bdf8", opacity: 0.3, animationDelay: "-6s" }} />
        <div style={{ ...blob, left: "35%", bottom: "-10rem", background: "#6366f1", opacity: 0.3, animationDelay: "-12s" }} />
        {TILES.map((t) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={t.src}
            src={t.src}
            alt=""
            className="auth-tile-x"
            style={{ position: "absolute", height: "auto", borderRadius: 20, border: "1px solid rgba(255,255,255,0.18)", boxShadow: "0 20px 50px rgba(0,0,0,0.35)", opacity: 0.55, animation: "authDrift 10s ease-in-out infinite", ...t.style }}
          />
        ))}
        {SPARKS.map((p, i) => (
          <span key={i} style={{ position: "absolute", bottom: -10, left: `${p.x}%`, width: p.s, height: p.s, borderRadius: 9999, background: "#fff", opacity: p.o, animation: `authRise ${p.d}s linear -${p.delay}s infinite` }} />
        ))}
        <div style={{ ...fill, background: "radial-gradient(ellipse at center, rgba(10,31,68,0.15) 0%, rgba(10,31,68,0.55) 70%)" }} />
      </div>
      <div style={{ position: "relative", zIndex: 1 }}>
        <ConfigBanner />
        <main style={{ display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center", padding: "3rem 1.5rem" }}>
          <div style={{ width: "100%", maxWidth: "28rem" }}>
            <Link href="/" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 24, fontWeight: 600, color: "#ffffff", textShadow: "0 1px 6px rgba(0,0,0,0.35)" }}>
              <Logo size={36} /> {COMPANY_NAME} <span style={{ fontWeight: 400, color: "rgba(255,255,255,0.75)" }}>Careers</span>
            </Link>
            <div className="card p-8" style={{ background: "#fff", boxShadow: "0 25px 60px rgba(0,0,0,0.35)" }}>{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
}

export function GoogleButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="btn w-full border border-line bg-white py-2.5 text-ink shadow-sm hover:bg-canvas">
      <svg viewBox="0 0 48 48" className="h-5 w-5">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      Continue with Google
    </button>
  );
}
