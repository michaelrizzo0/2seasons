"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";

interface BookingInfo {
  id: string;
  scheduledStart: string;
  scheduledEnd: string;
  serviceCategory: string;
  description: string;
  status: string;
  depositPaid: number;
  estimatedCost: number;
}

interface RefundInfo {
  amount: number;
  fee: number;
  policy: string;
  hoursUntil: number;
  message: string;
  messageClass: string;
  depositPaid: number;
  hasPayment: boolean;
}

interface PolicyInfo {
  fullRefundHours: number;
  cancellationFeeHours: number;
  cancellationFeeAmount: number;
  terms: string[];
}

export default function CancelBookingPage() {
  const router = useRouter();
  const params = useParams();
  const bookingId = params.id as string;

  const [booking, setBooking] = useState<BookingInfo | null>(null);
  const [refund, setRefund] = useState<RefundInfo | null>(null);
  const [policy, setPolicy] = useState<PolicyInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [reason, setReason] = useState("");
  const [acknowledgePolicy, setAcknowledgePolicy] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Load cancellation info
  useEffect(() => {
    const fetchCancellationInfo = async () => {
      try {
        const response = await fetch(`/api/customer/bookings/${bookingId}/cancel`, {
          headers: {
            'x-customer-id': localStorage.getItem('customerId') || ''
          }
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to load cancellation information');
        }

        const data = await response.json();
        setBooking(data.booking);
        setRefund(data.refund);
        setPolicy(data.policy);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load cancellation information');
      } finally {
        setIsLoading(false);
      }
    };

    fetchCancellationInfo();
  }, [bookingId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!acknowledgePolicy) {
      setError('Please acknowledge the cancellation policy');
      return;
    }

    setShowConfirmation(true);
  };

  const confirmCancellation = async () => {
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/customer/bookings/${bookingId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-customer-id': localStorage.getItem('customerId') || ''
        },
        body: JSON.stringify({
          reason: reason || null,
          acknowledgePolicy: true
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel booking');
      }

      // Success! Redirect to confirmation page
      router.push(`/customer/bookings/${bookingId}?cancelled=true&confirmationNumber=${data.confirmationNumber}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel booking');
      setShowConfirmation(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!booking || !refund || !policy) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="glass p-8 text-center">
          <p className="text-red-600 mb-4">{error || 'Booking not found'}</p>
          <Link href="/customer/appointments" className="text-blue-600 hover:underline">
            Back to Appointments
          </Link>
        </div>
      </div>
    );
  }

  // Get message styling based on policy
  const getRefundMessageStyle = () => {
    switch (refund.messageClass) {
      case 'success':
        return 'bg-green-50 border-green-400 text-green-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-400 text-yellow-800';
      case 'error':
        return 'bg-red-50 border-red-400 text-red-800';
      default:
        return 'bg-gray-50 border-gray-400 text-gray-800';
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="mb-6">
        <Link
          href={`/customer/bookings/${bookingId}`}
          className="text-blue-600 hover:underline flex items-center gap-2"
        >
          ← Back to Booking
        </Link>
      </div>

      <div className="glass p-8">
        <h1 className="text-display text-gray-900 dark:text-white mb-2">Cancel Appointment</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Review the cancellation policy and refund information below
        </p>

        {/* Current Appointment Info */}
        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg mb-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Appointment Details:</h3>
          <p className="text-gray-700 dark:text-gray-300">
            {new Date(booking.scheduledStart).toLocaleString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit'
            })}
          </p>
          <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
            {booking.serviceCategory}
          </p>
          {booking.depositPaid > 0 && (
            <p className="text-gray-700 dark:text-gray-300 text-sm mt-2">
              Deposit Paid: ${booking.depositPaid.toFixed(2)}
            </p>
          )}
        </div>

        {/* Refund Information */}
        <div className={`border-l-4 p-4 mb-6 ${getRefundMessageStyle()}`}>
          <h4 className="font-semibold mb-2">Refund Information</h4>
          <p className="mb-3">{refund.message}</p>
          <div className="space-y-1 text-sm">
            <p>Time until appointment: <strong>{refund.hoursUntil.toFixed(1)} hours</strong></p>
            {refund.amount > 0 && (
              <>
                <p>Refund amount: <strong>${refund.amount.toFixed(2)}</strong></p>
                {refund.fee > 0 && (
                  <p>Cancellation fee: <strong>${refund.fee.toFixed(2)}</strong></p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Cancellation Policy */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4 rounded-lg mb-6">
          <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-3">
            Cancellation Policy
          </h4>
          <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
            {policy.terms.map((term, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-blue-600 mt-0.5">•</span>
                <span>{term}</span>
              </li>
            ))}
          </ul>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Cancellation Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Reason for Cancellation (Optional)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              placeholder="Help us improve by letting us know why you're cancelling..."
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="acknowledge"
              checked={acknowledgePolicy}
              onChange={(e) => setAcknowledgePolicy(e.target.checked)}
              className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="acknowledge" className="text-sm text-gray-700 dark:text-gray-300">
              I understand and acknowledge the cancellation policy outlined above.
              {refund.amount > 0 && ' I understand that my refund will be processed within 5-7 business days.'}
            </label>
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
            >
              Go Back
            </button>
            <button
              type="submit"
              disabled={!acknowledgePolicy || isSubmitting}
              className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel Appointment
            </button>
          </div>
        </form>
      </div>

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full">
            <div className="flex items-center justify-center mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
            </div>

            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 text-center">
              Confirm Cancellation
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4 text-center">
              Are you sure you want to cancel this appointment?
            </p>

            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg mb-4">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Appointment:</p>
              <p className="font-medium text-gray-900 dark:text-white">
                {new Date(booking.scheduledStart).toLocaleString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit'
                })}
              </p>
              {refund.amount > 0 && (
                <>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 mb-1">Refund:</p>
                  <p className="font-medium text-green-600 dark:text-green-400">
                    ${refund.amount.toFixed(2)}
                  </p>
                  {refund.fee > 0 && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      (${refund.fee.toFixed(2)} cancellation fee deducted)
                    </p>
                  )}
                </>
              )}
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400 mb-6 text-center">
              This action cannot be undone. You will receive a confirmation email.
            </p>

            <div className="flex gap-4">
              <button
                onClick={() => setShowConfirmation(false)}
                disabled={isSubmitting}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors disabled:opacity-50"
              >
                Go Back
              </button>
              <button
                onClick={confirmCancellation}
                disabled={isSubmitting}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Processing...
                  </>
                ) : (
                  'Confirm Cancellation'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
