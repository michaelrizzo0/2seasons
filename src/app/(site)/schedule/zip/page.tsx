"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useBooking } from "@/contexts/BookingContext";

export default function ZipPage() {
  const router = useRouter();
  const { formData, updateFormData } = useBooking();

  const [zip, setZip] = useState(formData.zip || "");
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState("");
  const [zipInfo, setZipInfo] = useState<{
    city?: string;
    state?: string;
    requiresTravelFee?: boolean;
    travelFeeAmount?: number;
  } | null>(null);

  const handleZipChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 5);
    setZip(value);
    setError("");
    setZipInfo(null);
  };

  const handleValidateZip = async () => {
    if (zip.length !== 5) {
      setError("Please enter a valid 5-digit ZIP code");
      return;
    }

    setIsValidating(true);
    setError("");

    try {
      const res = await fetch(`/api/zip/validate?zip=${zip}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "ZIP code validation failed");
      }

      if (!data.valid) {
        setError(
          data.message ||
            "Sorry, we don't currently service this area. Please contact us for availability."
        );
        return;
      }

      // Store ZIP info
      setZipInfo({
        city: data.city,
        state: data.state,
        requiresTravelFee: data.requiresTravelFee || false,
        travelFeeAmount: data.travelFeeAmount || 0,
      });

      updateFormData({
        zip,
        requiresTravelFee: data.requiresTravelFee || false,
        travelFeeAmount: data.travelFeeAmount || 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to validate ZIP code");
    } finally {
      setIsValidating(false);
    }
  };

  const handleContinue = () => {
    if (!zipInfo) {
      setError("Please validate your ZIP code first");
      return;
    }

    router.push("/schedule/address");
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress indicator */}
      <div className="glass rounded-xl2 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-accent">Step 3 of 6</span>
          <span className="text-white/70">Service Area</span>
        </div>
        <div className="mt-2 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-accent rounded-full" style={{ width: "50%" }} />
        </div>
      </div>

      {/* Header */}
      <div className="glass rounded-xl2 p-6">
        <h1 className="text-2xl md:text-3xl font-semibold">
          Is your location in our service area?
        </h1>
        <p className="mt-2 text-white/70">
          Enter your ZIP code to confirm we can reach you and check for any travel fees.
        </p>
      </div>

      {/* ZIP input */}
      <div className="glass rounded-xl2 p-6 space-y-4">
        <div>
          <label className="block text-lg font-semibold mb-3">ZIP Code</label>
          <div className="flex gap-3">
            <input
              type="text"
              value={zip}
              onChange={handleZipChange}
              placeholder="12345"
              className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white text-center text-2xl tracking-widest placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              maxLength={5}
            />
            <button
              onClick={handleValidateZip}
              disabled={isValidating || zip.length !== 5}
              className="btn btn-primary px-6"
            >
              {isValidating ? "Checking..." : "Validate"}
            </button>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
            {error}
          </div>
        )}

        {/* ZIP info (success) */}
        {zipInfo && (
          <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
            <div className="flex items-start gap-3">
              <svg
                className="w-6 h-6 text-blue-400 mt-0.5 flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <div className="flex-1">
                <div className="font-semibold text-blue-400">
                  Great! We service your area
                </div>
                <div className="mt-1 text-white/80">
                  {zipInfo.city}, {zipInfo.state} {zip}
                </div>
                {zipInfo.requiresTravelFee && zipInfo.travelFeeAmount && zipInfo.travelFeeAmount > 0 && (
                  <div className="mt-2 text-sm text-white/70">
                    Note: This location requires a ${zipInfo.travelFeeAmount.toFixed(2)} travel
                    fee.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Info box */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-lg font-semibold mb-3">Our Service Area</h2>
        <div className="text-sm text-white/80 space-y-2">
          <p>
            We proudly serve Wisconsin and Northern Illinois, including Walworth County and
            surrounding areas.
          </p>
          <p>
            If you&apos;re outside our typical service area, we may still be able to help. Additional
            travel fees may apply for locations farther from our main service zones.
          </p>
          <p>
            Questions?{" "}
            <Link href="/contact" className="text-accent hover:underline">
              Contact us
            </Link>{" "}
            or call{" "}
            <a href="tel:+12622755800" className="text-accent hover:underline">
              (262) 275-5800
            </a>
            .
          </p>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between gap-4">
        <Link href="/schedule/customer" className="btn btn-outline btn-md">
          Back
        </Link>
        <button
          onClick={handleContinue}
          disabled={!zipInfo}
          className="btn btn-primary btn-md"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
