'use client';

import { CheckIcon } from '@heroicons/react/24/outline';

interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  billing_interval: string;
  features: string[];
}

interface PlanCardProps {
  plan: SubscriptionPlan;
  onSelect: (planId: string) => void;
  selected?: boolean;
}

export default function PlanCard({ plan, onSelect, selected }: PlanCardProps) {
  const intervalText = plan.billing_interval === 'monthly' ? '/month' :
                       plan.billing_interval === 'quarterly' ? '/quarter' : '/year';

  return (
    <div
      className={`rounded-lg border-2 p-6 cursor-pointer transition-all ${
        selected
          ? 'border-blue-600 bg-blue-50 shadow-lg'
          : 'border-gray-200 hover:border-blue-300 hover:shadow-md'
      }`}
      onClick={() => onSelect(plan.id)}
    >
      <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
      <p className="text-gray-600 text-sm mb-4">{plan.description}</p>

      <div className="mb-6">
        <span className="text-4xl font-bold text-gray-900">
          ${plan.price.toFixed(2)}
        </span>
        <span className="text-gray-600">{intervalText}</span>
      </div>

      <ul className="space-y-3 mb-6">
        {plan.features.map((feature, index) => (
          <li key={index} className="flex items-start gap-2">
            <CheckIcon className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
            <span className="text-sm text-gray-700">{feature}</span>
          </li>
        ))}
      </ul>

      <button
        className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors ${
          selected
            ? 'bg-blue-600 text-white hover:bg-blue-700'
            : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
        }`}
      >
        {selected ? 'Selected' : 'Select Plan'}
      </button>
    </div>
  );
}
