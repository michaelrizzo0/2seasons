/**
 * RescheduleModal Component
 * Modal with calendar picker and available time slots for rescheduling bookings
 * Includes automatic conflict detection and fee calculation
 */

"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import { logger } from '@/lib/logger';

interface Booking {
  id: string;
  scheduledStart: string;
  scheduledEnd: string;
  serviceCategory: string;
  serviceAddress: string;
  rescheduleCount: number;
}

interface AvailableSlot {
  start: string;
  end: string;
  techId: string | null;
  techName: string | null;
}

interface RescheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking;
  customerId: string;
  onRescheduleSuccess: () => void;
}

export function RescheduleModal({
  isOpen,
  onClose,
  booking,
  customerId,
  onRescheduleSuccess,
}: RescheduleModalProps) {
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validation, setValidation] = useState<any>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Calculate minimum date (tomorrow)
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateStr = minDate.toISOString().split("T")[0];

  // Calculate maximum date (3 months from now)
  const maxDate = new Date();
  maxDate.setMonth(maxDate.getMonth() + 3);
  const maxDateStr = maxDate.toISOString().split("T")[0];

  // Validate reschedule eligibility on mount
  useEffect(() => {
    if (isOpen) {
      validateRescheduleEligibility();
    }
  }, [isOpen, booking.id]);

  // Fetch available slots when date changes
  useEffect(() => {
    if (selectedDate && isOpen) {
      fetchAvailableSlots();
    }
  }, [selectedDate, isOpen]);

  const validateRescheduleEligibility = async () => {
    try {
      const response = await fetch(`/api/bookings/${booking.id}/reschedule/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId }),
      });

      if (!response.ok) {
        const error = await response.json();
        setError(error.message || "Cannot validate reschedule eligibility");
        return;
      }

      const data = await response.json();
      setValidation(data.data);

      if (!data.data.allowed) {
        setError(data.data.reason);
      }
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Failed to validate reschedule');
      setError("Failed to validate reschedule eligibility");
    }
  };

  const fetchAvailableSlots = async () => {
    if (!selectedDate) return;

    setLoadingSlots(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/bookings/${booking.id}/reschedule/available-slots?date=${selectedDate}&duration=120`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch available slots");
      }

      const data = await response.json();
      setAvailableSlots(data.data.availableSlots || []);

      if (data.data.availableSlots.length === 0) {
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

  const handleConfirm = () => {
    if (!selectedSlot) {
      setError("Please select a time slot");
      return;
    }
    setShowConfirmation(true);
  };

  const handleReschedule = async () => {
    if (!selectedSlot) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/bookings/${booking.id}/reschedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          newScheduledStart: selectedSlot.start,
          newScheduledEnd: selectedSlot.end,
          reason: "Customer requested reschedule via portal",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to reschedule booking");
      }

      onRescheduleSuccess();
      onClose();
    } catch (err: any) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Failed to reschedule');
      setError(err.message || "Failed to reschedule booking");
      setShowConfirmation(false);
    } finally {
      setLoading(false);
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

  if (showConfirmation && selectedSlot) {
    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        size="md"
        title="Confirm Reschedule"
        footer={
          <>
            <button
              onClick={() => setShowConfirmation(false)}
              disabled={loading}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
            >
              Back
            </button>
            <button
              onClick={handleReschedule}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {loading && (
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
          </>
        }
      >
        <div className="space-y-4">
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Current Schedule</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {formatDate(booking.scheduledStart)}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {formatTime(booking.scheduledStart)} - {formatTime(booking.scheduledEnd)}
            </p>
          </div>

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

          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-3">New Schedule</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {formatDate(selectedSlot.start)}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {formatTime(selectedSlot.start)} - {formatTime(selectedSlot.end)}
            </p>
            {selectedSlot.techName && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                Technician: {selectedSlot.techName}
              </p>
            )}
          </div>

          {validation?.fee > 0 && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-4 rounded-lg">
              <h4 className="font-semibold text-yellow-900 dark:text-yellow-100 mb-2">
                Reschedule Fee
              </h4>
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                A fee of <strong>${validation.fee}</strong> will be applied to your booking due to
                rescheduling with less than 48 hours notice.
              </p>
            </div>
          )}

          <div className="text-xs text-gray-500 dark:text-gray-400">
            Reschedule count: {booking.rescheduleCount} of 2 allowed
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title="Reschedule Booking"
      footer={
        <>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedSlot || loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Continue
          </button>
        </>
      }
    >
      <div className="space-y-6">
        {error && !selectedDate && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {validation && validation.fee > 0 && (
          <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              <strong>Notice:</strong> Rescheduling with {Math.round(validation.hoursUntilBooking)}{" "}
              hours notice will incur a ${validation.fee} fee.
            </p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select New Date
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setSelectedSlot(null);
            }}
            min={minDateStr}
            max={maxDateStr}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
          />
        </div>

        {selectedDate && (
          <div>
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
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto">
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

        <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
          <p>Reschedule Policy:</p>
          <ul className="list-disc list-inside ml-2">
            <li>Free reschedule if more than 48 hours notice</li>
            <li>$25 fee if 24-48 hours notice</li>
            <li>Contact us for reschedules within 24 hours</li>
            <li>Maximum 2 reschedules per booking</li>
          </ul>
        </div>
      </div>
    </Modal>
  );
}
