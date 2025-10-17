'use client';

/**
 * SMS Composer Component
 * Compose and send new SMS messages to customers
 */

import { useState, useEffect } from 'react';
import { logger } from '@/lib/logger';

interface Customer {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
}

interface SMSComposerProps {
  initialCustomerId?: string;
  initialPhone?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function SMSComposer({
  initialCustomerId,
  initialPhone,
  onSuccess,
  onCancel,
}: SMSComposerProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(initialCustomerId || '');
  const [phoneNumber, setPhoneNumber] = useState<string>(initialPhone || '');
  const [message, setMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showCustomerSearch, setShowCustomerSearch] = useState(!initialCustomerId);

  useEffect(() => {
    if (searchTerm.length >= 2) {
      searchCustomers();
    } else {
      setCustomers([]);
    }
  }, [searchTerm]);

  const searchCustomers = async () => {
    try {
      const response = await fetch(`/api/employee/customers/search?q=${encodeURIComponent(searchTerm)}`);

      if (!response.ok) {
        throw new Error('Failed to search customers');
      }

      const data = await response.json();
      setCustomers(data.customers || []);
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Failed to search customers');
    }
  };

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomerId(customer.id);
    setPhoneNumber(customer.phone);
    setSearchTerm(`${customer.first_name} ${customer.last_name}`);
    setShowCustomerSearch(false);
  };

  const validatePhoneNumber = (phone: string): boolean => {
    // E.164 format: +1XXXXXXXXXX
    return /^\+1\d{10}$/.test(phone);
  };

  const formatPhoneNumber = (phone: string): string => {
    // Remove all non-digits
    const cleaned = phone.replace(/\D/g, '');

    // Add +1 if not present
    if (cleaned.length === 10) {
      return `+1${cleaned}`;
    } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
      return `+${cleaned}`;
    }

    return phone;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validate inputs
    if (!message.trim()) {
      setError('Please enter a message');
      return;
    }

    const formattedPhone = formatPhoneNumber(phoneNumber);
    if (!validatePhoneNumber(formattedPhone)) {
      setError('Invalid phone number. Please use format: +1XXXXXXXXXX or 10-digit number');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: formattedPhone,
          message,
          customerId: selectedCustomerId || undefined,
          messageType: 'general',
          requiresResponse: true,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to send SMS');
      }

      setSuccess(true);
      setMessage('');

      if (onSuccess) {
        onSuccess();
      }

      // Reset form after 2 seconds
      setTimeout(() => {
        setSuccess(false);
        if (!initialCustomerId) {
          setSelectedCustomerId('');
          setPhoneNumber('');
          setSearchTerm('');
          setShowCustomerSearch(true);
        }
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send SMS');
    } finally {
      setLoading(false);
    }
  };

  const messageTemplates = [
    {
      name: 'Appointment Reminder',
      text: 'Hi! This is a reminder about your upcoming appointment. Please reply to confirm.',
    },
    {
      name: 'Follow Up',
      text: 'Hi! Just following up on your recent service. Do you have any questions?',
    },
    {
      name: 'Service Complete',
      text: 'Your service is complete! Thank you for choosing us. Please let us know if you need anything else.',
    },
    {
      name: 'Reschedule',
      text: 'We need to reschedule your appointment. Please reply with your availability.',
    },
  ];

  const handleTemplateSelect = (template: string) => {
    setMessage(template);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Send SMS Message</h2>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-50 border-l-4 border-green-500 text-green-700">
          Message sent successfully!
        </div>
      )}

      <form onSubmit={handleSend} className="space-y-4">
        {/* Customer Search */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Customer
          </label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setShowCustomerSearch(true);
            }}
            placeholder="Search by name, email, or phone..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={!!initialCustomerId}
          />
          {showCustomerSearch && customers.length > 0 && (
            <div className="mt-2 border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
              {customers.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => handleCustomerSelect(customer)}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                >
                  <div className="font-medium text-gray-900">
                    {customer.first_name} {customer.last_name}
                  </div>
                  <div className="text-sm text-gray-600">{customer.phone}</div>
                  <div className="text-sm text-gray-500">{customer.email}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Phone Number */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Phone Number
          </label>
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="+1XXXXXXXXXX or 10-digit number"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
          <p className="mt-1 text-xs text-gray-500">
            Format: +1XXXXXXXXXX or 10-digit US number
          </p>
        </div>

        {/* Message Templates */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Message Templates (Optional)
          </label>
          <div className="grid grid-cols-2 gap-2">
            {messageTemplates.map((template, index) => (
              <button
                key={index}
                type="button"
                onClick={() => handleTemplateSelect(template.text)}
                className="px-3 py-2 text-sm text-left text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                {template.name}
              </button>
            ))}
          </div>
        </div>

        {/* Message */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Message
          </label>
          <div className="relative">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message..."
              rows={5}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              required
            />
            <div className="absolute bottom-2 right-2 text-xs text-gray-400">
              {message.length}/160
            </div>
          </div>
          {message.length > 160 && (
            <p className="mt-1 text-xs text-orange-600">
              Message exceeds 160 characters and may be split into multiple SMS
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed transition-colors"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={loading || !message.trim() || !phoneNumber}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Sending...' : 'Send SMS'}
          </button>
        </div>
      </form>
    </div>
  );
}
