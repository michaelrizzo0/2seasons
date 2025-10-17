/**
 * Customer Rescheduling Page (Public, Token-based)
 * Allows customers to reschedule from email/SMS links
 */

'use client';

import { useState, useEffect } from 'react';
import { use } from 'react';
import { Calendar, Clock, CheckCircle, AlertCircle, Phone } from 'lucide-react';
import { format } from 'date-fns';

export default function ReschedulePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [success, setSuccess] = useState(false);
  const [confirmationNumber, setConfirmationNumber] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const response = await fetch(`/api/customer/reschedule/${token}`);
      const result = await response.json();

      if (!response.ok) {
        setError(result.error || 'Failed to load rescheduling options');
      } else {
        setData(result);
      }
    } catch (err) {
      setError('Failed to load rescheduling options');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!selectedDate || !selectedTime) return;

    setConfirming(true);
    try {
      const response = await fetch(`/api/customer/reschedule/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: selectedDate,
          time: selectedTime,
          technicianId: selectedTech,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setSuccess(true);
        setConfirmationNumber(result.confirmationNumber);
      } else {
        alert(result.error || 'Failed to reschedule. This time may no longer be available.');
        // Reload options
        await loadData();
      }
    } catch (error) {
      alert('Failed to reschedule appointment. Please try again.');
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 text-center">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-6" />
          <h1 className="text-3xl font-bold text-white mb-4">Unable to Reschedule</h1>
          <p className="text-white/80 mb-6 leading-relaxed">{error}</p>
          <div className="bg-white/5 rounded-xl p-6 border border-white/10">
            <p className="text-white/70 text-sm mb-3">Need assistance? We're here to help!</p>
            <a
              href="tel:262-203-6971"
              className="flex items-center justify-center gap-2 text-blue-400 hover:text-blue-300 font-semibold transition-colors"
            >
              <Phone className="w-5 h-5" />
              (262) 203-6971
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-900 via-green-800 to-green-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-8 text-center">
          <div className="mb-6">
            <CheckCircle className="w-20 h-20 text-green-400 mx-auto animate-pulse" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-4">All Set!</h1>
          <p className="text-white/80 mb-6 leading-relaxed">
            Your appointment has been successfully rescheduled. You'll receive a confirmation email shortly.
          </p>

          <div className="bg-white/10 rounded-xl p-6 border border-white/20 text-left space-y-4">
            <div>
              <p className="text-white/60 text-sm mb-1">New Appointment</p>
              <p className="text-white text-xl font-bold">
                {format(new Date(`${selectedDate}T${selectedTime}`), 'EEEE, MMM d')}
              </p>
              <p className="text-white text-xl font-bold">
                {format(new Date(`${selectedDate}T${selectedTime}`), 'h:mm a')}
              </p>
            </div>

            <div className="pt-4 border-t border-white/10">
              <p className="text-white/60 text-sm mb-1">Confirmation Number</p>
              <p className="text-white text-lg font-mono">{confirmationNumber}</p>
            </div>

            <div className="pt-4 border-t border-white/10">
              <p className="text-white/60 text-sm mb-2">Service</p>
              <p className="text-white">{data?.originalBooking.service?.name}</p>
            </div>
          </div>

          <p className="text-white/60 text-sm mt-6">
            Questions? Call us at (262) 203-6971
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 p-4">
      <div className="max-w-5xl mx-auto py-8">
        {/* Header */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-6 sm:p-8 mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-4">
            Reschedule Your Appointment
          </h1>
          <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4 mb-4">
            <p className="text-red-300 font-semibold mb-1">Original Appointment Cancelled</p>
            <p className="text-red-200 text-sm">
              {format(new Date(data.originalBooking.scheduled_start), 'EEEE, MMMM d, yyyy • h:mm a')}
            </p>
          </div>
          <div className="text-white/70">
            <p><strong className="text-white">Service:</strong> {data.originalBooking.service?.name}</p>
            {data.originalBooking.customer && (
              <p className="mt-1">
                <strong className="text-white">Customer:</strong>{' '}
                {data.originalBooking.customer.first_name} {data.originalBooking.customer.last_name}
              </p>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-500/20 backdrop-blur-md rounded-xl border border-blue-500/30 p-6 mb-6">
          <h2 className="text-lg font-semibold text-white mb-2">Select a New Time</h2>
          <p className="text-blue-100 text-sm">
            Choose from the available time slots below. We've found times similar to your original appointment.
          </p>
        </div>

        {/* Available Options */}
        <div className="space-y-4 mb-6">
          {data.options.map((option: any, idx: number) => {
            const availableSlots = option.timeSlots.filter((s: any) => s.available);
            if (availableSlots.length === 0) return null;

            return (
              <div
                key={idx}
                className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6"
              >
                <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  {format(new Date(option.date), 'EEEE, MMMM d')}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {availableSlots.map((slot: any) => {
                    const isSelected =
                      selectedDate === format(new Date(option.date), 'yyyy-MM-dd') &&
                      selectedTime === slot.start;

                    return (
                      <button
                        key={slot.start}
                        onClick={() => {
                          setSelectedDate(format(new Date(option.date), 'yyyy-MM-dd'));
                          setSelectedTime(slot.start);
                          setSelectedTech(slot.technicianId);
                        }}
                        className={`px-4 py-4 rounded-xl font-semibold transition-all transform hover:scale-105 ${
                          isSelected
                            ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white ring-4 ring-blue-400/50 shadow-lg'
                            : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <Clock className="w-4 h-4" />
                          {slot.start}
                        </div>
                        {slot.technicianName && (
                          <div className="text-xs opacity-75 mt-1">{slot.technicianName}</div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Confirm Button */}
        {selectedDate && selectedTime && (
          <div className="sticky bottom-4">
            <div className="bg-gradient-to-r from-green-600 to-green-500 rounded-2xl p-1 shadow-2xl">
              <button
                onClick={handleConfirm}
                disabled={confirming}
                className="w-full px-6 py-5 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 disabled:from-gray-600 disabled:to-gray-600 text-white rounded-xl font-bold text-lg transition-all flex items-center justify-center gap-3"
              >
                {confirming ? (
                  <>
                    <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                    Confirming Your Appointment...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-6 h-6" />
                    Confirm - {format(new Date(`${selectedDate}T${selectedTime}`), 'MMM d • h:mm a')}
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Help Text */}
        <div className="mt-6 text-center">
          <p className="text-white/60 text-sm">
            Need a different time? Call us at{' '}
            <a href="tel:262-203-6971" className="text-blue-400 hover:text-blue-300 font-semibold">
              (262) 203-6971
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
