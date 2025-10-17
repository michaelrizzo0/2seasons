"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/Toast";

function SetupAccountForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    const tokenParam = searchParams.get("token");
    setToken(tokenParam);

    if (!tokenParam) {
      showToast("Invalid or missing setup token", "error");
    }
  }, [searchParams, showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      showToast("Passwords do not match", "error");
      return;
    }

    if (formData.password.length < 8) {
      showToast("Password must be at least 8 characters", "error");
      return;
    }

    if (!token) {
      showToast("Invalid setup token", "error");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/setup-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to setup account");
      }

      showToast("Account activated! Please sign in.", "success");
      router.push("/employee/login");
    } catch (error: any) {
      showToast(error.message || "Failed to setup account", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full glass rounded-xl2 p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-5xl mb-4">👋</div>
          <h1 className="text-3xl font-semibold">Welcome to 2 Seasons!</h1>
          <p className="text-white/70">
            Create your password to activate your employee account
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* New Password */}
          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium">
              Create Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              placeholder="••••••••"
              disabled={isLoading || !token}
              minLength={8}
            />
            <p className="text-xs text-white/50">
              Must be at least 8 characters
            </p>
          </div>

          {/* Confirm Password */}
          <div className="space-y-2">
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium"
            >
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              required
              value={formData.confirmPassword}
              onChange={(e) =>
                setFormData({ ...formData, confirmPassword: e.target.value })
              }
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              placeholder="••••••••"
              disabled={isLoading || !token}
              minLength={8}
            />
          </div>

          {/* Password Requirements */}
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
            <p className="text-sm font-medium mb-2">Password Requirements:</p>
            <ul className="text-xs text-white/70 space-y-1">
              <li>• Minimum 8 characters</li>
              <li>• Mix of letters, numbers, and symbols recommended</li>
              <li>• Avoid common words or personal information</li>
            </ul>
          </div>

          <button
            type="submit"
            disabled={isLoading || !token}
            className="btn btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Activating...
              </div>
            ) : (
              "Activate Account"
            )}
          </button>
        </form>

        {/* Help */}
        <div className="text-center pt-4 border-t border-white/10">
          <p className="text-xs text-white/50">
            Need help? Contact your manager or IT support
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SetupAccountPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    }>
      <SetupAccountForm />
    </Suspense>
  );
}
