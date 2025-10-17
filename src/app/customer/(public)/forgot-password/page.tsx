"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useToast } from "@/components/Toast";
import { useAnnouncer, useAutoFocus } from "@/hooks/useAccessibility";

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const { announceError, announceSuccess } = useAnnouncer();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const emailInputRef = useAutoFocus<HTMLInputElement>(true, 100);
  const searchParams = useSearchParams();
  const portalParam = searchParams.get("portal") === "employee" ? "employee" : "customer";
  const loginHref = `/login?portal=${portalParam}`;
  const inputClasses = (hasError: boolean) =>
    `w-full rounded-2xl border px-4 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-0 ${
      hasError
        ? "border-rose-400/80 bg-white dark:bg-gray-900 focus-visible:ring-rose-300/70 dark:border-rose-300/60"
        : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus-visible:ring-blue-400/60"
    } text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 disabled:cursor-not-allowed disabled:opacity-60`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      setFieldError("Email is required");
      announceError("Email is required");
      showToast("Email is required", "error");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/customer/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send reset email");
      }

      setSubmitted(true);
      setFieldError("");
      showToast("Password reset email sent!", "success");
      announceSuccess("Password reset email sent. Please check your inbox.");
    } catch (error: any) {
      showToast(error.message, "error");
      announceError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#f8fbff] via-white to-[#eef3ff] dark:from-[#050910] dark:via-[#0a1221] dark:to-[#04060c]">
        <div className="absolute inset-0 -z-10" aria-hidden>
          <div className="absolute -top-48 right-[-18%] h-[420px] w-[420px] rounded-full bg-blue-200/40 blur-3xl dark:bg-sky-500/15" />
          <div className="absolute bottom-[-32%] left-[-20%] h-[520px] w-[520px] rounded-full bg-sky-100/60 blur-3xl dark:bg-indigo-500/10" />
        </div>
        <div className="relative flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
          <div className="w-full max-w-sm sm:max-w-md">
            <div className="relative overflow-hidden rounded-[32px] border border-white/60 bg-white/90 p-7 shadow-[0_24px_70px_rgba(15,23,42,0.14)] backdrop-blur-2xl transition-colors dark:border-white/10 dark:bg-white/10 dark:shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
              <div className="absolute inset-x-8 top-0 h-24 bg-gradient-to-b from-white/70 via-white/10 to-transparent dark:from-white/15 dark:via-white/5" aria-hidden />
              <div className="relative space-y-6 text-center">
                <div className="flex justify-center">
                  <div className="relative h-[72px] w-[220px]">
                    <Image src="/images/2seasons-logo.png" alt="2 Seasons Heating & Cooling" fill className="object-contain" priority />
                  </div>
                </div>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">Check Your Email</h2>
                  <p className="text-sm text-slate-500/90 dark:text-slate-300/80">
                    We sent reset instructions to <span className="font-semibold text-slate-900 dark:text-white">{email}</span>.
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-400/70">Didn’t get it? Check spam or try a different address.</p>
                </div>
                <div className="space-y-3">
                  <Link
                    href={loginHref}
                    className="inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-sky-500 px-4 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(37,99,235,0.35)] transition hover:from-blue-600 hover:via-blue-500 hover:to-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
                  >
                    Back to Login
                  </Link>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="inline-flex w-full items-center justify-center rounded-2xl border border-slate-200/70 px-4 py-3 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-800 dark:border-white/15 dark:text-slate-200 dark:hover:border-white/25"
                  >
                    Try a Different Email
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#f8fbff] via-white to-[#eef3ff] dark:from-[#050910] dark:via-[#0a1221] dark:to-[#04060c]">
      <div className="absolute inset-0 -z-10" aria-hidden>
        <div className="absolute -top-48 right-[-18%] h-[420px] w-[420px] rounded-full bg-blue-200/40 blur-3xl dark:bg-sky-500/15" />
        <div className="absolute bottom-[-32%] left-[-20%] h-[520px] w-[520px] rounded-full bg-sky-100/60 blur-3xl dark:bg-indigo-500/10" />
      </div>

      <div className="relative flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-sm sm:max-w-md">
          <div className="relative overflow-hidden rounded-[32px] border border-white/60 bg-white/90 p-7 shadow-[0_24px_70px_rgba(15,23,42,0.14)] backdrop-blur-2xl transition-colors dark:border-white/10 dark:bg-white/10 dark:shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
            <div className="absolute inset-x-8 top-0 h-24 bg-gradient-to-b from-white/70 via-white/10 to-transparent dark:from-white/15 dark:via-white/5" aria-hidden />
            <div className="relative space-y-6">
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="relative h-[72px] w-[220px] sm:h-[80px] sm:w-[260px]">
                  <Image src="/images/2seasons-logo.png" alt="2 Seasons Heating & Cooling" fill className="object-contain" priority />
                </div>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-500/80 dark:text-slate-300/70">Portal Access</p>
                  <h2 className="text-2xl font-semibold text-slate-900 sm:text-[28px] dark:text-white">Forgot Password?</h2>
                  <p className="text-sm text-slate-500/80 dark:text-slate-300/75">
                    Enter your email and we’ll send a secure reset link.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-200"
                  >
                    <span>Email Address</span>
                    {fieldError && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-rose-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                      </span>
                    )}
                  </label>
                  <input
                    ref={emailInputRef}
                    id="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldError) setFieldError("");
                    }}
                    placeholder="you@example.com"
                    disabled={isLoading}
                    className={inputClasses(Boolean(fieldError))}
                  />
                  {fieldError && (
                    <p id="email-error" role="alert" className="text-xs font-medium text-rose-500/90 dark:text-rose-300/90">
                      {fieldError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-sky-500 px-4 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(37,99,235,0.35)] transition hover:from-blue-600 hover:via-blue-500 hover:to-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Sending...
                    </span>
                  ) : (
                    "Send Reset Instructions"
                  )}
                </button>
              </form>

              <div className="flex justify-center">
                <Link
                  href={loginHref}
                  className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:text-slate-400/80 dark:hover:text-slate-200 dark:focus-visible:ring-sky-400/60 dark:focus-visible:ring-offset-0"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none">
                    <path d="M9.5 3L4.5 8L9.5 13" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Back to login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
