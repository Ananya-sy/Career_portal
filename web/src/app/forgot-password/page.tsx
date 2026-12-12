"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { EmailCodeForm } from "@/components/EmailCodeForm";

// Forgot password: sign in with an emailed code, then choose a new password.
export default function ForgotPassword() {
  const router = useRouter();
  return (
    <AuthLayout>
      <div className="animate-fade-up">
        <h1 className="text-3xl font-bold">Reset your password</h1>
        <p className="mt-2 mb-6 text-muted">We&apos;ll email you a code. Enter it, then choose a new password.</p>
        <EmailCodeForm createUser={false} submitLabel="Send me a code" onVerified={() => router.replace("/reset-password")} />
        <Link href="/login" className="mt-6 inline-block text-sm font-medium text-brand hover:underline">← Back to sign in</Link>
      </div>
    </AuthLayout>
  );
}
