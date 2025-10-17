'use client';

import { useState, useEffect } from 'react';
import PlanCard from './PlanCard';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { logger } from '@/lib/logger';

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  billing_interval: string;
  features: string[];
}

function EnrollmentForm({ plans }: { plans: SubscriptionPlan[] }) {
  const stripe = useStripe();
  const elements = useElements();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'ach' | 'invoice'>('card');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!selectedPlan) {
      setError('Please select a plan');
      return;
    }

    if (!stripe || !elements) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Create payment method from card element
      let paymentMethodId: string | undefined;

      if (paymentMethod === 'card') {
        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
          throw new Error('Card element not found');
        }

        const { error: stripeError, paymentMethod: pm } = await stripe.createPaymentMethod({
          type: 'card',
          card: cardElement,
        });

        if (stripeError) {
          throw new Error(stripeError.message);
        }

        paymentMethodId = pm.id;
      }

      // Enroll in subscription
      const response = await fetch('/api/customer/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlan,
          paymentMethod,
          paymentMethodId,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to enroll');
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="text-center py-12">
        <div className="mb-6">
          <svg className="mx-auto h-16 w-16 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Enrollment Successful!</h2>
        <p className="text-gray-600 mb-6">
          Your subscription has been activated. You'll receive a confirmation email shortly.
        </p>
        <button
          onClick={() => window.location.href = '/customer/dashboard'}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  const selectedPlanDetails = plans.find(p => p.id === selectedPlan);

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Plan Selection */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Choose Your Plan</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              onSelect={setSelectedPlan}
              selected={selectedPlan === plan.id}
            />
          ))}
        </div>
      </div>

      {/* Payment Method Selection */}
      {selectedPlan && (
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Payment Method</h2>

          <div className="space-y-4 mb-6">
            <label className="flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="paymentMethod"
                value="card"
                checked={paymentMethod === 'card'}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="h-4 w-4 text-blue-600"
              />
              <span className="font-medium text-gray-900">Credit/Debit Card</span>
            </label>

            <label className="flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="paymentMethod"
                value="ach"
                checked={paymentMethod === 'ach'}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="h-4 w-4 text-blue-600"
              />
              <span className="font-medium text-gray-900">Bank Account (ACH)</span>
            </label>

            <label className="flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="paymentMethod"
                value="invoice"
                checked={paymentMethod === 'invoice'}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="h-4 w-4 text-blue-600"
              />
              <span className="font-medium text-gray-900">Invoice (Net 30)</span>
            </label>
          </div>

          {/* Card Element */}
          {paymentMethod === 'card' && (
            <div className="p-4 border-2 border-gray-200 rounded-lg">
              <CardElement
                options={{
                  style: {
                    base: {
                      fontSize: '16px',
                      color: '#424770',
                      '::placeholder': {
                        color: '#aab7c4',
                      },
                    },
                    invalid: {
                      color: '#9e2146',
                    },
                  },
                }}
              />
            </div>
          )}

          {/* Summary */}
          {selectedPlanDetails && (
            <div className="mt-6 p-6 bg-gray-50 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-4">Order Summary</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Plan:</span>
                  <span className="font-medium text-gray-900">{selectedPlanDetails.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Billing:</span>
                  <span className="font-medium text-gray-900">
                    {selectedPlanDetails.billing_interval}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-4 border-t border-gray-200">
                  <span>Total:</span>
                  <span>${selectedPlanDetails.price.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || !stripe}
            className="w-full py-4 px-6 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Processing...' : `Enroll Now`}
          </button>

          <p className="text-xs text-gray-500 text-center mt-4">
            By enrolling, you agree to our Terms of Service and Privacy Policy.
            You can cancel anytime from your account dashboard.
          </p>
        </div>
      )}
    </form>
  );
}

export default function SubscriptionEnrollment() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlans();
  }, []);

  async function loadPlans() {
    try {
      const response = await fetch('/api/subscriptions/plans');
      if (!response.ok) throw new Error('Failed to load plans');

      const data = await response.json();
      setPlans(data.plans);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load plans');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-96 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!stripePromise) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-600">Payment processing is not configured. Please contact support.</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Choose Your Maintenance Plan
        </h1>
        <p className="text-xl text-gray-600">
          Keep your HVAC system running efficiently with regular maintenance
        </p>
      </div>

      <Elements stripe={stripePromise}>
        <EnrollmentForm plans={plans} />
      </Elements>
    </div>
  );
}
