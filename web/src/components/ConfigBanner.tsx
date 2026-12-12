import { configProblems } from "@/lib/supabase";

// Visible warning when web/.env.local is missing values. Renders nothing once configured.
export function ConfigBanner() {
  if (configProblems.length === 0) return null;
  return (
    <div role="alert" className="border-b border-amber-300 bg-amber-50 px-6 py-3 text-sm text-amber-900">
      <p className="font-semibold">Setup needed: sign-in and data won&apos;t work until web/.env.local is filled in.</p>
      <ul className="mt-1 list-disc pl-5">
        {configProblems.map((p) => <li key={p}>{p}</li>)}
      </ul>
      <p className="mt-1">After editing it, stop and restart <code>npm run dev</code>.</p>
    </div>
  );
}
