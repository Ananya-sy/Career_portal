// Flat illustrations in brand colors for the "Life at Techforcz" cards.
export function CollaborateArt() {
  return (
    <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden>
      <rect width="320" height="200" fill="#eaf1ff" />
      <circle cx="270" cy="40" r="60" fill="#38bdf8" opacity="0.18" />
      <rect x="70" y="120" width="180" height="12" rx="6" fill="#0f3d91" />
      <rect x="85" y="132" width="8" height="45" fill="#0f3d91" />
      <rect x="227" y="132" width="8" height="45" fill="#0f3d91" />
      {/* screen on wall */}
      <rect x="110" y="22" width="100" height="62" rx="8" fill="#0a1f44" />
      <path d="M122 70 L142 52 L160 62 L180 40 L198 48" stroke="#38bdf8" strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* people */}
      <g>
        <circle cx="95" cy="80" r="13" fill="#f4b183" />
        <path d="M75 120 q20 -38 40 0" fill="#1e5bd8" />
        <circle cx="160" cy="88" r="13" fill="#8d5524" />
        <path d="M140 122 q20 -36 40 0" fill="#38bdf8" />
        <circle cx="225" cy="80" r="13" fill="#e0ac69" />
        <path d="M205 120 q20 -38 40 0" fill="#0f3d91" />
      </g>
      <rect x="130" y="110" width="26" height="10" rx="2" fill="#94a3b8" />
      <rect x="190" y="110" width="22" height="10" rx="2" fill="#94a3b8" />
    </svg>
  );
}

export function LearnArt() {
  return (
    <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden>
      <rect width="320" height="200" fill="#f0f9ff" />
      <circle cx="60" cy="50" r="55" fill="#1e5bd8" opacity="0.12" />
      {/* laptop */}
      <rect x="90" y="60" width="140" height="88" rx="8" fill="#0a1f44" />
      <rect x="100" y="70" width="120" height="68" rx="4" fill="#1e5bd8" />
      <rect x="112" y="82" width="60" height="6" rx="3" fill="#bae6fd" />
      <rect x="112" y="96" width="90" height="6" rx="3" fill="#7dd3fc" />
      <rect x="112" y="110" width="45" height="6" rx="3" fill="#bae6fd" />
      <path d="M75 148 h170 l-12 14 h-146 z" fill="#0f3d91" />
      {/* lightbulb */}
      <g className="animate-float" style={{ transformOrigin: "260px 50px" }}>
        <circle cx="260" cy="48" r="20" fill="#facc15" />
        <rect x="252" y="66" width="16" height="10" rx="3" fill="#94a3b8" />
        <path d="M260 14 v-8 M232 26 l-6 -6 M288 26 l6 -6" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* books */}
      <rect x="30" y="130" width="46" height="10" rx="2" fill="#38bdf8" />
      <rect x="34" y="120" width="40" height="10" rx="2" fill="#1e5bd8" />
      <rect x="28" y="140" width="50" height="10" rx="2" fill="#0f3d91" />
    </svg>
  );
}

export function GrowArt() {
  return (
    <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden>
      <rect width="320" height="200" fill="#eef2ff" />
      <circle cx="250" cy="150" r="70" fill="#38bdf8" opacity="0.15" />
      {[40, 80, 120, 160].map((x, i) => (
        <rect key={x} x={x} y={160 - (i + 1) * 28} width="26" height={(i + 1) * 28} rx="4" fill={i === 3 ? "#1e5bd8" : "#93c5fd"} />
      ))}
      <path d="M45 120 L95 95 L135 80 L185 40" stroke="#0f3d91" strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray="6 8" />
      {/* rocket */}
      <g className="animate-float" style={{ transformOrigin: "240px 70px" }}>
        <path d="M240 30 c18 14 22 40 12 62 h-24 c-10 -22 -6 -48 12 -62z" fill="#0a1f44" />
        <circle cx="240" cy="58" r="8" fill="#38bdf8" />
        <path d="M228 80 l-12 14 h14z M252 80 l12 14 h-14z" fill="#1e5bd8" />
        <path d="M234 94 q6 20 12 0" fill="#f97316" />
      </g>
      <rect x="30" y="160" width="260" height="4" rx="2" fill="#0f3d91" opacity="0.4" />
    </svg>
  );
}
