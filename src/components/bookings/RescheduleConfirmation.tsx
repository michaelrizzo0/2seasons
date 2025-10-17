/**
 * RescheduleConfirmation Component
 * Confirmation screen with new booking details after successful reschedule
 * Displays before/after comparison and next steps
 */

"use client";

import React from "react";

interface RescheduleConfirmationProps {
  bookingId: string;
  oldScheduledStart: string;
  oldScheduledEnd: string;
  newScheduledStart: string;
  newScheduledEnd: string;
  serviceCategory: string;
  serviceAddress: string;
  technicianName?: string;
  rescheduleCount: number;
  fee?: number;
  onClose: () => void;
}

export function RescheduleConfirmation({
  bookingId,
  oldScheduledStart,
  oldScheduledEnd,
  newScheduledStart,
  newScheduledEnd,
  serviceCategory,
  serviceAddress,
  technicianName,
  rescheduleCount,
  fee = 0,
  onClose,
}: RescheduleConfirmationProps) {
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

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Success Header */}
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg
            className="w-8 h-8 text-green-600 dark:text-green-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Booking Rescheduled Successfully!
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Your booking has been updated with the new schedule.
        </p>
      </div>

      {/* Booking Details */}
      <div className="space-y-6">
        {/* Schedule Comparison */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="bg-gray-50 dark:bg-gray-900 px-6 py-3 border-b border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white">Schedule Update</h3>
          </div>

          <div className="p-6 space-y-4">
            {/* Old Schedule */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-24 text-sm font-medium text-gray-500 dark:text-gray-400">
                Previous:
              </div>
              <div className="flex-1">
                <p className="text-gray-900 dark:text-white line-through opacity-60">
                  {formatDateTime(oldScheduledStart)}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 line-through opacity-60">
                  Duration: {formatTime(oldScheduledStart)} - {formatTime(oldScheduledEnd)}
                </p>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex justify-center">
              <svg
                className="w-6 h-6 text-blue-600 dark:text-blue-400"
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
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-24 text-sm font-medium text-gray-500 dark:text-gray-400">
                New:
              </div>
              <div className="flex-1">
                <p className="text-gray-900 dark:text-white font-semibold">
                  {formatDateTime(newScheduledStart)}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Duration: {formatTime(newScheduledStart)} - {formatTime(newScheduledEnd)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Service Details */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="bg-gray-50 dark:bg-gray-900 px-6 py-3 border-b border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white">Service Details</h3>
          </div>

          <div className="p-6 space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Booking ID:</span>
              <span className="text-gray-900 dark:text-white font-mono text-sm">{bookingId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Service:</span>
              <span className="text-gray-900 dark:text-white">{serviceCategory}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Location:</span>
              <span className="text-gray-900 dark:text-white text-right">{serviceAddress}</span>
            </div>
            {technicianName && (
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Technician:</span>
                <span className="text-gray-900 dark:text-white">{technicianName}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Reschedule Count:</span>
              <span className="text-gray-900 dark:text-white">
                {rescheduleCount} of 2 allowed
              </span>
            </div>
          </div>
        </div>

        {/* Fee Notice */}
        {fee > 0 && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex gap-3">
              <svg
                className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <div>
                <h4 className="font-semibold text-yellow-900 dark:text-yellow-100 mb-1">
                  Reschedule Fee Applied
                </h4>
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  A reschedule fee of <strong>${fee}</strong> has been added to your booking total
                  due to rescheduling with less than 48 hours notice.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Next Steps */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">What Happens Next?</h4>
          <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
            <li className="flex items-start gap-2">
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <span>You will receive a confirmation email with your updated booking details</span>
            </li>
            <li className="flex items-start gap-2">
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <span>Your assigned technician has been notified of the schedule change</span>
            </li>
            <li className="flex items-start gap-2">
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <span>You can view your updated booking in your dashboard</span>
            </li>
            {rescheduleCount < 2 && (
              <li className="flex items-start gap-2">
                <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>
                  You have {2 - rescheduleCount} more reschedule{2 - rescheduleCount > 1 ? "s" : ""}{" "}
                  available for this booking
                </span>
              </li>
            )}
          </ul>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Dashboard
          </button>
          <button
            onClick={() => window.print()}
            className="px-6 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
              />
            </svg>
            Print Confirmation
          </button>
        </div>

        {/* Support */}
        <div className="text-center text-sm text-gray-500 dark:text-gray-400">
          Need help? Contact us at{" "}
          <a href="tel:1-800-555-0123" className="text-blue-600 dark:text-blue-400 hover:underline">
            1-800-555-0123
          </a>{" "}
          or{" "}
          <a
            href="mailto:support@2seasons.com"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            support@2seasons.com
          </a>
        </div>
      </div>
    </div>
  );
}
