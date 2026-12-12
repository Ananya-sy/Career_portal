// Floating "product" cards for the hero. Pure SVG/CSS, no image files needed.
const AVATARS = [
  ["AY", "from-sky-400 to-blue-600"],
  ["MK", "from-fuchsia-400 to-purple-600"],
  ["CH", "from-amber-300 to-orange-500"],
  ["AD", "from-emerald-300 to-teal-600"],
];

export function HeroVisual() {
  return (
    <div className="relative mx-auto h-[440px] w-full max-w-[520px] select-none" aria-hidden>
      {/* orbit rings */}
      <div className="absolute inset-0 m-auto h-[380px] w-[380px] rounded-full border border-white/10" />
      <div className="absolute inset-0 m-auto h-[260px] w-[260px] rounded-full border border-dashed border-white/15 [animation:spin_40s_linear_infinite]" />
      <div className="absolute inset-0 m-auto grid h-28 w-28 place-items-center rounded-3xl bg-gradient-to-br from-brand to-accent shadow-[0_0_80px_rgba(56,189,248,0.55)]">
        <svg viewBox="0 0 48 48" className="h-14 w-14 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 18 6 24l8 6M34 18l8 6-8 6M28 12l-8 24" />
        </svg>
      </div>

      {/* code card */}
      <div className="animate-float absolute left-0 top-6 w-64 rounded-2xl border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur-md">
        <div className="mb-3 flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>
        <div className="space-y-2 font-mono text-[11px] leading-none">
          <p><span className="text-fuchsia-300">const</span> <span className="text-sky-300">you</span> <span className="text-white/60">=</span> <span className="text-amber-200">&quot;talented&quot;</span>;</p>
          <p><span className="text-fuchsia-300">await</span> <span className="text-emerald-300">techforcz</span><span className="text-white/60">.</span><span className="text-sky-300">join</span>(you);</p>
          <p className="text-white/40">{"// build what's next"}</p>
          <div className="h-1.5 w-3/4 rounded bg-white/15" />
          <div className="h-1.5 w-1/2 rounded bg-white/15" />
        </div>
      </div>

      {/* growth chart card */}
      <div className="animate-float-slow absolute bottom-6 right-0 w-60 rounded-2xl border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur-md [animation-delay:-3s]">
        <p className="text-xs text-white/60">Career growth</p>
        <p className="text-lg font-semibold text-white">+120%</p>
        <svg viewBox="0 0 200 70" className="mt-2 h-16 w-full">
          <defs>
            <linearGradient id="hv-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#38bdf8" stopOpacity="0.5" />
              <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 60 C30 55 45 40 70 42 S110 25 130 28 170 8 200 6 V70 H0 Z" fill="url(#hv-area)" />
          <path className="animate-draw" d="M0 60 C30 55 45 40 70 42 S110 25 130 28 170 8 200 6" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>

      {/* team card */}
      <div className="animate-float absolute right-2 top-0 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 shadow-2xl backdrop-blur-md [animation-delay:-1.5s]">
        <p className="mb-2 text-xs text-white/60">Your future team</p>
        <div className="flex -space-x-2">
          {AVATARS.map(([i, g]) => (
            <span key={i} className={`grid h-9 w-9 place-items-center rounded-full border-2 border-navy bg-gradient-to-br ${g} text-xs font-semibold text-white`}>{i}</span>
          ))}
          <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-dashed border-white/40 text-xs text-white">+you</span>
        </div>
      </div>

      {/* hired badge */}
      <div className="animate-float-slow absolute bottom-16 left-6 flex items-center gap-3 rounded-full border border-white/15 bg-white/10 py-2 pl-2 pr-4 shadow-2xl backdrop-blur-md [animation-delay:-4s]">
        <span className="relative grid h-8 w-8 place-items-center rounded-full bg-emerald-400">
          <span className="animate-pulse-ring absolute inset-0 rounded-full bg-emerald-400" />
          <svg viewBox="0 0 20 20" className="relative h-4 w-4 text-navy" fill="none" stroke="currentColor" strokeWidth="3"><path d="m5 10 3 3 7-7" /></svg>
        </span>
        <span className="text-sm font-medium text-white">Offer accepted!</span>
      </div>
    </div>
  );
}
