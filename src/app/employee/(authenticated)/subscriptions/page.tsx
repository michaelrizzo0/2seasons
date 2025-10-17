'use client';

import { useState, useEffect } from 'react';
import { logger } from '@/lib/logger';
import {
  CheckCircleIcon,
  PauseCircleIcon,
  XCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
} from '@heroicons/react/24/outline';

interface Subscription {
  id: string;
  customer_name: string;
  customer_email: string;
  plan_name: string;
  price: number;
  effective_price: number;
  billing_interval: string;
  status: string;
  next_billing_date: string;
  enrolled_at: string;
  stripe_subscription_id: string | null;
}

interface SubscriptionStats {
  active: number;
  pending: number;
  paused: number;
  canceled: number;
  totalRevenue: number;
}

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [stats, setStats] = useState<SubscriptionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'pending' | 'paused' | 'canceled'>('all');

  useEffect(() => {
    loadSubscriptions();
  }, [filter]);

  async function loadSubscriptions() {
    try {
      setLoading(true);
      const filterParam = filter !== 'all' ? `?status=${filter}` : '';
      const response = await fetch(`/api/employee/subscriptions${filterParam}`);
      if (!response.ok) throw new Error('Failed to load subscriptions');

      const data = await response.json();
      setSubscriptions(data.subscriptions);
      setStats(data.stats);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load subscriptions');
    } finally {
      setLoading(false);
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircleIcon className="h-4 w-4" />
            Active
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <ClockIcon className="h-4 w-4" />
            Pending
          </span>
        );
      case 'paused':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            <PauseCircleIcon className="h-4 w-4" />
            Paused
          </span>
        );
      case 'canceled':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircleIcon className="h-4 w-4" />
            Canceled
          </span>
        );
      case 'past_due':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
            <CurrencyDollarIcon className="h-4 w-4" />
            Past Due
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
        <h1 className="text-3xl font-bold text-gray-900">Subscription Management</h1>
        <p className="text-gray-600 mt-2">Manage customer maintenance plan subscriptions</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Active</dt>
            <dd className="mt-1 text-3xl font-semibold text-green-600">{stats.active}</dd>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Pending</dt>
            <dd className="mt-1 text-3xl font-semibold text-yellow-600">{stats.pending}</dd>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Paused</dt>
            <dd className="mt-1 text-3xl font-semibold text-blue-600">{stats.paused}</dd>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Canceled</dt>
            <dd className="mt-1 text-3xl font-semibold text-red-600">{stats.canceled}</dd>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Monthly Revenue</dt>
            <dd className="mt-1 text-3xl font-semibold text-gray-900">
              ${stats.totalRevenue.toFixed(0)}
            </dd>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 flex gap-2">
        {[
          { value: 'all', label: 'All' },
          { value: 'active', label: 'Active' },
          { value: 'pending', label: 'Pending' },
          { value: 'paused', label: 'Paused' },
          { value: 'canceled', label: 'Canceled' },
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

      {/* Subscriptions Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Customer
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Plan
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Price
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Next Billing
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Enrolled
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {subscriptions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                  No subscriptions found
                </td>
              </tr>
            ) : (
              subscriptions.map((subscription) => (
                <tr key={subscription.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {subscription.customer_name}
                    </div>
                    <div className="text-sm text-gray-500">{subscription.customer_email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{subscription.plan_name}</div>
                    <div className="text-xs text-gray-500">{subscription.billing_interval}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      ${subscription.effective_price?.toFixed(2) || subscription.price.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500">
                      per {subscription.billing_interval === 'monthly' ? 'month' :
                           subscription.billing_interval === 'quarterly' ? 'quarter' : 'year'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(subscription.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {subscription.next_billing_date
                      ? new Date(subscription.next_billing_date).toLocaleDateString()
                      : '—'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {new Date(subscription.enrolled_at).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Info Footer */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-2">Subscription Status Guide</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• <strong>Active:</strong> Subscription is active and billing normally</li>
          <li>• <strong>Pending:</strong> Awaiting initial payment confirmation</li>
          <li>• <strong>Paused:</strong> Temporarily suspended by customer</li>
          <li>• <strong>Canceled:</strong> Subscription has been terminated</li>
          <li>• <strong>Past Due:</strong> Payment failed, awaiting retry</li>
        </ul>
      </div>
    </div>
  );
}
