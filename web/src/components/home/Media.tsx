"use client";
import { useEffect, useRef, useState } from "react";
import { HERO_VIDEO, PHOTOS } from "@/lib/media";

// Image that quietly falls back to a brand gradient if it can't load.
export function Photo({ src, alt, className = "", imgClassName = "" }: { src: string; alt: string; className?: string; imgClassName?: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`overflow-hidden ${className.includes("absolute") ? "" : "relative"} ${className}`}>
      {failed ? (
        <div className="photo-fallback absolute inset-0" aria-label={alt} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} onError={() => setFailed(true)} className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`} />
      )}
    </div>
  );
}

// Hero background: animated gradient, a faint slowly-zooming office scene, and an
// optional video (set HERO_VIDEO above). A navy tint keeps the text readable.
export function HeroBackdrop() {
  const [videoOk, setVideoOk] = useState(true);
  return (
    <div className="absolute inset-0" aria-hidden>
      <div className="animated-gradient absolute inset-0 opacity-90" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={PHOTOS.office} alt="" className="kenburns absolute inset-0 h-full w-full object-cover opacity-[0.12] mix-blend-luminosity" />
      {HERO_VIDEO && videoOk && (
        <video autoPlay muted loop playsInline onError={() => setVideoOk(false)} className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-screen">
          <source src={HERO_VIDEO} type="video/mp4" onError={() => setVideoOk(false)} />
        </video>
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/85 to-navy/40" />
    </div>
  );
}

// Moves its children slightly with the mouse for a parallax feel.
export function Parallax({ children, strength = 18 }: { children: React.ReactNode; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth - 0.5) * strength;
        const y = (e.clientY / window.innerHeight - 0.5) * strength;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotateX(${-y / 4}deg) rotateY(${x / 4}deg)`;
      });
    };
    window.addEventListener("mousemove", onMove);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [strength]);
  return (
    <div style={{ perspective: 1000 }}>
      <div ref={ref} style={{ transition: "transform 0.2s ease-out", transformStyle: "preserve-3d" }}>{children}</div>
    </div>
  );
}

// Animated "network" of dots and flowing lines, used behind dark sections.
export function NetworkScene({ className = "" }: { className?: string }) {
  const nodes = [
    [80, 120], [220, 60], [360, 150], [500, 80], [640, 170], [780, 70], [920, 140], [1060, 60], [1180, 150],
    [150, 260], [430, 280], [710, 300], [990, 270],
  ];
  const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [0, 9], [2, 10], [4, 11], [6, 12], [9, 10], [10, 11], [11, 12], [12, 8]];
  return (
    <svg viewBox="0 0 1260 340" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      {links.map(([a, b], i) => (
        <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1.5" className="dash-flow" style={{ animationDelay: `${-i * 0.2}s` }} />
      ))}
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="3" fill="#38bdf8" className="ping-dot" style={{ animationDelay: `${-i * 0.37}s` }} />
          <circle cx={x} cy={y} r="3.5" fill="#bae6fd" />
        </g>
      ))}
    </svg>
  );
}
