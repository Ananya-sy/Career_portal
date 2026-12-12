"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthLayout, GoogleButton } from "@/components/AuthLayout";
import { EmailCodeForm } from "@/components/EmailCodeForm";
import { safeNext, signInWithGoogle, useAuth } from "@/lib/auth";
import { assertConfigured, supabase } from "@/lib/supabase";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { session, loading } = useAuth();
  const next = safeNext(params.get("next"));
  const [mode, setMode] = useState<"signin" | "signup">(params.get("mode") === "signup" ? "signup" : "signin");
  const [usePassword, setUsePassword] = useState(false);
  const [error, setError] = useState("");

  // Already signed in? Go straight to the destination.
  useEffect(() => {
    if (!loading && session) router.replace(next);
  }, [loading, session, next, router]);

  async function google() {
    setError("");
    try {
      await signInWithGoogle(next);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const done = () => router.replace(next);

  return (
    <div className="animate-fade-up">
      <h1 className="text-3xl font-bold">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
      <p className="mt-2 text-muted">
        {mode === "signin" ? "Sign in to apply, track applications and manage your profile." : "Enter your details and we'll email you a code. No password needed."}
      </p>

      <div className="mt-6 grid grid-cols-2 rounded-full bg-canvas p-1 ring-1 ring-line">
        {(["signin", "signup"] as const).map((m) => (
          <button key={m} type="button" onClick={() => { setMode(m); setUsePassword(false); setError(""); }}
            className={`rounded-full py-2 text-sm font-medium transition ${mode === m ? "bg-white text-brand shadow-sm" : "text-muted hover:text-ink"}`}>
            {m === "signin" ? "Sign in" : "Sign up"}
          </button>
        ))}
      </div>

      <div className="mt-6">
        <GoogleButton onClick={google} />
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      </div>
      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wide text-muted">
        <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
      </div>

      {mode === "signin" && usePassword ? (
        <PasswordForm onDone={done} />
      ) : (
        <EmailCodeForm key={mode} askName={mode === "signup"} submitLabel={mode === "signup" ? "Create account" : "Send me a sign-in code"} onVerified={done} />
      )}

      {mode === "signin" && (
        <p className="mt-4 text-center text-sm">
          <button type="button" className="font-medium text-brand hover:underline" onClick={() => setUsePassword((u) => !u)}>
            {usePassword ? "Sign in with an email code instead" : "Sign in with a password instead"}
          </button>
        </p>
      )}

    </div>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      assertConfigured();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message === "Invalid login credentials" ? "Wrong email or password." : error.message);
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="pemail">Email</label>
        <input className="input py-2.5" id="pemail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label className="label" htmlFor="password">Password</label>
          <Link href="/forgot-password" className="mb-1 text-xs font-medium text-brand hover:underline">Forgot password?</Link>
        </div>
        <div className="relative">
          <input className="input py-2.5 pr-16" id="password" type={show ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-3 text-xs font-medium text-muted hover:text-ink">{show ? "Hide" : "Show"}</button>
        </div>
        <p className="mt-1 text-xs text-muted">You can set a password any time in Profile → Settings.</p>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button className="btn-primary w-full py-2.5" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
