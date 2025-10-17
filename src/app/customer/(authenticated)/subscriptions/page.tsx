"use client";

/**
 * Customer Subscriptions Page
 * View active subscriptions, enroll in maintenance plans, and manage billing
 */

import { useState, useEffect } from 'react';

interface Subscription {
  id: string;
  name: string;
  description: string;
  frequency: string;
  amount: number;
  currency: string;
  status: string;
  next_billing_date: string;
  start_date: string;
  total_billing_cycles: number;
  total_amount_collected: number;
  cancel_at_period_end: boolean;
  is_trial_active: boolean;
  trial_end_date?: string;
}

interface MaintenancePlan {
  id: string;
  name: string;
  description: string;
  price: number;
  frequency: 'monthly' | 'annual';
  features: string[];
  popular?: boolean;
}

const MAINTENANCE_PLANS: MaintenancePlan[] = [
  {
    id: 'basic-monthly',
    name: 'Basic Maintenance',
    description: 'Essential HVAC maintenance for your home',
    price: 19.99,
    frequency: 'monthly',
    features: [
      'Annual system inspection',
      'Filter replacement (2x per year)',
      'Priority scheduling',
      '10% discount on repairs',
    ],
  },
  {
    id: 'plus-monthly',
    name: 'Plus Maintenance',
    description: 'Comprehensive coverage with seasonal tune-ups',
    price: 34.99,
    frequency: 'monthly',
    popular: true,
    features: [
      'Bi-annual system tune-ups',
      'Filter replacement (4x per year)',
      'Priority emergency service',
      '15% discount on repairs',
      'Extended warranty coverage',
    ],
  },
  {
    id: 'premium-annual',
    name: 'Premium Annual',
    description: 'Complete peace of mind with our best plan',
    price: 399.99,
    frequency: 'annual',
    features: [
      'Quarterly system inspections',
      'Unlimited filter replacements',
      'Priority 24/7 emergency service',
      '20% discount on all repairs',
      'Parts & labor warranty',
      'Free smart thermostat upgrade',
    ],
  },
];

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPlans, setShowPlans] = useState(false);
  const [enrolling, setEnrolling] = useState(false);

  // Mock customer ID - in production, get from session
  const customerId = 'customer-123';

  /**
   * Fetch active subscriptions
   */
  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/customer/subscriptions`, {
        headers: {
          'x-customer-id': customerId,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch subscriptions');
      }

      const data = await response.json();
      setSubscriptions(data.subscriptions || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Enroll in maintenance plan
   */
  const handleEnroll = async (plan: MaintenancePlan) => {
    try {
      setEnrolling(true);
      setError(null);

      const response = await fetch('/api/customer/subscriptions/enroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-customer-id': customerId,
        },
        body: JSON.stringify({
          plan_id: plan.id,
          name: plan.name,
          frequency: plan.frequency,
          amount: plan.price,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to enroll');
      }

      setShowPlans(false);
      fetchSubscriptions();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setEnrolling(false);
    }
  };

  /**
   * Cancel subscription
   */
  const handleCancel = async (subscriptionId: string, immediate: boolean = false) => {
    if (!confirm(immediate
      ? 'Are you sure you want to cancel immediately? You will lose access to plan benefits right away.'
      : 'Cancel at the end of the billing period? You\'ll keep access until then.'
    )) {
      return;
    }

    try {
      const response = await fetch(`/api/customer/subscriptions/${subscriptionId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-customer-id': customerId,
        },
        body: JSON.stringify({
          cancel_immediately: immediate,
          reason: 'Customer requested',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to cancel subscription');
      }

      fetchSubscriptions();
    } catch (err: any) {
      setError(err.message);
    }
  };

  /**
   * Pause subscription
   */
  const handlePause = async (subscriptionId: string) => {
    if (!confirm('Pause this subscription? You can resume it anytime.')) {
      return;
    }

    try {
      const response = await fetch(`/api/customer/subscriptions/${subscriptionId}/pause`, {
        method: 'POST',
        headers: {
          'x-customer-id': customerId,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to pause subscription');
      }

      fetchSubscriptions();
    } catch (err: any) {
      setError(err.message);
    }
  };

  /**
   * Resume subscription
   */
  const handleResume = async (subscriptionId: string) => {
    try {
      const response = await fetch(`/api/customer/subscriptions/${subscriptionId}/resume`, {
        method: 'POST',
        headers: {
          'x-customer-id': customerId,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to resume subscription');
      }

      fetchSubscriptions();
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  /**
   * Render maintenance plan card
   */
  const renderPlanCard = (plan: MaintenancePlan) => (
    <div
      key={plan.id}
      className={`glass p-6 rounded-xl relative ${
        plan.popular ? 'ring-2 ring-blue-600' : ''
      }`}
    >
      {plan.popular && (
        <div className="absolute top-0 right-0 bg-blue-600 text-white px-4 py-1 rounded-bl-xl rounded-tr-xl text-xs font-semibold">
          MOST POPULAR
        </div>
      )}

      <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
        {plan.name}
      </h3>
      <p className="text-gray-600 dark:text-gray-400 mb-4">{plan.description}</p>

      <div className="mb-6">
        <span className="text-4xl font-bold text-blue-600">${plan.price}</span>
        <span className="text-gray-600 dark:text-gray-400">/{plan.frequency}</span>
      </div>

      <ul className="space-y-3 mb-6">
        {plan.features.map((feature, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <svg
              className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <span className="text-gray-700 dark:text-gray-300">{feature}</span>
          </li>
        ))}
      </ul>

      <button
        onClick={() => handleEnroll(plan)}
        disabled={enrolling}
        className={`w-full py-3 rounded-lg font-semibold transition-colors ${
          plan.popular
            ? 'bg-blue-600 text-white hover:bg-blue-700'
            : 'bg-gray-200 text-gray-900 hover:bg-gray-300'
        } disabled:opacity-50`}
      >
        {enrolling ? 'Enrolling...' : 'Enroll Now'}
      </button>
    </div>
  );

  /**
   * Render active subscription card
   */
  const renderSubscription = (sub: Subscription) => (
    <div key={sub.id} className="glass p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
            {sub.name}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {sub.description}
          </p>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
          sub.status === 'active' ? 'bg-green-100 text-green-800' :
          sub.status === 'paused' ? 'bg-yellow-100 text-yellow-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {sub.status.toUpperCase()}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div>
          <p className="text-xs text-gray-600 dark:text-gray-400">Amount</p>
          <p className="text-lg font-semibold text-gray-900 dark:text-white">
            ${sub.amount.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-600 dark:text-gray-400">Frequency</p>
          <p className="text-lg font-semibold text-gray-900 dark:text-white capitalize">
            {sub.frequency}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-600 dark:text-gray-400">Next Billing</p>
          <p className="text-lg font-semibold text-gray-900 dark:text-white">
            {new Date(sub.next_billing_date).toLocaleDateString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-600 dark:text-gray-400">Total Paid</p>
          <p className="text-lg font-semibold text-gray-900 dark:text-white">
            ${sub.total_amount_collected.toFixed(2)}
          </p>
        </div>
      </div>

      {sub.is_trial_active && sub.trial_end_date && (
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-4">
          <p className="text-sm text-blue-800">
            <span className="font-semibold">Free Trial Active</span> - Ends on{' '}
            {new Date(sub.trial_end_date).toLocaleDateString()}
          </p>
        </div>
      )}

      {sub.cancel_at_period_end && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
          <p className="text-sm text-yellow-800">
            <span className="font-semibold">Cancellation Scheduled</span> - Will end on{' '}
            {new Date(sub.next_billing_date).toLocaleDateString()}
          </p>
        </div>
      )}

      <div className="flex gap-2">
        {sub.status === 'active' && !sub.cancel_at_period_end && (
          <>
            <button
              onClick={() => handlePause(sub.id)}
              className="px-4 py-2 bg-yellow-50 text-yellow-700 rounded-lg text-sm font-medium hover:bg-yellow-100"
            >
              Pause
            </button>
            <button
              onClick={() => handleCancel(sub.id, false)}
              className="px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100"
            >
              Cancel
            </button>
          </>
        )}

        {sub.status === 'paused' && (
          <button
            onClick={() => handleResume(sub.id)}
            className="px-4 py-2 bg-green-50 text-green-700 rounded-lg text-sm font-medium hover:bg-green-100"
          >
            Resume
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-display text-gray-900 dark:text-white mb-2">
          Maintenance Plans & Subscriptions
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Protect your HVAC system and save with our maintenance plans
        </p>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Active Subscriptions */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : subscriptions.length > 0 ? (
        <div className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
            Your Active Plans
          </h2>
          <div className="space-y-4">
            {subscriptions.map(renderSubscription)}
          </div>
        </div>
      ) : null}

      {/* Browse Plans Section */}
      {subscriptions.length === 0 && (
        <div className="glass p-8 text-center mb-8">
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
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No Active Subscriptions
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Enroll in a maintenance plan to keep your HVAC system running smoothly
          </p>
          <button
            onClick={() => setShowPlans(true)}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
          >
            Browse Plans
          </button>
        </div>
      )}

      {/* Available Plans */}
      {(showPlans || subscriptions.length > 0) && (
        <div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">
            Available Maintenance Plans
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MAINTENANCE_PLANS.map(renderPlanCard)}
          </div>
        </div>
      )}
    </div>
  );
}
