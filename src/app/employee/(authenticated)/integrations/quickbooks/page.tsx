'use client';

/**
 * QuickBooks Integration Page
 *
 * Main page for managing QuickBooks Online integration
 */

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import QuickBooksConnect from '@/components/integrations/QuickBooksConnect';
import QuickBooksSyncPanel from '@/components/integrations/QuickBooksSyncPanel';
import { logger } from '@/lib/logger';

export default function QuickBooksIntegrationPage() {
  const searchParams = useSearchParams();
  const [connectionStatus, setConnectionStatus] = useState<{
    connected: boolean;
    loading: boolean;
  }>({
    connected: false,
    loading: true,
  });
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Check connection status
  const checkConnectionStatus = async () => {
    try {
      const response = await fetch('/api/integrations/quickbooks/status');
      if (response.ok) {
        const data = await response.json();
        setConnectionStatus({
          connected: data.connected,
          loading: false,
        });
      } else {
        setConnectionStatus({
          connected: false,
          loading: false,
        });
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to check connection status');
      setConnectionStatus({
        connected: false,
        loading: false,
      });
    }
  };

  useEffect(() => {
    // Check for OAuth callback status
    const success = searchParams?.get('success');
    const error = searchParams?.get('error');

    if (success === 'true') {
      setNotification({
        type: 'success',
        message: 'Successfully connected to QuickBooks!',
      });
      // Clear URL params
      window.history.replaceState(
        {},
        '',
        '/employee/integrations/quickbooks'
      );
    } else if (error) {
      const errorMessages: Record<string, string> = {
        missing_parameters: 'Missing required OAuth parameters',
        invalid_state: 'Invalid OAuth state. Please try again.',
        unauthorized: 'Unauthorized. Please log in again.',
        forbidden: 'Admin access required to connect QuickBooks',
        token_exchange_failed: 'Failed to exchange authorization code',
        callback_failed: 'OAuth callback failed',
      };

      setNotification({
        type: 'error',
        message:
          errorMessages[error] ||
          'Failed to connect to QuickBooks. Please try again.',
      });
      // Clear URL params
      window.history.replaceState(
        {},
        '',
        '/employee/integrations/quickbooks'
      );
    }

    checkConnectionStatus();
  }, [searchParams]);

  // Auto-dismiss notifications after 5 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  if (connectionStatus.loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading QuickBooks integration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            QuickBooks Integration
          </h1>
          <p className="mt-2 text-gray-600">
            Connect and sync your data with QuickBooks Online for seamless
            accounting integration.
          </p>
        </div>

        {/* Notification */}
        {notification && (
          <div
            className={`mb-6 rounded-lg p-4 ${
              notification.type === 'success'
                ? 'bg-green-50 border border-green-200'
                : 'bg-red-50 border border-red-200'
            }`}
          >
            <div className="flex items-start">
              {notification.type === 'success' ? (
                <svg
                  className="w-5 h-5 text-green-600 mt-0.5 mr-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5 text-red-600 mt-0.5 mr-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
              <div className="flex-1">
                <p
                  className={`text-sm font-medium ${
                    notification.type === 'success'
                      ? 'text-green-800'
                      : 'text-red-800'
                  }`}
                >
                  {notification.message}
                </p>
              </div>
              <button
                onClick={() => setNotification(null)}
                className={`ml-3 ${
                  notification.type === 'success'
                    ? 'text-green-600 hover:text-green-800'
                    : 'text-red-600 hover:text-red-800'
                }`}
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Main Content */}
        {!connectionStatus.connected ? (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            {/* Hero Section */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-12 text-center">
              <div className="max-w-2xl mx-auto">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full mb-4">
                  <svg
                    className="w-8 h-8 text-blue-600"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z" />
                  </svg>
                </div>
                <h2 className="text-3xl font-bold text-white mb-2">
                  Connect to QuickBooks Online
                </h2>
                <p className="text-blue-100 text-lg">
                  Automatically sync your customers, invoices, and payments with
                  QuickBooks for streamlined accounting.
                </p>
              </div>
            </div>

            {/* Features */}
            <div className="px-6 py-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mb-3">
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
                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-1">
                    Customer Sync
                  </h3>
                  <p className="text-sm text-gray-600">
                    Automatically sync customer information to QuickBooks
                  </p>
                </div>

                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg mb-3">
                    <svg
                      className="w-6 h-6 text-green-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-1">
                    Invoice Sync
                  </h3>
                  <p className="text-sm text-gray-600">
                    Keep invoices in sync between both systems
                  </p>
                </div>

                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg mb-3">
                    <svg
                      className="w-6 h-6 text-purple-600"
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
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-1">
                    Payment Sync
                  </h3>
                  <p className="text-sm text-gray-600">
                    Automatically record payments in QuickBooks
                  </p>
                </div>
              </div>

              <div className="text-center">
                <QuickBooksConnect
                  onConnect={() => checkConnectionStatus()}
                  className="inline-flex"
                />
                <p className="mt-4 text-sm text-gray-500">
                  By connecting, you'll be redirected to QuickBooks to authorize
                  access.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <QuickBooksSyncPanel />
        )}

        {/* Documentation */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">
            Need Help?
          </h3>
          <p className="text-sm text-blue-800 mb-4">
            Learn more about setting up and using the QuickBooks integration.
          </p>
          <a
            href="https://developer.intuit.com/app/developer/qbo/docs/get-started"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center text-sm font-medium text-blue-700 hover:text-blue-800"
          >
            View QuickBooks Documentation
            <svg
              className="w-4 h-4 ml-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
              />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
