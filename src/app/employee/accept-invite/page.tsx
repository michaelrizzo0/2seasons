"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

export default function AcceptInvitePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);
  const [invitation, setInvitation] = useState<any>(null);
  const [error, setError] = useState("");

  const token = searchParams.get("token");

  // Load invitation details
  useEffect(() => {
    async function loadInvitation() {
      if (!token) {
        setError("Invalid invitation link");
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/auth/accept-invite?token=${token}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to load invitation");
        }

        setInvitation(data.invitation);
      } catch (error: any) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load invitation');
        setError(error.message || "Invalid or expired invitation");
      } finally {
        setIsLoading(false);
      }
    }

    loadInvitation();
  }, [token]);

  const handleAccept = async () => {
    if (!token) return;

    setIsAccepting(true);
    try {
      const response = await fetch("/api/auth/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to accept invitation");
      }

      showToast("Account created successfully! Please log in with your temporary password.", "success");

      // Redirect to login after 2 seconds
      setTimeout(() => {
        router.push("/employee/login");
      }, 2000);
    } catch (error: any) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to accept invitation');
      showToast(error.message || "Failed to accept invitation", "error");
    } finally {
      setIsAccepting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="glass rounded-xl2 p-12 text-center">
          <div className="w-12 h-12 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/70">Loading invitation...</p>
        </div>
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="max-w-md w-full glass rounded-xl2 p-8 text-center">
          <div className="text-6xl mb-4">❌</div>
          <h1 className="text-2xl font-bold text-white mb-3">Invalid Invitation</h1>
          <p className="text-white/70 mb-6">
            {error || "This invitation link is invalid or has expired."}
          </p>
          <button
            onClick={() => router.push("/")}
            className="btn btn-outline"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  const isExpired = new Date(invitation.expires_at) < new Date();
  const isAlreadyAccepted = invitation.status === "accepted";

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-2xl w-full">
        <div className="glass rounded-xl2 p-8 md:p-12">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <div className="relative w-48 h-24">
              <Image
                src="/images/2seasons-logo.png"
                alt="2 Seasons Heating & Cooling"
                fill
                className="object-contain"
                priority
              />
            </div>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-3">
              Welcome to 2 Seasons Heating & Cooling!
            </h1>
            <p className="text-white/70 text-lg">
              You've been invited to join our team
            </p>
          </div>

          {/* Invitation Details */}
          <div className="space-y-4 mb-8">
            <div className="glass rounded-lg p-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-white/60 mb-1">Name</p>
                  <p className="text-white font-medium">
                    {invitation.first_name} {invitation.last_name}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-white/60 mb-1">Email</p>
                  <p className="text-white font-medium">{invitation.email}</p>
                </div>
                <div>
                  <p className="text-sm text-white/60 mb-1">Position</p>
                  <p className="text-white font-medium capitalize">
                    {invitation.position.replace("_", " ")}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-white/60 mb-1">Expires</p>
                  <p className={`font-medium ${isExpired ? "text-red-400" : "text-white"}`}>
                    {new Date(invitation.expires_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {invitation.temporary_password && (
              <div className="glass rounded-lg p-4 bg-blue-500/10 border-blue-500/30">
                <p className="text-sm text-blue-200 mb-2 font-medium">Temporary Password:</p>
                <div className="flex items-center gap-3">
                  <code className="flex-1 bg-black/30 px-4 py-2 rounded text-white font-mono text-lg">
                    {invitation.temporary_password}
                  </code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(invitation.temporary_password);
                      showToast("Password copied!", "success");
                    }}
                    className="btn btn-outline btn-sm"
                  >
                    Copy
                  </button>
                </div>
                <p className="text-xs text-blue-200/70 mt-3">
                  You'll be required to change this password on your first login.
                </p>
              </div>
            )}
          </div>

          {/* Status Messages */}
          {isExpired ? (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
              <p className="text-red-200 text-center">
                This invitation has expired. Please contact your manager for a new invitation.
              </p>
            </div>
          ) : isAlreadyAccepted ? (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 mb-6">
              <p className="text-green-200 text-center">
                This invitation has already been accepted. You can now log in with your credentials.
              </p>
            </div>
          ) : (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mb-6">
              <h3 className="text-blue-200 font-medium mb-2">Next Steps:</h3>
              <ol className="text-blue-200/80 text-sm space-y-2 list-decimal list-inside">
                <li>Click "Accept Invitation" below to create your account</li>
                <li>Use the temporary password provided to log in</li>
                <li>Create a new secure password on your first login</li>
                <li>Complete your employee profile</li>
              </ol>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            {!isExpired && !isAlreadyAccepted && (
              <button
                onClick={handleAccept}
                disabled={isAccepting}
                className="btn btn-primary flex-1"
              >
                {isAccepting ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Accepting...</span>
                  </div>
                ) : (
                  "Accept Invitation"
                )}
              </button>
            )}
            {(isExpired || isAlreadyAccepted) && (
              <button
                onClick={() => router.push("/employee/login")}
                className="btn btn-primary flex-1"
              >
                Go to Login
              </button>
            )}
            <button
              onClick={() => router.push("/")}
              className="btn btn-outline"
            >
              Cancel
            </button>
          </div>
        </div>

        {/* Help Text */}
        <div className="mt-6 text-center glass rounded-lg p-4">
          <p className="text-sm text-white/60">
            Questions about your invitation?
          </p>
          <p className="text-sm text-white/60 mt-1">
            Contact: <a href="tel:+12625555555" className="text-blue-400 hover:text-blue-300">(262) 555-5555</a>
          </p>
        </div>
      </div>
    </div>
  );
}
