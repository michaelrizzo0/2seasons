'use client';

/**
 * QuickBooks Connect Button Component
 *
 * Handles the OAuth connection flow with QuickBooks
 */

import { useState } from 'react';
import { logger } from '@/lib/logger';

interface QuickBooksConnectProps {
  onConnect?: () => void;
  className?: string;
}

export default function QuickBooksConnect({
  onConnect,
  className = '',
}: QuickBooksConnectProps) {
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    try {
      setLoading(true);

      // Redirect to OAuth flow
      window.location.href = '/api/integrations/quickbooks/auth';
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to connect to QuickBooks');
      alert('Failed to connect to QuickBooks. Please try again.');
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleConnect}
      disabled={loading}
      className={`inline-flex items-center justify-center px-6 py-3 rounded-lg font-medium transition-all ${
        loading
          ? 'bg-gray-400 cursor-not-allowed'
          : 'bg-[#2CA01C] hover:bg-[#248a17] text-white'
      } ${className}`}
    >
      {loading ? (
        <>
          <svg
            className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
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
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          Connecting...
        </>
      ) : (
        <>
          <svg
            className="w-5 h-5 mr-2"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
          </svg>
          Connect to QuickBooks
        </>
      )}
    </button>
  );
}
