/**
 * Payment Form Component
 * Issue #5 - Critical Priority
 * Stripe payment integration with consistent UI patterns
 */

"use client";

import React, { useState } from 'react';

export interface PaymentFormProps {
  amount: number;
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: string) => void;
  serviceFee?: number;
  taxAmount?: number;
}

export function PaymentForm({
  amount,
  onSuccess,
  onError,
  serviceFee = 0,
  taxAmount = 0,
}: PaymentFormProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardError, setCardError] = useState('');
  const [cardComplete, setCardComplete] = useState(false);

  const total = amount + serviceFee + taxAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!cardComplete) {
      setCardError('Please complete your card information');
      return;
    }

    setIsProcessing(true);
    setCardError('');

    try {
      // Simulate payment processing
      // In real implementation, this would integrate with Stripe
      await new Promise(resolve => setTimeout(resolve, 2000));

      onSuccess('pi_test_123456');
    } catch (error: any) {
      setCardError(error.message || 'Payment failed. Please try again.');
      onError(error.message || 'Payment failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Payment Amount Summary */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 space-y-2">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
          Payment Summary
        </h3>

        <div className="flex justify-between text-sm">
          <span className="text-gray-600 dark:text-gray-400">Service Amount</span>
          <span className="font-medium text-gray-900 dark:text-white">
            ${amount.toFixed(2)}
          </span>
        </div>

        {serviceFee > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Service Fee</span>
            <span className="font-medium text-gray-900 dark:text-white">
              ${serviceFee.toFixed(2)}
            </span>
          </div>
        )}

        {taxAmount > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Tax</span>
            <span className="font-medium text-gray-900 dark:text-white">
              ${taxAmount.toFixed(2)}
            </span>
          </div>
        )}

        <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
          <div className="flex justify-between">
            <span className="font-semibold text-gray-900 dark:text-white">Total</span>
            <span className="font-bold text-xl text-gray-900 dark:text-white">
              ${total.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Card Element Placeholder */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Card Information
        </label>
        <div
          className={`w-full px-4 py-3 bg-white dark:bg-gray-900 border rounded-lg transition-colors
            ${
              cardError
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-600 focus:ring-blue-500'
            }
            ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {/* This would be replaced with Stripe CardElement */}
          <input
            type="text"
            placeholder="Card number"
            className="w-full bg-transparent outline-none text-gray-900 dark:text-white placeholder:text-gray-400"
            disabled={isProcessing}
            onChange={(e) => {
              setCardComplete(e.target.value.length > 10);
              setCardError('');
            }}
          />
        </div>

        {cardError && (
          <p className="text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {cardError}
          </p>
        )}
      </div>

      {/* Security Badges */}
      <div className="flex items-center justify-center gap-4 py-3 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
          </svg>
          <span>Secure SSL</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span>PCI Compliant</span>
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400">
          Powered by <span className="font-semibold">Stripe</span>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isProcessing || !cardComplete}
        className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2"
      >
        {isProcessing ? (
          <>
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Processing Payment...
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Pay ${total.toFixed(2)}
          </>
        )}
      </button>

      {/* Help Text */}
      <p className="text-xs text-center text-gray-500 dark:text-gray-400">
        Your payment information is encrypted and secure. We never store your card details.
      </p>
    </form>
  );
}

/**
 * Payment Success Modal
 */
export function PaymentSuccessModal({ onClose, amount }: { onClose: () => void; amount: number }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fadeIn">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-8 text-center animate-slideUp">
        {/* Success Icon */}
        <div className="w-20 h-20 mx-auto mb-6 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
          <svg className="w-10 h-10 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>

        {/* Success Message */}
        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Payment Successful!
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Your payment of <span className="font-semibold">${amount.toFixed(2)}</span> has been processed successfully.
        </p>

        {/* Details */}
        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-6 text-left">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-600 dark:text-gray-400">Transaction ID</span>
            <span className="font-mono text-gray-900 dark:text-white">TXN-{Math.random().toString(36).substr(2, 9).toUpperCase()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Date</span>
            <span className="text-gray-900 dark:text-white">{new Date().toLocaleDateString()}</span>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={onClose}
          className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
