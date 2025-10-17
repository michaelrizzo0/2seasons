"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { logger } from "@/lib/logger";

type FieldErrors = { current?: string; new?: string; confirm?: string };
type Strength = { label: "Weak" | "Fair" | "Good" | "Strong"; color: string } | null;

const inputClasses = (hasError: boolean) =>
  `w-full rounded-2xl border px-4 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-0 ${
    hasError
      ? "border-rose-400/80 bg-white/95 dark:bg-gray-900 focus-visible:ring-rose-300/70 dark:border-rose-300/60"
      : "border-gray-300 dark:border-gray-600 bg-white/95 dark:bg-gray-900 focus-visible:ring-blue-400/60"
  } text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-60`;

export default function ChangePasswordPage() {
  const router = useRouter();
  const { employee } = useEmployeeAuth();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [requiresChange, setRequiresChange] = useState(false);
  const [reason, setReason] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    async function checkPasswordStatus() {
      try {
        const response = await fetch("/api/auth/change-password");
        if (response.ok) {
          const data = await response.json();
          setRequiresChange(data.requires_change);
          setReason(data.reason || "");
        }
      } catch (error: any) {
        logger.error({ error: error?.message || error, stack: error?.stack }, "Failed to check password status");
      }
    }

    checkPasswordStatus();
  }, []);

  const validatePassword = (password: string): string | null => {
    if (password.length < 8) return "Password must be at least 8 characters long";
    if (!/[A-Z]/.test(password)) return "Password must include an uppercase letter";
    if (!/[a-z]/.test(password)) return "Password must include a lowercase letter";
    if (!/[0-9]/.test(password)) return "Password must include a number";
    if (!/[!@#$%^&*(),.?\":{}|<>]/.test(password)) return "Password must include a special character";
    return null;
  };

  const passwordStrength = (password: string): Strength => {
    if (!password) return null;
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[!@#$%^&*(),.?\":{}|<>]/.test(password)) score++;

    if (score <= 2) return { label: "Weak", color: "text-rose-500" };
    if (score === 3) return { label: "Fair", color: "text-amber-400" };
    if (score === 4) return { label: "Good", color: "text-blue-400" };
    return { label: "Strong", color: "text-emerald-400" };
  };

  const strength = useMemo(() => passwordStrength(newPassword), [newPassword]);

  const getReasonMessage = () => {
    switch (reason) {
      case "first_login":
        return "Welcome! For security, please create your permanent password before continuing.";
      case "expired":
        return "Your password has expired. Update it now to keep access active.";
      case "admin_reset":
        return "An administrator reset your password. Please set a new one.";
      case "policy":
        return "Security policies require a refreshed password.";
      default:
        return "Create a strong password to keep your account secure.";
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);

    try {
      const errors: FieldErrors = {};

      if (!requiresChange && !currentPassword.trim()) {
        errors.current = "Current password is required";
      }

      const validationError = validatePassword(newPassword);
      if (validationError) {
        errors.new = validationError;
      }

      if (newPassword !== confirmPassword) {
        errors.confirm = "New passwords do not match";
      }

      if (!requiresChange && currentPassword === newPassword && !errors.new) {
        errors.new = "New password must be different from current password";
      }

      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        showToast(Object.values(errors)[0] || "Please fix the highlighted fields", "error");
        setIsLoading(false);
        return;
      }

      setFieldErrors({});

      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          is_first_login: reason === "first_login",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to change password");
      }

      showToast("Password updated successfully! Please sign in with your new password.", "success");

      setTimeout(() => {
        router.push("/employee/login");
      }, 1500);
    } catch (error: any) {
      logger.error({ error: error?.message || error, stack: error?.stack }, "Password change error");
      showToast(error?.message || "Failed to change password", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#f8fbff] via-white to-[#eef3ff] dark:from-[#050910] dark:via-[#0a1221] dark:to-[#04060c]">
      <div className="absolute inset-0 -z-10" aria-hidden>
        <div className="absolute -top-48 right-[-18%] h-[440px] w-[440px] rounded-full bg-blue-200/40 blur-3xl dark:bg-sky-500/15" />
        <div className="absolute bottom-[-34%] left-[-20%] h-[560px] w-[560px] rounded-full bg-sky-100/60 blur-3xl dark:bg-indigo-500/10" />
      </div>

      <div className="relative flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-xl">
          <div className="relative overflow-hidden rounded-[32px] border border-white/60 bg-white/90 p-8 shadow-[0_24px_70px_rgba(15,23,42,0.14)] backdrop-blur-2xl transition-colors dark:border-white/10 dark:bg-white/10 dark:shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
            <div className="absolute inset-x-10 top-0 h-24 bg-gradient-to-b from-white/70 via-white/10 to-transparent dark:from-white/15 dark:via-white/5" aria-hidden />
            <div className="relative space-y-6">
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="relative h-[70px] w-[210px]">
                  <Image src="/images/2seasons-logo.png" alt="2 Seasons Heating & Cooling" fill className="object-contain" priority />
                </div>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-500/80 dark:text-slate-300/70">Employee Portal</p>
                  <h1 className="text-2xl font-semibold text-slate-900 sm:text-[30px] dark:text-white">
                    {requiresChange ? "Password Change Required" : "Update Your Password"}
                  </h1>
                  <p className="text-sm text-slate-500/80 dark:text-slate-300/75">{getReasonMessage()}</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {reason !== "first_login" && (
                  <div className="space-y-2">
                    <label
                      htmlFor="current-password"
                      className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-200"
                    >
                      <span>Current Password</span>
                      {fieldErrors.current && (
                        <span className="flex items-center gap-1 text-xs font-semibold text-rose-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <input
                        id="current-password"
                        type={showCurrentPassword ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => {
                          setCurrentPassword(e.target.value);
                          if (fieldErrors.current) setFieldErrors((prev) => ({ ...prev, current: undefined }));
                        }}
                        placeholder="Enter current password"
                        disabled={isLoading}
                        className={`${inputClasses(Boolean(fieldErrors.current))} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600 dark:text-slate-400/80 dark:hover:text-slate-200"
                        aria-label="Toggle current password visibility"
                      >
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          {showCurrentPassword ? (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268-2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          ) : (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          )}
                        </svg>
                      </button>
                    </div>
                    {fieldErrors.current && (
                      <p className="text-xs font-medium text-rose-500/90 dark:text-rose-300/90">{fieldErrors.current}</p>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <label
                    htmlFor="new-password"
                    className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-200"
                  >
                    <span>New Password</span>
                    {fieldErrors.new && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-rose-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Attention
                      </span>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      id="new-password"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (fieldErrors.new) setFieldErrors((prev) => ({ ...prev, new: undefined }));
                      }}
                      placeholder="Create a strong password"
                      disabled={isLoading}
                      className={`${inputClasses(Boolean(fieldErrors.new))} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600 dark:text-slate-400/80 dark:hover:text-slate-200"
                      aria-label="Toggle new password visibility"
                    >
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {showNewPassword ? (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268-2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          )}
                        </svg>
                      </button>
                  </div>
                  {fieldErrors.new && (
                    <p className="text-xs font-medium text-rose-500/90 dark:text-rose-300/90">{fieldErrors.new}</p>
                  )}
                  {strength && (
                    <p className={`text-xs ${strength.color}`}>Strength: {strength.label}</p>
                  )}
                  <p className="text-xs text-slate-400 dark:text-slate-400/70">
                    Use at least 8 characters, mixing uppercase, lowercase, numbers, and symbols.
                  </p>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="confirm-password"
                    className="flex items-center justify-between text-sm font-medium text-slate-600 dark:text-slate-200"
                  >
                    <span>Confirm New Password</span>
                    {fieldErrors.confirm && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-rose-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden /> Required
                      </span>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (fieldErrors.confirm) setFieldErrors((prev) => ({ ...prev, confirm: undefined }));
                      }}
                      placeholder="Re-enter new password"
                      disabled={isLoading}
                      className={`${inputClasses(Boolean(fieldErrors.confirm))} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600 dark:text-slate-400/80 dark:hover:text-slate-200"
                      aria-label="Toggle confirm password visibility"
                    >
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {showConfirmPassword ? (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268-2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        )}
                      </svg>
                    </button>
                  </div>
                  {fieldErrors.confirm && (
                    <p className="text-xs font-medium text-rose-500/90 dark:text-rose-300/90">{fieldErrors.confirm}</p>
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
                      Updating...
                    </span>
                  ) : (
                    "Update Password"
                  )}
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200/70 bg-white/75 px-4 py-3 text-xs text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                <p className="font-semibold text-slate-600 dark:text-slate-200">Password Tips</p>
                <ul className="mt-2 space-y-1">
                  <li>• Use a unique password you haven’t used elsewhere</li>
                  <li>• Avoid personal information that others can guess</li>
                  <li>• Consider a password manager for secure storage</li>
                </ul>
              </div>

              {!requiresChange && (
                <div className="text-center text-xs">
                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="text-slate-400 transition hover:text-slate-600 dark:text-slate-400/80 dark:hover:text-slate-200"
                  >
                    ← Back to previous page
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
