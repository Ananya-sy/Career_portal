"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNext } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

function Callback() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState(params.get("error_description") ?? "");
  const started = useRef(false);

  useEffect(() => {
    if (started.current || params.get("error_description")) return;
    started.current = true;
    const next = safeNext(params.get("next"));
    const code = params.get("code");
    (async () => {
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          // The link may have been opened twice; if we already have a session, carry on.
          const { data } = await supabase.auth.getSession();
          if (!data.session) return setError(error.message);
        }
      }
      router.replace(next);
    })();
  }, [params, router]);

  if (error) {
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <p className="font-semibold">We couldn&apos;t sign you in</p>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <Link href="/login" className="btn-primary mt-6">Back to sign in</Link>
      </div>
    );
  }
  return (
    <div className="grid min-h-screen place-items-center">
      <div className="flex flex-col items-center gap-4 text-muted">
        <span className="h-10 w-10 animate-spin rounded-full border-4 border-brand-soft border-t-brand" />
        Signing you in…
      </div>
    </div>
  );
}

export default function AuthCallback() {
  return (
    <Suspense>
      <Callback />
    </Suspense>
  );
}
