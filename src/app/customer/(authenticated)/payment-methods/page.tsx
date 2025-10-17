"use client";

/**
 * Customer Payment Methods Page
 * Allows customers to view, add, and manage their saved payment methods
 * Includes: Credit/debit cards, ACH bank accounts via Plaid
 */

import { useState, useEffect } from 'react';
import PlaidLinkButton from '@/components/payments/PlaidLinkButton';

interface PaymentMethod {
  id: string;
  type: 'card' | 'ach_debit' | 'us_bank_account';
  status: string;
  is_verified: boolean;
  is_default: boolean;

  // Card details
  card_brand?: string;
  card_last4?: string;
  card_exp_month?: number;
  card_exp_year?: number;

  // Bank account details
  bank_name?: string;
  bank_last4?: string;
  bank_account_type?: string;

  created_at: string;
}

export default function PaymentMethodsPage() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddCard, setShowAddCard] = useState(false);
  const [showAddBank, setShowAddBank] = useState(false);

  // Mock customer ID - in production, get from session
  const customerId = 'customer-123';

  /**
   * Fetch payment methods
   */
  const fetchPaymentMethods = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/customer/payment-methods', {
        headers: {
          'x-customer-id': customerId,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch payment methods');
      }

      const data = await response.json();
      setPaymentMethods(data.payment_methods || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle successful Plaid connection
   */
  const handlePlaidSuccess = (paymentMethod: any) => {
    setShowAddBank(false);
    fetchPaymentMethods();
  };

  /**
   * Delete payment method
   */
  const handleDelete = async (paymentMethodId: string) => {
    if (!confirm('Are you sure you want to remove this payment method?')) {
      return;
    }

    try {
      const response = await fetch(`/api/customer/payment-methods/${paymentMethodId}`, {
        method: 'DELETE',
        headers: {
          'x-customer-id': customerId,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete payment method');
      }

      fetchPaymentMethods();
    } catch (err: any) {
      setError(err.message);
    }
  };

  /**
   * Set as default payment method
   */
  const handleSetDefault = async (paymentMethodId: string) => {
    try {
      const response = await fetch(`/api/customer/payment-methods/${paymentMethodId}/default`, {
        method: 'POST',
        headers: {
          'x-customer-id': customerId,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to set default payment method');
      }

      fetchPaymentMethods();
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetchPaymentMethods();
  }, []);

  /**
   * Render payment method card
   */
  const renderPaymentMethod = (pm: PaymentMethod) => {
    const isCard = pm.type === 'card';
    const isBank = pm.type === 'ach_debit' || pm.type === 'us_bank_account';

    return (
      <div
        key={pm.id}
        className="glass p-6 hover:shadow-lg transition-shadow relative"
      >
        {pm.is_default && (
          <div className="absolute top-4 right-4">
            <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
              Default
            </span>
          </div>
        )}

        <div className="flex items-start gap-4">
          {/* Icon */}
          <div className="flex-shrink-0">
            {isCard ? (
              <svg
                className="w-12 h-12 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                />
              </svg>
            ) : (
              <svg
                className="w-12 h-12 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z"
                />
              </svg>
            )}
          </div>

          {/* Details */}
          <div className="flex-1">
            {isCard && (
              <>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white capitalize">
                  {pm.card_brand} •••• {pm.card_last4}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Expires {pm.card_exp_month}/{pm.card_exp_year}
                </p>
              </>
            )}

            {isBank && (
              <>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {pm.bank_name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {pm.bank_account_type} •••• {pm.bank_last4}
                </p>
                {pm.is_verified && (
                  <div className="flex items-center gap-1 mt-2">
                    <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span className="text-xs text-green-600 font-medium">Verified</span>
                  </div>
                )}
              </>
            )}

            <p className="text-xs text-gray-500 mt-2">
              Added {new Date(pm.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-4">
          {!pm.is_default && (
            <button
              onClick={() => handleSetDefault(pm.id)}
              className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
            >
              Set as Default
            </button>
          )}
          <button
            onClick={() => handleDelete(pm.id)}
            className="px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
          >
            Remove
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-display text-gray-900 dark:text-white mb-2">
          Payment Methods
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Manage your saved payment methods for faster checkout
        </p>
      </div>

      {/* Add Payment Method Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <button
          onClick={() => {
            setShowAddCard(true);
            setShowAddBank(false);
          }}
          className="glass p-6 hover:shadow-lg transition-all text-left group"
        >
          <div className="flex items-center gap-4">
            <svg
              className="w-10 h-10 text-blue-600 group-hover:scale-110 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Add Credit/Debit Card
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Visa, Mastercard, Amex, Discover
              </p>
            </div>
          </div>
        </button>

        <button
          onClick={() => {
            setShowAddBank(true);
            setShowAddCard(false);
          }}
          className="glass p-6 hover:shadow-lg transition-all text-left group"
        >
          <div className="flex items-center gap-4">
            <svg
              className="w-10 h-10 text-green-600 group-hover:scale-110 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Add Bank Account (ACH)
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Lower fees • Instant verification
              </p>
            </div>
          </div>
        </button>
      </div>

      {/* Add Bank Account Modal */}
      {showAddBank && (
        <div className="glass p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Connect Bank Account
            </h2>
            <button
              onClick={() => setShowAddBank(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="space-y-4">
            <div className="bg-blue-50 border-l-4 border-blue-400 p-4">
              <div className="flex items-start">
                <svg
                  className="w-5 h-5 text-blue-600 mt-0.5 mr-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
                <div className="text-sm text-blue-800">
                  <p className="font-semibold">Secure Bank Connection</p>
                  <p className="mt-1">
                    We use Plaid to securely connect your bank account. Your credentials are
                    never stored on our servers.
                  </p>
                </div>
              </div>
            </div>

            <PlaidLinkButton
              customerId={customerId}
              onSuccess={handlePlaidSuccess}
              onError={(error) => setError(error.message)}
            />
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Payment Methods List */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : paymentMethods.length === 0 ? (
        <div className="glass p-12 text-center">
          <svg
            className="w-16 h-16 text-gray-400 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
            />
          </svg>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No Payment Methods Yet
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Add a payment method to make faster payments
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Saved Payment Methods ({paymentMethods.length})
          </h2>
          {paymentMethods.map(renderPaymentMethod)}
        </div>
      )}
    </div>
  );
}
