"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export default function ResetPassword() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.message);
    else router.replace("/");
  }

  return (
    <AuthLayout>
      <div className="animate-fade-up">
        <h1 className="text-3xl font-bold">Choose a new password</h1>
        {!loading && !session ? (
          <p className="mt-6 text-muted">
            Your session has expired. <Link href="/forgot-password" className="text-brand">Get a new code</Link>.
          </p>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="pw">New password</label>
              <input className="input py-2.5" id="pw" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            </div>
            <div>
              <label className="label" htmlFor="pw2">Confirm password</label>
              <input className="input py-2.5" id="pw2" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
            </div>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button className="btn-primary w-full py-2.5" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
