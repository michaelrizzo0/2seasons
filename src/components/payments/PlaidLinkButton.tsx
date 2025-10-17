"use client";

/**
 * Plaid Link Button Component
 * Provides a button to initiate Plaid Link for bank account connection
 * Handles the complete flow from link token to bank account creation
 */

import React, { useState, useCallback, useEffect } from 'react';
import { logger } from '@/lib/logger';
import {
  usePlaidLink,
  PlaidLinkOptions,
  PlaidLinkOnSuccess,
  PlaidLinkOnExit,
} from 'react-plaid-link';

interface PlaidLinkButtonProps {
  customerId: string;
  onSuccess?: (paymentMethod: any) => void;
  onError?: (error: Error) => void;
  className?: string;
  buttonText?: string;
}

export default function PlaidLinkButton({
  customerId,
  onSuccess,
  onError,
  className = '',
  buttonText = 'Connect Bank Account',
}: PlaidLinkButtonProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch link token from API
   */
  const fetchLinkToken = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/customer/payment-methods/plaid/link-token', {
        headers: {
          'x-customer-id': customerId,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create link token');
      }

      setLinkToken(data.link_token);
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to initialize Plaid Link';
      setError(errorMessage);
      if (onError) {
        onError(new Error(errorMessage));
      }
    } finally {
      setLoading(false);
    }
  }, [customerId, onError]);

  /**
   * Handle successful Plaid Link flow
   */
  const handleSuccess: PlaidLinkOnSuccess = useCallback(
    async (public_token, metadata) => {
      try {
        setLoading(true);
        setError(null);

        // Exchange public token for payment method
        const response = await fetch('/api/customer/payment-methods/plaid/exchange', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-customer-id': customerId,
          },
          body: JSON.stringify({
            public_token,
            account_id: metadata.accounts[0].id,
            metadata,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to connect bank account');
        }

        // Call success callback
        if (onSuccess) {
          onSuccess(data.payment_method);
        }
      } catch (err: any) {
        const errorMessage = err.message || 'Failed to save bank account';
        setError(errorMessage);
        if (onError) {
          onError(new Error(errorMessage));
        }
      } finally {
        setLoading(false);
      }
    },
    [customerId, onSuccess, onError]
  );

  /**
   * Handle Plaid Link exit
   */
  const handleExit: PlaidLinkOnExit = useCallback(
    (error, metadata) => {
      if (error) {
        const errorMessage = error.error_message || 'Bank account connection cancelled';
        setError(errorMessage);
        if (onError) {
          onError(new Error(errorMessage));
        }
      }
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: metadata }, 'Plaid Link exited:'); };
    },
    [onError]
  );

  /**
   * Configure Plaid Link
   */
  const config: PlaidLinkOptions = {
    token: linkToken!,
    onSuccess: handleSuccess,
    onExit: handleExit,
  };

  const { open, ready } = usePlaidLink(config);

  /**
   * Handle button click
   */
  const handleClick = () => {
    if (!linkToken) {
      fetchLinkToken();
    } else if (ready) {
      open();
    }
  };

  // Auto-open when link token is ready
  useEffect(() => {
    if (linkToken && ready) {
      open();
    }
  }, [linkToken, ready, open]);

  return (
    <div className="space-y-2">
      <button
        onClick={handleClick}
        disabled={loading || (linkToken !== null && !ready)}
        className={
          className ||
          `w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`
        }
      >
        {loading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            {linkToken ? 'Connecting...' : 'Loading...'}
          </>
        ) : (
          <>
            <svg
              className="w-5 h-5"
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
            {buttonText}
          </>
        )}
      </button>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="text-xs text-gray-500 text-center">
        <p>Powered by Plaid • Bank-level security</p>
        <p className="mt-1">Your credentials are never stored on our servers</p>
      </div>
    </div>
  );
}
