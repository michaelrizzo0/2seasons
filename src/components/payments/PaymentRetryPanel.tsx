"use client";

/**
 * Payment Retry Panel Component
 * Displays retry history, schedule, and allows manual retry triggering
 */

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';

interface RetryAttempt {
  id: string;
  attempt_number: number;
  max_attempts: number;
  next_retry_at: string | null;
  last_attempt_at: string | null;
  status: string;
  failure_reason: string | null;
  created_at: string;
  payment_transactions: {
    amount: number;
  };
}

interface PaymentRetryPanelProps {
  customerId: string;
  isEmployee?: boolean;
  onRetrySuccess?: () => void;
}

export default function PaymentRetryPanel({
  customerId,
  isEmployee = false,
  onRetrySuccess,
}: PaymentRetryPanelProps) {
  const [retries, setRetries] = useState<RetryAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch retry history
  useEffect(() => {
    fetchRetries();
  }, [customerId]);

  const fetchRetries = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `/api/payments/dunning/status?customer_id=${customerId}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch retry data');
      }

      setRetries(data.data.active_retries || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load retry data');
    } finally {
      setLoading(false);
    }
  };

  const handleManualRetry = async (retryId: string) => {
    try {
      setRetrying(retryId);
      setError(null);

      const response = await fetch('/api/payments/retry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ retry_id: retryId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Retry failed');
      }

      // Refresh retries
      await fetchRetries();

      if (onRetrySuccess) {
        onRetrySuccess();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to retry payment');
    } finally {
      setRetrying(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (retries.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            No Payment Retries
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            All payments are up to date
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">
          Payment Retry Schedule
        </h3>
        <p className="text-sm text-gray-500 mt-1">
          Automatic payment retry attempts
        </p>
      </div>

      <div className="divide-y divide-gray-200">
        {retries.map((retry) => (
          <div key={retry.id} className="px-6 py-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <span className="text-lg font-semibold text-gray-900">
                    ${retry.payment_transactions.amount.toFixed(2)}
                  </span>
                  <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
                    Attempt {retry.attempt_number} of {retry.max_attempts}
                  </span>
                </div>

                {retry.failure_reason && (
                  <p className="mt-2 text-sm text-gray-600">
                    <span className="font-medium">Reason:</span>{' '}
                    {retry.failure_reason}
                  </p>
                )}

                <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-2 text-sm text-gray-500">
                  {retry.next_retry_at && (
                    <div className="flex items-center gap-2">
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <span>
                        Next retry:{' '}
                        {format(new Date(retry.next_retry_at), 'MMM d, h:mm a')}
                      </span>
                    </div>
                  )}

                  {retry.last_attempt_at && (
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">•</span>
                      <span>
                        Last attempt:{' '}
                        {format(new Date(retry.last_attempt_at), 'MMM d, h:mm a')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {isEmployee && (
                <button
                  onClick={() => handleManualRetry(retry.id)}
                  disabled={retrying === retry.id}
                  className="ml-4 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {retrying === retry.id ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Retrying...
                    </>
                  ) : (
                    <>
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                        />
                      </svg>
                      Retry Now
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Progress bar */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Retry Progress</span>
                <span>
                  {retry.attempt_number} / {retry.max_attempts} attempts
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-yellow-500 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${(retry.attempt_number / retry.max_attempts) * 100}%`,
                  }}
                ></div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="px-6 py-4 bg-red-50 border-t border-red-200">
          <div className="flex items-center gap-2 text-sm text-red-700">
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            {error}
          </div>
        </div>
      )}
    </div>
  );
}
