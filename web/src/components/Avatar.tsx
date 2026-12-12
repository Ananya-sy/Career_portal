import { initials } from "@/lib/auth";

export function Avatar({ name, email, src, size = 36, className = "" }: { name?: string | null; email?: string; src?: string | null; size?: number; className?: string }) {
  const style = { width: size, height: size, fontSize: Math.max(11, size * 0.38) };
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" referrerPolicy="no-referrer" style={style} className={`shrink-0 rounded-full object-cover ${className}`} />;
  }
  return (
    <span style={style} className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-accent font-semibold text-white ${className}`}>
      {initials(name, email)}
    </span>
  );
}
