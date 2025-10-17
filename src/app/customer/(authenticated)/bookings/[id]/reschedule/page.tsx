"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { RescheduleConfirmation } from "@/components/bookings/RescheduleConfirmation";
import { logger } from '@/lib/logger';

interface BookingDetails {
  id: string;
  scheduledStart: string;
  scheduledEnd: string;
  serviceCategory: string;
  serviceAddress: string;
  status: string;
  rescheduleCount: number;
  estimatedCost: number;
  primaryTechId: string | null;
  technicianName?: string;
}

interface AvailableSlot {
  start: string;
  end: string;
  techId: string | null;
  techName: string | null;
}

interface RescheduleValidation {
  allowed: boolean;
  reason?: string;
  fee: number;
  hoursUntilBooking: number;
  rescheduleCount: number;
}

export default function ReschedulePage() {
  const router = useRouter();
  const params = useParams();
  const bookingId = params.id as string;
  const customerId =
    typeof window !== "undefined" ? localStorage.getItem("customerId") || "" : "";

  // State
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [validation, setValidation] = useState<RescheduleValidation | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [rescheduleResult, setRescheduleResult] = useState<any>(null);

  // Calculate date ranges
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateStr = minDate.toISOString().split("T")[0];

  const maxDate = new Date();
  maxDate.setMonth(maxDate.getMonth() + 3);
  const maxDateStr = maxDate.toISOString().split("T")[0];

  // Load booking details and validation
  useEffect(() => {
    const fetchBookingDetails = async () => {
      try {
        // Fetch booking details
        const bookingResponse = await fetch(`/api/bookings/${bookingId}`, {
          headers: {
            "x-customer-id": customerId,
          },
        });

        if (!bookingResponse.ok) {
          throw new Error("Failed to load booking details");
        }

        const bookingData = await bookingResponse.json();
        setBooking(bookingData);

        // Validate reschedule eligibility - manually since we don't have validate endpoint yet
        // In a real implementation, you'd call the validate endpoint here
        const scheduledStart = new Date(bookingData.scheduledStart);
        const now = new Date();
        const hoursUntil = (scheduledStart.getTime() - now.getTime()) / (1000 * 60 * 60);

        if (hoursUntil < 24) {
          setValidation({
            allowed: false,
            reason: "Reschedule requires at least 24 hours notice. Please contact us for assistance.",
            fee: 50,
            hoursUntilBooking: hoursUntil,
            rescheduleCount: bookingData.rescheduleCount || 0,
          });
          setError("Reschedule requires at least 24 hours notice. Please contact us for assistance.");
        } else if (bookingData.rescheduleCount >= 2) {
          setValidation({
            allowed: false,
            reason: "Maximum reschedule limit (2) reached. Please contact us for assistance.",
            fee: 0,
            hoursUntilBooking: hoursUntil,
            rescheduleCount: bookingData.rescheduleCount || 0,
          });
          setError("Maximum reschedule limit (2) reached. Please contact us for assistance.");
        } else {
          const fee = hoursUntil >= 48 ? 0 : 25;
          setValidation({
            allowed: true,
            fee,
            hoursUntilBooking: hoursUntil,
            rescheduleCount: bookingData.rescheduleCount || 0,
          });
        }
      } catch (err) {
        logger.error({ error: err.message || err, stack: err.stack }, 'Failed to load booking');
        setError(err instanceof Error ? err.message : "Failed to load booking details");
      } finally {
        setIsLoading(false);
      }
    };

    if (bookingId && customerId) {
      fetchBookingDetails();
    } else {
      setIsLoading(false);
      setError("Missing required parameters");
    }
  }, [bookingId, customerId]);

  // Fetch available slots when date changes
  useEffect(() => {
    if (selectedDate && bookingId) {
      fetchAvailableSlots();
    }
  }, [selectedDate, bookingId]);

  const fetchAvailableSlots = async () => {
    if (!selectedDate) return;

    setLoadingSlots(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/bookings/${bookingId}/reschedule/available-slots?date=${selectedDate}&duration=120`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch available slots");
      }

      const data = await response.json();
      setAvailableSlots(data.data?.availableSlots || []);

      if (!data.data?.availableSlots || data.data.availableSlots.length === 0) {
        setError("No available slots for this date. Please select another date.");
      }
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Failed to fetch slots');
      setError("Failed to load available time slots");
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleSlotSelection = (slot: AvailableSlot) => {
    setSelectedSlot(slot);
    setError(null);
  };

  const handleContinue = () => {
    if (!selectedSlot) {
      setError("Please select a time slot");
      return;
    }
    setShowConfirmation(true);
  };

  const handleReschedule = async () => {
    if (!selectedSlot || !booking) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/bookings/${bookingId}/reschedule`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-customer-id": customerId,
        },
        body: JSON.stringify({
          customerId,
          newScheduledStart: selectedSlot.start,
          newScheduledEnd: selectedSlot.end,
          reason: "Customer requested reschedule via portal",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || data.error || "Failed to reschedule booking");
      }

      // Store result and show success screen
      setRescheduleResult({
        ...data.data,
        oldScheduledStart: booking.scheduledStart,
        oldScheduledEnd: booking.scheduledEnd,
        serviceCategory: booking.serviceCategory,
        serviceAddress: booking.serviceAddress,
        technicianName: selectedSlot.techName || booking.technicianName,
      });
      setShowSuccess(true);
    } catch (err: any) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Failed to reschedule');
      setError(err.message || "Failed to reschedule booking");
      setShowConfirmation(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Show success confirmation screen
  if (showSuccess && rescheduleResult) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <RescheduleConfirmation
          bookingId={bookingId}
          oldScheduledStart={rescheduleResult.oldScheduledStart}
          oldScheduledEnd={rescheduleResult.oldScheduledEnd}
          newScheduledStart={rescheduleResult.newScheduledStart}
          newScheduledEnd={rescheduleResult.newScheduledEnd}
          serviceCategory={rescheduleResult.serviceCategory}
          serviceAddress={rescheduleResult.serviceAddress}
          technicianName={rescheduleResult.technicianName}
          rescheduleCount={rescheduleResult.rescheduleCount}
          fee={rescheduleResult.fee}
          onClose={() => router.push("/customer/appointments")}
        />
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Error state - no booking found
  if (!booking) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 text-center">
          <p className="text-red-600 mb-4">{error || "Booking not found"}</p>
          <Link href="/customer/appointments" className="text-blue-600 hover:underline">
            Back to Appointments
          </Link>
        </div>
      </div>
    );
  }

  // Confirmation modal
  if (showConfirmation && selectedSlot) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Confirm Reschedule
          </h2>

          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          <div className="space-y-6">
            {/* Current Schedule */}
            <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                Current Schedule
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {formatDateTime(booking.scheduledStart)}
              </p>
            </div>

            {/* Arrow */}
            <div className="flex items-center justify-center py-2">
              <svg
                className="w-6 h-6 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 14l-7 7m0 0l-7-7m7 7V3"
                />
              </svg>
            </div>

            {/* New Schedule */}
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3">New Schedule</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {formatDateTime(selectedSlot.start)}
              </p>
              {selectedSlot.techName && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  Technician: {selectedSlot.techName}
                </p>
              )}
            </div>

            {/* Fee Notice */}
            {validation && validation.fee > 0 && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-4 rounded-lg">
                <h4 className="font-semibold text-yellow-900 dark:text-yellow-100 mb-2">
                  Reschedule Fee
                </h4>
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  A fee of <strong>${validation.fee}</strong> will be applied to your booking due
                  to rescheduling with less than 48 hours notice.
                </p>
              </div>
            )}

            {/* Reschedule Count */}
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Reschedule count: {booking.rescheduleCount} of 2 allowed
            </div>

            {/* Actions */}
            <div className="flex gap-4 pt-4">
              <button
                onClick={() => setShowConfirmation(false)}
                disabled={isSubmitting}
                className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
              >
                Back
              </button>
              <button
                onClick={handleReschedule}
                disabled={isSubmitting}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting && (
                  <svg
                    className="animate-spin h-4 w-4"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                )}
                Confirm Reschedule
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main reschedule form
  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <Link
          href={`/customer/bookings/${bookingId}`}
          className="text-blue-600 hover:underline flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Back to Booking
        </Link>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Reschedule Appointment
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Select a new date and time for your appointment
        </p>

        {/* Current Booking Info */}
        <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg mb-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
            Current Appointment:
          </h3>
          <p className="text-gray-700 dark:text-gray-300">{formatDateTime(booking.scheduledStart)}</p>
          <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">{booking.serviceCategory}</p>
          <p className="text-gray-600 dark:text-gray-400 text-sm">{booking.serviceAddress}</p>
        </div>

        {/* Validation Error */}
        {error && !selectedDate && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Fee Notice */}
        {validation && validation.fee > 0 && (
          <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              <strong>Notice:</strong> Rescheduling with {Math.round(validation.hoursUntilBooking)}{" "}
              hours notice will incur a ${validation.fee} fee.
            </p>
          </div>
        )}

        {/* Date Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select New Date
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setSelectedSlot(null);
              setError(null);
            }}
            min={minDateStr}
            max={maxDateStr}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
          />
        </div>

        {/* Time Slot Selection */}
        {selectedDate && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Available Time Slots
            </label>

            {loadingSlots ? (
              <div className="flex items-center justify-center py-8">
                <svg
                  className="animate-spin h-8 w-8 text-blue-600"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              </div>
            ) : availableSlots.length === 0 ? (
              <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  No available slots for this date
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-96 overflow-y-auto">
                {availableSlots.map((slot, index) => (
                  <button
                    key={index}
                    onClick={() => handleSlotSelection(slot)}
                    className={`p-3 border rounded-lg text-sm transition-all ${
                      selectedSlot?.start === slot.start
                        ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                        : "border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500 text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {formatTime(slot.start)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Policy Information */}
        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
            Reschedule Policy:
          </h4>
          <ul className="space-y-1 text-sm text-blue-800 dark:text-blue-200">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Free reschedule if more than 48 hours notice</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>$25 fee if 24-48 hours notice</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Contact us for reschedules within 24 hours</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Maximum 2 reschedules per booking</span>
            </li>
          </ul>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <button
            onClick={() => router.back()}
            className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-semibold hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleContinue}
            disabled={!selectedSlot}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
