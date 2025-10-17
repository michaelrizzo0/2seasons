"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useToast } from "@/components/Toast";
import { useAnnouncer, useAutoFocus } from "@/hooks/useAccessibility";

type PortalType = 'customer' | 'employee';

const PORTAL_STORAGE_KEY = "2seasons:login:portal";

export default function UnifiedLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const { announceError, announceSuccess, announceLoading } = useAnnouncer();
  const [portalType, setPortalType] = useState<PortalType>('customer');
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [formErrors, setFormErrors] = useState({
    email: "",
    password: "",
  });
  const emailInputRef = useAutoFocus<HTMLInputElement>(true, 100);

  // Check for portal type in URL params
  useEffect(() => {
    const portal = searchParams.get("portal");
    if (portal === "employee" || portal === "customer") {
      setPortalType(portal);
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(PORTAL_STORAGE_KEY, portal);
      }
      return;
    }

    if (typeof window !== "undefined") {
      const storedPortal = window.sessionStorage.getItem(PORTAL_STORAGE_KEY);
      if (storedPortal === "employee" || storedPortal === "customer") {
        setPortalType(storedPortal);
      } else {
        window.sessionStorage.removeItem(PORTAL_STORAGE_KEY);
      }
    }
  }, [searchParams]);

  // Show verification success message for customers
  useEffect(() => {
    const verified = searchParams.get("verified");
    if (verified === "true" && portalType === 'customer') {
      showToast("Email verified successfully! You can now log in.", "success");
    }
  }, [searchParams, portalType, showToast]);

  // Announce loading state changes
  useEffect(() => {
    announceLoading(isLoading, "signing in");
  }, [isLoading, announceLoading]);

  const handlePortalToggle = (newPortalType: PortalType) => {
    if (portalType === newPortalType) return;

    setPortalType(newPortalType);
    setFormErrors({ email: "", password: "" });

    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(PORTAL_STORAGE_KEY, newPortalType);

      const url = new URL(window.location.href);
      url.searchParams.set("portal", newPortalType);
      const search = url.searchParams.toString();
      const nextPath = `${url.pathname}${search ? `?${search}` : ""}${url.hash}`;

      router.replace(nextPath, { scroll: false });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Clear previous errors
    setFormErrors({ email: "", password: "" });

    // Validate form
    let hasErrors = false;
    const errors = { email: "", password: "" };

    if (!formData.email.trim()) {
      errors.email = "Email is required";
      hasErrors = true;
    }

    if (!formData.password) {
      errors.password = "Password is required";
      hasErrors = true;
    }

    if (hasErrors) {
      setFormErrors(errors);
      announceError("Please fill in all required fields");
      return;
    }

    setIsLoading(true);

    try {
      const fetchOptions: RequestInit = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(formData),
      };

      if (portalType === 'employee') {
        // Employee login
        const response = await fetch("/api/auth/login", fetchOptions);

        const data = await response.json();

        if (!response.ok) {
          const errorMessage = data.error || "Login failed";
          announceError(errorMessage);
          throw new Error(errorMessage);
        }

        // Check if password change is required
        if (data.requires_password_change) {
          showToast("Password change required", "info");
          announceSuccess("Login successful. Password change required.");
          if (typeof window !== "undefined") {
            window.sessionStorage.removeItem(PORTAL_STORAGE_KEY);
          }
          router.push("/employee/change-password");
          return;
        }

        showToast("Welcome back!", "success");
        announceSuccess("Login successful. Redirecting to dashboard.");
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(PORTAL_STORAGE_KEY);
        }
        router.push("/employee/dashboard");
      } else {
        // Customer login via API
        const response = await fetch("/api/customer/auth/login", fetchOptions);

        const data = await response.json();

        if (!response.ok) {
          const errorMessage = data.error || "Login failed";
          announceError(errorMessage);
          throw new Error(errorMessage);
        }

        showToast("Welcome back!", "success");
        announceSuccess("Login successful. Redirecting to dashboard.");
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(PORTAL_STORAGE_KEY);
        }
        router.push("/customer/dashboard");
      }
    } catch (error: any) {
      let errorMessage = "Login failed";

      if (typeof error === 'string') {
        errorMessage = error;
      } else if (error?.message && typeof error.message === 'string') {
        errorMessage = error.message;
      } else if (error?.error && typeof error.error === 'string') {
        errorMessage = error.error;
      }

      showToast(errorMessage, "error");
      announceError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const getForgotPasswordLink = () => {
    const portalParam = `portal=${portalType}`;
    return portalType === "employee"
      ? `/employee/forgot-password?${portalParam}`
      : `/customer/forgot-password?${portalParam}`;
  };

  const alternatePortalType: PortalType = portalType === "customer" ? "employee" : "customer";
  const portalHeading = portalType === "customer" ? "Customer Portal" : "Employee Portal";
  const alternatePortalLabel = alternatePortalType === "customer" ? "Customer Portal" : "Employee Portal";
  const portalSubheading =
    portalType === "customer"
      ? "Access invoices, quotes, and service updates in one place."
      : "For team members managing schedules, work orders, and customer updates.";
  const emailPlaceholder = portalType === "employee" ? "you@2seasons.com" : "you@example.com";
  const inputBaseClasses =
    "w-full rounded-2xl border px-4 py-3 text-sm font-medium shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-60";
  const inputColorClasses =
    "border-slate-200/70 bg-white/90 text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:ring-blue-400/30 dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder:text-white/50 dark:focus-visible:border-sky-400 dark:focus-visible:ring-sky-400/40";
  const inputErrorClasses =
    "border-rose-400 focus-visible:border-rose-400 focus-visible:ring-rose-200/60 dark:border-rose-300/70 dark:focus-visible:ring-rose-300/50";
  const clearPortalPreference = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(PORTAL_STORAGE_KEY);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#f8fbff] via-white to-[#eef3ff] dark:from-[#050910] dark:via-[#0a1221] dark:to-[#04060c]">
      <div className="absolute inset-0 -z-10" aria-hidden>
        <div className="absolute -top-44 right-[-12%] h-[420px] w-[420px] rounded-full bg-blue-200/40 blur-3xl dark:bg-sky-500/15" />
        <div className="absolute bottom-[-36%] left-[-18%] h-[520px] w-[520px] rounded-full bg-sky-100/60 blur-3xl dark:bg-indigo-500/10" />
      </div>

      <div className="relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full max-w-sm sm:max-w-md">
          <div className="relative overflow-hidden rounded-[32px] border border-white/60 bg-white/90 p-7 shadow-[0_24px_70px_rgba(15,23,42,0.14)] backdrop-blur-2xl transition-colors dark:border-white/10 dark:bg-white/10 dark:shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
            <div className="absolute inset-x-7 top-0 h-24 bg-gradient-to-b from-white/70 via-white/10 to-transparent dark:from-white/15 dark:via-white/5" aria-hidden />
            <div className="relative space-y-6">
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="relative h-[68px] w-[220px] sm:h-[88px] sm:w-[280px]">
                  <Image
                    src="/images/2seasons-logo.png"
                    alt="2 Seasons Heating & Cooling"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-500/80 dark:text-slate-300/70">
                    Portal Access
                  </p>
                  <h2 className="text-2xl font-semibold text-slate-900 sm:text-[28px] dark:text-white">
                    {portalHeading}
                  </h2>
                  <button
                    type="button"
                    onClick={() => handlePortalToggle(alternatePortalType)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:text-slate-300 dark:hover:text-white dark:focus-visible:ring-sky-400/50 dark:focus-visible:ring-offset-0"
                    aria-label={`Switch to ${alternatePortalLabel}`}
                  >
                    <span>{alternatePortalLabel}</span>
                    <svg className="h-3.5 w-3.5" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M4 2.5L8 6L4 9.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
                <p className="text-sm text-slate-500/80 dark:text-slate-300/75">{portalSubheading}</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-200"
                  >
                    <span>Email</span>
                    {formErrors.email && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-rose-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden />
                        Required
                      </span>
                    )}
                  </label>
                  <input
                    ref={emailInputRef}
                    id="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    aria-required="true"
                    aria-invalid={formErrors.email ? "true" : "false"}
                    aria-describedby={formErrors.email ? "email-error" : undefined}
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      if (formErrors.email) setFormErrors({ ...formErrors, email: "" });
                    }}
                    placeholder={emailPlaceholder}
                    disabled={isLoading}
                    className={`${inputBaseClasses} ${inputColorClasses} ${formErrors.email ? inputErrorClasses : ""}`}
                  />
                  {formErrors.email && (
                    <p
                      id="email-error"
                      role="alert"
                      className="text-xs font-medium text-rose-500/90 dark:text-rose-300/90"
                    >
                      {formErrors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="password"
                    className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-200"
                  >
                    <span>Password</span>
                    {formErrors.password && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-rose-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden />
                        Required
                      </span>
                    )}
                  </label>
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    aria-required="true"
                    aria-invalid={formErrors.password ? "true" : "false"}
                    aria-describedby={formErrors.password ? "password-error" : undefined}
                    value={formData.password}
                    onChange={(e) => {
                      setFormData({ ...formData, password: e.target.value });
                      if (formErrors.password) setFormErrors({ ...formErrors, password: "" });
                    }}
                    placeholder="Enter password"
                    disabled={isLoading}
                    className={`${inputBaseClasses} ${inputColorClasses} ${formErrors.password ? inputErrorClasses : ""}`}
                  />
                  {formErrors.password && (
                    <p
                      id="password-error"
                      role="alert"
                      className="text-xs font-medium text-rose-500/90 dark:text-rose-300/90"
                    >
                      {formErrors.password}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-sm">
                  <Link
                    href={getForgotPasswordLink()}
                    className="font-medium text-blue-600 transition hover:text-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:text-sky-400 dark:hover:text-sky-300 dark:focus-visible:ring-sky-400/60 dark:focus-visible:ring-offset-0"
                  >
                    Forgot password?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-sky-500 px-4 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(37,99,235,0.35)] transition hover:from-blue-600 hover:via-blue-500 hover:to-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:shadow-[0_12px_30px_rgba(14,116,159,0.45)] dark:focus-visible:ring-sky-500/60 dark:focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Signing in...
                    </span>
                  ) : (
                    "Sign In"
                  )}
                </button>
              </form>

              <div className="space-y-4">
                {portalType === "customer" ? (
                  <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 px-4 py-3 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                    Need an account?{" "}
                    <Link
                      href="/customer/register"
                      className="font-semibold text-blue-600 hover:text-blue-500 dark:text-sky-300 dark:hover:text-sky-200"
                    >
                      Create one
                    </Link>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 px-4 py-3 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                    Need help? Contact{" "}
                    <a
                      href="mailto:support@2seasons.com"
                      className="font-semibold text-blue-600 hover:text-blue-500 dark:text-sky-300 dark:hover:text-sky-200"
                    >
                      support@2seasons.com
                    </a>
                  </div>
                )}

                <div className="flex justify-center">
                  <Link
                    href="/"
                    onClick={clearPortalPreference}
                    className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:text-slate-400/80 dark:hover:text-slate-200 dark:focus-visible:ring-sky-400/60 dark:focus-visible:ring-offset-0"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M9.5 3L4.5 8L9.5 13"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Back to main site
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
