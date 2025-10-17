'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { logger } from '@/lib/logger';
import {
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';

interface DunningRecord {
  id: string;
  customer_id: string;
  attempt_number: number;
  max_attempts: number;
  status: string;
  original_amount: number;
  scheduled_retry_at: string | null;
  next_retry_at: string | null;
  created_at: string;
  customer: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string | null;
  };
  payment_transaction: {
    invoice_id: string | null;
    failure_message: string | null;
  };
}

interface DunningStats {
  pending: number;
  inProgress: number;
  recovered: number;
  abandoned: number;
  totalAmount: number;
  recoveryRate: number;
}

export default function DunningDashboard() {
  const router = useRouter();
  const [records, setRecords] = useState<DunningRecord[]>([]);
  const [stats, setStats] = useState<DunningStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'active' | 'recovered' | 'abandoned'>('all');

  useEffect(() => {
    loadDunningData();
    // Refresh every 60 seconds
    const interval = setInterval(loadDunningData, 60000);
    return () => clearInterval(interval);
  }, [filter]);

  async function loadDunningData() {
    try {
      const response = await fetch(`/api/employee/dunning?filter=${filter}`);
      if (!response.ok) throw new Error('Failed to load dunning data');

      const data = await response.json();
      setRecords(data.records);
      setStats(data.stats);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load dunning data');
    } finally {
      setLoading(false);
    }
  }

  function getStatusBadge(status: string, attemptNumber: number, maxAttempts: number) {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <ClockIcon className="h-4 w-4" />
            Pending Retry {attemptNumber}/{maxAttempts}
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            <ArrowPathIcon className="h-4 w-4 animate-spin" />
            Processing
          </span>
        );
      case 'retry_successful':
      case 'recovered':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircleIcon className="h-4 w-4" />
            Recovered
          </span>
        );
      case 'abandoned':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircleIcon className="h-4 w-4" />
            Failed
          </span>
        );
      case 'retry_failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
            <ExclamationTriangleIcon className="h-4 w-4" />
            Retry Failed {attemptNumber}/{maxAttempts}
          </span>
        );
      default:
        return <span className="text-gray-500 text-xs">{status}</span>;
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Payment Recovery Dashboard</h1>
        <p className="text-gray-600 mt-2">Monitor and manage failed payment retries</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Pending Retries</dt>
            <dd className="mt-1 text-3xl font-semibold text-yellow-600">{stats.pending}</dd>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Recovered</dt>
            <dd className="mt-1 text-3xl font-semibold text-green-600">{stats.recovered}</dd>
            <div className="mt-2 text-sm text-gray-600">
              {stats.recoveryRate.toFixed(1)}% success rate
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Failed</dt>
            <dd className="mt-1 text-3xl font-semibold text-red-600">{stats.abandoned}</dd>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Total at Risk</dt>
            <dd className="mt-1 text-3xl font-semibold text-gray-900">
              ${stats.totalAmount.toFixed(0)}
            </dd>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 flex gap-2">
        {[
          { value: 'all', label: 'All' },
          { value: 'pending', label: 'Pending' },
          { value: 'active', label: 'Active' },
          { value: 'recovered', label: 'Recovered' },
          { value: 'abandoned', label: 'Failed' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value as any)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === f.value
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Customer
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Next Retry
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Failure Reason
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {records.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                  No records found
                </td>
              </tr>
            ) : (
              records.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {record.customer.first_name} {record.customer.last_name}
                    </div>
                    <div className="text-sm text-gray-500">{record.customer.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${record.original_amount.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(record.status, record.attempt_number, record.max_attempts)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {record.next_retry_at || record.scheduled_retry_at ? (
                      new Date(
                        record.next_retry_at || record.scheduled_retry_at!
                      ).toLocaleString()
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    <div className="max-w-xs truncate">
                      {record.payment_transaction?.failure_message || '-'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <button
                      onClick={() => router.push(`/employee/customers/${record.customer_id}`)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      View Customer
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Info Footer */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-2">Dunning Schedule</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• <strong>Attempt 1:</strong> Immediate notification + retry in 24 hours</li>
          <li>• <strong>Attempt 2:</strong> Retry in 3 days (72 hours)</li>
          <li>• <strong>Attempt 3:</strong> Retry in 7 days (168 hours)</li>
          <li>• <strong>Attempt 4:</strong> Final retry in 14 days (336 hours)</li>
          <li>• After 4 failed attempts, payment is marked as abandoned</li>
        </ul>
      </div>
    </div>
  );
}
