"use client";

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useBooking } from "@/contexts/BookingContext";

function CustomerContent() {
  const router = useRouter();
  const { formData, updateFormData } = useBooking();

  const [phone, setPhone] = useState(formData.phone || "");
  const [email, setEmail] = useState(formData.email || "");
  const [channel, setChannel] = useState<"sms" | "email">("sms");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(formData.marketingOptIn || false);
  const [smsOptIn, setSmsOptIn] = useState(formData.smsOptIn || false);

  // Format phone number as user types
  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, "");
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhone(e.target.value);
    setPhone(formatted);
  };

  const handleSendOTP = async () => {
    setError("");

    // Validate input
    if (channel === "sms" && !phone) {
      setError("Please enter your phone number");
      return;
    }
    if (channel === "email" && !email) {
      setError("Please enter your email address");
      return;
    }

    // Validate phone format
    if (channel === "sms") {
      const digits = phone.replace(/\D/g, "");
      if (digits.length !== 10) {
        setError("Please enter a valid 10-digit phone number");
        return;
      }
    }

    // Validate email format
    if (channel === "email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        setError("Please enter a valid email address");
        return;
      }
    }

    setIsSending(true);

    try {
      const res = await fetch("/api/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          phone: channel === "sms" ? phone.replace(/\D/g, "") : undefined,
          email: channel === "email" ? email : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to send verification code");
      }

      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send verification code");
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!otpCode || otpCode.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }

    setError("");
    setIsVerifying(true);

    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          phone: channel === "sms" ? phone.replace(/\D/g, "") : undefined,
          email: channel === "email" ? email : undefined,
          code: otpCode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Invalid verification code");
      }

      // Store customer data and ID
      updateFormData({
        phone: channel === "sms" ? phone.replace(/\D/g, "") : formData.phone,
        email: channel === "email" ? email : formData.email,
        customerId: data.customerId,
        marketingOptIn,
        smsOptIn,
      });

      // Move to next step
      router.push("/schedule/zip");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendOTP = async () => {
    setOtpCode("");
    setOtpSent(false);
    await handleSendOTP();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress indicator */}
      <div className="glass rounded-xl2 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-accent">Step 2 of 6</span>
          <span className="text-white/70">Customer Information</span>
        </div>
        <div className="mt-2 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-accent rounded-full" style={{ width: "33.33%" }} />
        </div>
      </div>

      {/* Header */}
      <div className="glass rounded-xl2 p-6">
        <h1 className="text-2xl md:text-3xl font-semibold">Verify your contact information</h1>
        <p className="mt-2 text-white/70">
          We&apos;ll send you a verification code to confirm your identity.
        </p>
      </div>

      {/* Contact method selection */}
      {!otpSent && (
        <div className="glass rounded-xl2 p-6 space-y-4">
          <h2 className="text-xl font-semibold">How would you like to verify?</h2>

          <div className="flex gap-3">
            <button
              onClick={() => setChannel("sms")}
              className={`flex-1 p-4 rounded-xl border-2 transition ${
                channel === "sms"
                  ? "border-accent bg-accent/10"
                  : "border-white/10 hover:border-white/30"
              }`}
            >
              <div className="font-semibold">Text Message</div>
              <div className="text-sm text-white/70 mt-1">Receive a code via SMS</div>
            </button>

            <button
              onClick={() => setChannel("email")}
              className={`flex-1 p-4 rounded-xl border-2 transition ${
                channel === "email"
                  ? "border-accent bg-accent/10"
                  : "border-white/10 hover:border-white/30"
              }`}
            >
              <div className="font-semibold">Email</div>
              <div className="text-sm text-white/70 mt-1">Receive a code via email</div>
            </button>
          </div>

          {/* Phone input */}
          {channel === "sms" && (
            <div>
              <label className="block text-sm font-medium mb-2">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={handlePhoneChange}
                placeholder="(555) 123-4567"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              />
            </div>
          )}

          {/* Email input */}
          {channel === "email" && (
            <div>
              <label className="block text-sm font-medium mb-2">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              />
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Send button */}
          <button
            onClick={handleSendOTP}
            disabled={isSending}
            className="btn btn-primary w-full"
          >
            {isSending ? "Sending..." : "Send Verification Code"}
          </button>
        </div>
      )}

      {/* OTP verification */}
      {otpSent && (
        <div className="glass rounded-xl2 p-6 space-y-4">
          <div className="text-center">
            <h2 className="text-xl font-semibold">Enter Verification Code</h2>
            <p className="mt-2 text-sm text-white/70">
              We sent a 6-digit code to{" "}
              <span className="font-semibold">{channel === "sms" ? phone : email}</span>
            </p>
          </div>

          <div>
            <input
              type="text"
              value={otpCode}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, "").slice(0, 6);
                setOtpCode(value);
              }}
              placeholder="000000"
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white text-center text-2xl tracking-widest placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              maxLength={6}
            />
          </div>

          {/* Error message */}
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Verify button */}
          <button
            onClick={handleVerifyOTP}
            disabled={isVerifying || otpCode.length !== 6}
            className="btn btn-primary w-full"
          >
            {isVerifying ? "Verifying..." : "Verify Code"}
          </button>

          {/* Resend */}
          <div className="text-center">
            <button
              onClick={handleResendOTP}
              className="text-sm text-white/70 hover:text-accent transition"
            >
              Didn&apos;t receive a code? Resend
            </button>
          </div>
        </div>
      )}

      {/* Opt-in checkboxes */}
      {!otpSent && (
        <div className="glass rounded-xl2 p-6 space-y-3">
          <h2 className="text-lg font-semibold">Communication Preferences</h2>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="mt-1 w-5 h-5 rounded border-white/20 bg-white/10 text-accent focus:ring-accent focus:ring-offset-0"
            />
            <div className="flex-1">
              <div className="font-medium">Email marketing</div>
              <div className="text-sm text-white/70">
                Receive special offers, maintenance reminders, and HVAC tips
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={smsOptIn}
              onChange={(e) => setSmsOptIn(e.target.checked)}
              className="mt-1 w-5 h-5 rounded border-white/20 bg-white/10 text-accent focus:ring-accent focus:ring-offset-0"
            />
            <div className="flex-1">
              <div className="font-medium">SMS notifications</div>
              <div className="text-sm text-white/70">
                Get appointment reminders and service updates via text
              </div>
            </div>
          </label>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between gap-4">
        <Link href="/schedule/details" className="btn btn-outline btn-md">
          Back
        </Link>
        {otpSent && (
          <button
            onClick={() => {
              setOtpSent(false);
              setOtpCode("");
              setError("");
            }}
            className="btn btn-outline btn-md"
          >
            Change Contact Method
          </button>
        )}
      </div>
    </div>
  );
}

export default function CustomerPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-6 py-8">Loading...</div>}>
      <CustomerContent />
    </Suspense>
  );
}
