"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function SuccessContent() {
  const searchParams = useSearchParams();
  const bookingId = searchParams?.get("bookingId");

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Success message */}
      <div className="glass rounded-xl2 p-8 text-center">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-blue-500/20 flex items-center justify-center">
          <svg
            className="w-12 h-12 text-blue-400"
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
        </div>

        <h1 className="text-3xl md:text-4xl font-semibold mb-4">
          Booking Confirmed!
        </h1>

        <p className="text-lg text-white/80 max-w-lg mx-auto">
          Your appointment has been successfully scheduled. We&apos;ve sent a confirmation to your email
          and/or phone number.
        </p>

        {bookingId && (
          <div className="mt-6 p-4 bg-white/5 rounded-xl inline-block">
            <div className="text-sm text-white/70">Booking Reference</div>
            <div className="font-mono font-semibold text-accent mt-1">{bookingId}</div>
          </div>
        )}
      </div>

      {/* What's next */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-xl font-semibold mb-4">What happens next?</h2>
        <div className="space-y-4">
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
              <span className="text-accent font-semibold">1</span>
            </div>
            <div>
              <div className="font-semibold">Confirmation</div>
              <div className="text-sm text-white/70 mt-1">
                You&apos;ll receive a confirmation message with your appointment details.
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
              <span className="text-accent font-semibold">2</span>
            </div>
            <div>
              <div className="font-semibold">Time Confirmation</div>
              <div className="text-sm text-white/70 mt-1">
                Our team will contact you within 24 hours to confirm the exact time within your
                selected window.
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
              <span className="text-accent font-semibold">3</span>
            </div>
            <div>
              <div className="font-semibold">Appointment Day</div>
              <div className="text-sm text-white/70 mt-1">
                Our certified technician will arrive ready to diagnose and resolve your HVAC needs.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Contact info */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-lg font-semibold mb-3">Need to make changes?</h2>
        <p className="text-white/80 mb-4">
          If you need to reschedule or cancel your appointment, please contact us:
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <a href="tel:+12622755800" className="btn btn-outline">
            Call (262) 275-5800
          </a>
          <Link href="/contact" className="btn btn-outline">
            Contact Us
          </Link>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-center gap-4">
        <Link href="/" className="btn btn-primary">
          Return Home
        </Link>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-6 py-8">Loading...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
