import { COMPANY_NAME } from "@/lib/supabase";

// Company logo. Defaults to the badge on techforcz.com; to self-host, save it as
// web/public/logo.webp and set NEXT_PUBLIC_LOGO_URL=/logo.webp
const LOGO_URL = process.env.NEXT_PUBLIC_LOGO_URL ?? "https://www.techforcz.com/services-brand-badge-nav.webp";

export function Logo({ size = 32 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={LOGO_URL} alt={`${COMPANY_NAME} logo`} width={size} height={size} className="rounded-lg object-contain" />
  );
}
