/**
 * Mass Cancellation Modal
 * Allows managers/admins to cancel all bookings for a technician on a specific day
 */

'use client';

import { useState, useEffect } from 'react';
import { X, AlertTriangle, Calendar, Clock, User, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { logger } from '@/lib/logger';

interface MassCancelModalProps {
  isOpen: boolean;
  onClose: () => void;
  technicianId: string;
  technicianName: string;
  date: Date;
  onSuccess: () => void;
}

export function MassCancelModal({
  isOpen,
  onClose,
  technicianId,
  technicianName,
  date,
  onSuccess,
}: MassCancelModalProps) {
  const [reason, setReason] = useState<'sick' | 'no_show' | 'emergency' | 'vacation' | 'other'>('sick');
  const [description, setDescription] = useState('');
  const [preview, setPreview] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'preview' | 'confirm'>('preview');

  useEffect(() => {
    if (isOpen) {
      loadPreview();
      setStep('preview');
      setDescription('');
    }
  }, [isOpen, technicianId, date]);

  const loadPreview = async () => {
    try {
      const response = await fetch(
        `/api/employee/calendar/mass-cancel?technician_id=${technicianId}&date=${format(date, 'yyyy-MM-dd')}`
      );
      const data = await response.json();
      setPreview(data);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load preview');
      setPreview({ count: 0, bookings: [] });
    }
  };

  const handleCancel = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/employee/calendar/mass-cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          technician_id: technicianId,
          date: format(date, 'yyyy-MM-dd'),
          reason: { type: reason, description },
        }),
      });

      const data = await response.json();

      if (data.success) {
        alert(
          `✅ Successfully cancelled ${data.cancelled} of ${data.totalBookings} bookings.\n\n` +
          `${data.reschedulingOffered} customers have been offered rescheduling options via email and SMS.`
        );
        onSuccess();
        onClose();
      } else {
        alert(`❌ ${data.error || 'Cancellation failed'}`);
      }
    } catch (error) {
      alert('Failed to cancel bookings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3 mb-2">
                <AlertTriangle className="w-7 h-7 text-red-500" />
                Cancel Entire Day
              </h2>
              <p className="text-white/70 text-sm sm:text-base">
                <strong>{technicianName}</strong> • {format(date, 'EEEE, MMMM d, yyyy')}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors flex-shrink-0"
            >
              <X className="w-6 h-6 text-white" />
            </button>
          </div>

          {step === 'preview' ? (
            <>
              {/* Preview */}
              <div className="mb-6">
                {preview ? (
                  <>
                    <div className="bg-red-500/20 border border-red-500/40 rounded-xl p-5 mb-4">
                      <p className="text-red-200 font-semibold text-lg">
                        {preview.count === 0
                          ? '✓ No active bookings found for this date'
                          : `⚠️ ${preview.count} appointment${preview.count !== 1 ? 's' : ''} will be cancelled`}
                      </p>
                      {preview.count > 0 && (
                        <p className="text-red-300 text-sm mt-2">
                          Customers will receive emails and SMS with rescheduling options
                        </p>
                      )}
                    </div>

                    {preview.bookings && preview.bookings.length > 0 && (
                      <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
                        {preview.bookings.map((booking: any) => (
                          <div
                            key={booking.id}
                            className="bg-white/5 rounded-lg p-4 border border-white/10 hover:bg-white/10 transition-colors"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1 min-w-0">
                                <p className="text-white font-semibold text-lg truncate">
                                  {booking.customer.first_name} {booking.customer.last_name}
                                </p>
                                <p className="text-white/70 text-sm mt-1">
                                  <Clock className="w-3 h-3 inline mr-1" />
                                  {format(new Date(booking.scheduled_start), 'h:mm a')}
                                  {' • '}
                                  {booking.service?.name}
                                </p>
                                <p className="text-white/50 text-xs mt-1">
                                  {booking.customer.email} • {booking.customer.phone}
                                </p>
                              </div>
                              <span className="px-3 py-1 bg-blue-500/20 text-blue-300 text-xs rounded-full whitespace-nowrap">
                                {booking.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  </div>
                )}
              </div>

              {/* Reason Selection */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-white mb-3">
                  Cancellation Reason *
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value as any)}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                >
                  <option value="sick">Technician Sick</option>
                  <option value="no_show">No Show / Did Not Report</option>
                  <option value="emergency">Emergency Situation</option>
                  <option value="vacation">Vacation / Time Off</option>
                  <option value="other">Other Reason</option>
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-white mb-3">
                  Additional Details (Optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                  placeholder="Add any additional information about this cancellation..."
                />
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setStep('confirm')}
                  disabled={!preview || preview.count === 0}
                  className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-50 text-white rounded-xl font-semibold transition-all"
                >
                  Continue →
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Confirmation Step */}
              <div className="mb-6">
                <div className="bg-yellow-500/20 border border-yellow-500/40 rounded-xl p-5 mb-6">
                  <p className="text-yellow-200 font-bold text-lg mb-2">⚠️ Final Confirmation</p>
                  <p className="text-yellow-100 text-sm leading-relaxed">
                    This action cannot be undone. All affected customers will immediately receive
                    emails and SMS messages with rescheduling options.
                  </p>
                </div>

                <div className="space-y-4 bg-white/5 rounded-xl p-5 border border-white/10">
                  <div className="flex items-center gap-3 text-white">
                    <User className="w-5 h-5 text-blue-400" />
                    <div>
                      <p className="text-white/60 text-xs">Technician</p>
                      <p className="font-semibold">{technicianName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-white">
                    <Calendar className="w-5 h-5 text-blue-400" />
                    <div>
                      <p className="text-white/60 text-xs">Date</p>
                      <p className="font-semibold">{format(date, 'EEEE, MMMM d, yyyy')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-white">
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                    <div>
                      <p className="text-white/60 text-xs">Reason</p>
                      <p className="font-semibold capitalize">{reason.replace('_', ' ')}</p>
                      {description && <p className="text-white/70 text-sm mt-1">{description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-white">
                    <Clock className="w-5 h-5 text-red-400" />
                    <div>
                      <p className="text-white/60 text-xs">Bookings Affected</p>
                      <p className="font-semibold text-lg">{preview?.count || 0}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => setStep('preview')}
                  disabled={loading}
                  className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white rounded-xl font-semibold transition-all"
                >
                  ← Back
                </button>
                <button
                  onClick={handleCancel}
                  disabled={loading}
                  className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      Confirm Cancellation
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
