'use client';

/**
 * QuickBooks Sync Panel Component
 *
 * Displays sync status and provides manual sync triggers
 */

import { useState, useEffect } from 'react';
import { logger } from '@/lib/logger';

interface SyncStatus {
  connected: boolean;
  status: string;
  environment: string;
  realm_id?: string;
  connected_at?: string;
  last_sync_at?: string;
  next_sync_at?: string;
  auto_sync_enabled?: boolean;
  sync_settings?: {
    sync_customers: boolean;
    sync_invoices: boolean;
    sync_payments: boolean;
  };
  mappings?: {
    customers: number;
    invoices: number;
    payments: number;
  };
  recent_syncs?: Array<{
    id: string;
    entity_type: string;
    status: string;
    items_succeeded: number;
    items_failed: number;
    created_at: string;
  }>;
  last_error?: string;
  last_error_at?: string;
}

export default function QuickBooksSyncPanel() {
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<{
    customers: boolean;
    invoices: boolean;
    payments: boolean;
  }>({
    customers: false,
    invoices: false,
    payments: false,
  });

  // Fetch sync status
  const fetchStatus = async () => {
    try {
      const response = await fetch('/api/integrations/quickbooks/status');
      if (response.ok) {
        const data = await response.json();
        setStatus(data);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch QuickBooks status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // Poll for status updates every 30 seconds
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleSync = async (entityType: 'customers' | 'invoices' | 'payments') => {
    try {
      setSyncing((prev) => ({ ...prev, [entityType]: true }));

      const response = await fetch(
        `/api/integrations/quickbooks/sync/${entityType}`,
        {
          method: 'POST',
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to sync ${entityType}`);
      }

      const result = await response.json();

      alert(
        `${result.message}\n\nSynced: ${result.synced_count}\nFailed: ${result.failed_count}`
      );

      // Refresh status
      await fetchStatus();
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to sync ${entityType}');
      alert(`Failed to sync ${entityType}. Please try again.`);
    } finally {
      setSyncing((prev) => ({ ...prev, [entityType]: false }));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!status?.connected) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start">
          <svg
            className="w-5 h-5 text-yellow-600 mt-0.5 mr-3"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          <div>
            <h3 className="text-sm font-medium text-yellow-800">
              QuickBooks Not Connected
            </h3>
            <p className="mt-1 text-sm text-yellow-700">
              Please connect your QuickBooks account to enable synchronization.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Connection Status */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Connection Status
          </h3>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              status.status === 'active'
                ? 'bg-green-100 text-green-800'
                : status.status === 'expired'
                ? 'bg-yellow-100 text-yellow-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {status.status === 'active' && (
              <svg
                className="w-4 h-4 mr-1.5"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
            )}
            {status.status.charAt(0).toUpperCase() + status.status.slice(1)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Environment:</span>
            <span className="ml-2 font-medium text-gray-900">
              {status.environment}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Company ID:</span>
            <span className="ml-2 font-medium text-gray-900 font-mono">
              {status.realm_id}
            </span>
          </div>
          {status.connected_at && (
            <div>
              <span className="text-gray-500">Connected:</span>
              <span className="ml-2 font-medium text-gray-900">
                {new Date(status.connected_at).toLocaleDateString()}
              </span>
            </div>
          )}
          {status.last_sync_at && (
            <div>
              <span className="text-gray-500">Last Sync:</span>
              <span className="ml-2 font-medium text-gray-900">
                {new Date(status.last_sync_at).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {status.last_error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded">
            <p className="text-sm text-red-800">
              <strong>Last Error:</strong> {status.last_error}
            </p>
            {status.last_error_at && (
              <p className="text-xs text-red-600 mt-1">
                {new Date(status.last_error_at).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Sync Statistics */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Sync Statistics
        </h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">
              {status.mappings?.customers || 0}
            </div>
            <div className="text-sm text-gray-500 mt-1">Customers</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600">
              {status.mappings?.invoices || 0}
            </div>
            <div className="text-sm text-gray-500 mt-1">Invoices</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600">
              {status.mappings?.payments || 0}
            </div>
            <div className="text-sm text-gray-500 mt-1">Payments</div>
          </div>
        </div>
      </div>

      {/* Manual Sync Actions */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Manual Sync
        </h3>
        <div className="space-y-3">
          <button
            onClick={() => handleSync('customers')}
            disabled={syncing.customers}
            className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {syncing.customers ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4"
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
                Syncing Customers...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4 mr-2"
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
                Sync Customers
              </>
            )}
          </button>

          <button
            onClick={() => handleSync('invoices')}
            disabled={syncing.invoices}
            className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {syncing.invoices ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4"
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
                Syncing Invoices...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4 mr-2"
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
                Sync Invoices
              </>
            )}
          </button>

          <button
            onClick={() => handleSync('payments')}
            disabled={syncing.payments}
            className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {syncing.payments ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4"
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
                Syncing Payments...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4 mr-2"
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
                Sync Payments
              </>
            )}
          </button>
        </div>
      </div>

      {/* Recent Sync Activity */}
      {status.recent_syncs && status.recent_syncs.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Recent Sync Activity
          </h3>
          <div className="space-y-3">
            {status.recent_syncs.map((sync) => (
              <div
                key={sync.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      sync.status === 'completed'
                        ? 'bg-green-500'
                        : sync.status === 'failed'
                        ? 'bg-red-500'
                        : 'bg-yellow-500'
                    }`}
                  ></div>
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {sync.entity_type.charAt(0).toUpperCase() +
                        sync.entity_type.slice(1)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(sync.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="text-sm text-gray-600">
                  <span className="text-green-600 font-medium">
                    {sync.items_succeeded} success
                  </span>
                  {sync.items_failed > 0 && (
                    <>
                      {' / '}
                      <span className="text-red-600 font-medium">
                        {sync.items_failed} failed
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
