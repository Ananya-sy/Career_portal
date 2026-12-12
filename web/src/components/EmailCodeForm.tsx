"use client";
import { useEffect, useRef, useState } from "react";
import { assertConfigured, supabase } from "@/lib/supabase";

// Two steps: 1) enter email (and name for new accounts) -> we email a one-time code,
// 2) type the code -> signed in. Works for both new and existing users.
export function EmailCodeForm({
  askName = false,
  createUser = true,
  submitLabel = "Send me a code",
  onVerified,
}: {
  askName?: boolean;
  createUser?: boolean;
  submitLabel?: string;
  onVerified: () => void;
}) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode() {
    setError("");
    setBusy(true);
    try {
      assertConfigured();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: createUser, data: name ? { full_name: name.trim() } : undefined },
      });
      if (error) {
        if (/rate limit|too many/i.test(error.message)) throw new Error("Too many codes requested. Please wait a minute and try again.");
        if (/signups not allowed|user not found/i.test(error.message)) throw new Error("No account found for this email. Create an account first.");
        throw error;
      }
      setStep("code");
      setCode("");
      setCooldown(60);
      setTimeout(() => codeRef.current?.focus(), 50);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(token: string) {
    setError("");
    setBusy(true);
    // New accounts get a "signup" code, returning users an "email" code. Try both.
    let { error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: "email" });
    if (error && createUser) {
      const second = await supabase.auth.verifyOtp({ email: email.trim(), token, type: "signup" });
      if (!second.error) error = null;
    }
    setBusy(false);
    if (error) {
      setError(/expired|invalid/i.test(error.message) ? "That code is wrong or has expired. Check the email or send a new code." : error.message);
      return;
    }
    onVerified();
  }

  if (step === "code") {
    return (
      <form
        className="animate-fade-up space-y-4 [animation-duration:300ms]"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length >= 6) verify(code);
        }}
      >
        <div className="rounded-xl bg-brand-soft/60 p-4 text-sm">
          We sent a code to <b>{email}</b>. It may take a minute to arrive, so check your spam folder too.
        </div>
        <div>
          <label className="label" htmlFor="code">Enter the code</label>
          <input
            ref={codeRef}
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={10}
            value={code}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              setCode(v);
              if (v.length === 6 || v.length === 8) verify(v);
            }}
            className="input py-3 text-center font-mono text-2xl tracking-[0.5em]"
            placeholder="••••••"
          />
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button className="btn-primary w-full py-2.5" disabled={busy || code.length < 6}>{busy ? "Checking…" : "Verify and continue"}</button>
        <div className="flex items-center justify-between text-sm">
          <button type="button" className="text-muted hover:text-ink" onClick={() => { setStep("email"); setError(""); }}>← Change email</button>
          <button type="button" className="font-medium text-brand disabled:text-muted" disabled={cooldown > 0 || busy} onClick={sendCode}>
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        sendCode();
      }}
    >
      {askName && (
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input className="input py-2.5" id="name" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="input py-2.5" id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button className="btn-primary w-full py-2.5" disabled={busy}>{busy ? "Sending…" : submitLabel}</button>
    </form>
  );
}
