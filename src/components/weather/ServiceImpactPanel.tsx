'use client';

import { useEffect, useState } from 'react';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { logger } from '@/lib/logger';

interface AffectedBooking {
  booking_id: string;
  customer_name: string;
  service_category: string;
  scheduled_start: string;
  address_zip: string;
  weather_alerts_count: number;
  max_severity: string;
  requires_outdoor_work: boolean;
  current_weather?: {
    temperature: number;
    conditions: string;
    windSpeed: number;
    precipitationProbability?: number;
  };
  safety_assessment?: {
    isSafe: boolean;
    warnings: string[];
    restrictions: string[];
    recommendation?: string;
  };
}

interface ServiceImpactPanelProps {
  startDate?: Date;
  endDate?: Date;
  alertId?: string;
  checkSafety?: boolean;
  className?: string;
}

export function ServiceImpactPanel({
  startDate,
  endDate,
  alertId,
  checkSafety = false,
  className = '',
}: ServiceImpactPanelProps) {
  const [bookings, setBookings] = useState<AffectedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unsafe' | 'outdoor'>('all');

  useEffect(() => {
    fetchImpact();
  }, [startDate, endDate, alertId, checkSafety]);

  const fetchImpact = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();

      if (alertId) {
        params.set('alert_id', alertId);
      }

      if (startDate) {
        params.set('start_date', startDate.toISOString());
      }

      if (endDate) {
        params.set('end_date', endDate.toISOString());
      }

      if (checkSafety) {
        params.set('check_safety', 'true');
      }

      const response = await fetch(`/api/weather/impact?${params.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch weather impact');
      }

      const data = await response.json();
      setBookings(data.affected_bookings || []);
    } catch (err: any) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Weather impact fetch error');
      setError(err.message || 'Failed to load weather impact');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    const colors = {
      extreme: 'text-red-600 dark:text-red-400',
      severe: 'text-orange-600 dark:text-orange-400',
      moderate: 'text-yellow-600 dark:text-yellow-400',
      minor: 'text-blue-600 dark:text-blue-400',
      unknown: 'text-gray-600 dark:text-gray-400',
    };
    return colors[severity as keyof typeof colors] || colors.unknown;
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getFilteredBookings = () => {
    switch (filter) {
      case 'unsafe':
        return bookings.filter(b => b.safety_assessment && !b.safety_assessment.isSafe);
      case 'outdoor':
        return bookings.filter(b => b.requires_outdoor_work);
      default:
        return bookings;
    }
  };

  const filteredBookings = getFilteredBookings();
  const unsafeCount = bookings.filter(b => b.safety_assessment && !b.safety_assessment.isSafe).length;
  const outdoorCount = bookings.filter(b => b.requires_outdoor_work).length;

  if (loading) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-6 ${className}`}>
        <div className="flex items-center justify-center h-48">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-6 ${className}`}>
        <div className="text-center text-red-600 dark:text-red-400">
          <p className="font-semibold">Unable to Load Impact Data</p>
          <p className="text-sm mt-1">{error}</p>
          <button
            onClick={fetchImpact}
            className="mt-2 text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-semibold text-gray-800 dark:text-white">
              Weather Impact on Services
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Bookings affected by current weather conditions
            </p>
          </div>
          <button
            onClick={fetchImpact}
            className="text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
            title="Refresh data"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Affected</p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {bookings.length}
            </p>
          </div>
          {checkSafety && (
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3">
              <p className="text-sm text-gray-600 dark:text-gray-400">Unsafe Conditions</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {unsafeCount}
              </p>
            </div>
          )}
          <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-3">
            <p className="text-sm text-gray-600 dark:text-gray-400">Outdoor Work</p>
            <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
              {outdoorCount}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex space-x-2 mt-4">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            All ({bookings.length})
          </button>
          {checkSafety && (
            <button
              onClick={() => setFilter('unsafe')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'unsafe'
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              Unsafe ({unsafeCount})
            </button>
          )}
          <button
            onClick={() => setFilter('outdoor')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'outdoor'
                ? 'bg-yellow-600 text-white'
                : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            Outdoor ({outdoorCount})
          </button>
        </div>
      </div>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className="p-6 text-center text-gray-500 dark:text-gray-400">
          <p className="text-lg">No bookings match the current filter</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-96 overflow-y-auto">
          {filteredBookings.map((booking) => (
            <div
              key={booking.booking_id}
              className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              {/* Booking Header */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {booking.customer_name}
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                    {booking.service_category.replace('_', ' ')}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${getSeverityColor(booking.max_severity)}`}>
                    {booking.max_severity?.toUpperCase()}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {booking.weather_alerts_count} alert{booking.weather_alerts_count !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              {/* Booking Details */}
              <div className="space-y-2 text-sm">
                <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{formatDateTime(booking.scheduled_start)}</span>
                </div>

                <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span>ZIP: {booking.address_zip}</span>
                </div>

                {booking.requires_outdoor_work && (
                  <div className="flex items-center space-x-2 text-yellow-600 dark:text-yellow-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span className="font-medium">Requires outdoor work</span>
                  </div>
                )}
              </div>

              {/* Current Weather */}
              {booking.current_weather && (
                <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Current Weather:
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Temp:</span>{' '}
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {Math.round(booking.current_weather.temperature)}°F
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Wind:</span>{' '}
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {Math.round(booking.current_weather.windSpeed)} mph
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-600 dark:text-gray-400">Conditions:</span>{' '}
                      <span className="font-semibold text-gray-900 dark:text-white capitalize">
                        {booking.current_weather.conditions}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Safety Assessment */}
              {booking.safety_assessment && (
                <div className={`mt-3 p-3 rounded-lg ${
                  booking.safety_assessment.isSafe
                    ? 'bg-green-50 dark:bg-green-900/20'
                    : 'bg-red-50 dark:bg-red-900/20'
                }`}>
                  <div className="flex items-center space-x-2 mb-2">
                    {booking.safety_assessment.isSafe ? (
                      <span className="text-green-600 dark:text-green-400 font-semibold text-sm">
                        ✓ Safe to Proceed
                      </span>
                    ) : (
                      <span className="text-red-600 dark:text-red-400 font-semibold text-sm">
                        ⚠️ Unsafe Conditions
                      </span>
                    )}
                  </div>

                  {booking.safety_assessment.restrictions.length > 0 && (
                    <div className="text-xs text-red-700 dark:text-red-300 space-y-1">
                      {booking.safety_assessment.restrictions.map((restriction, idx) => (
                        <div key={idx}>• {restriction}</div>
                      ))}
                    </div>
                  )}

                  {booking.safety_assessment.warnings.length > 0 && (
                    <div className="text-xs text-yellow-700 dark:text-yellow-300 space-y-1 mt-2">
                      {booking.safety_assessment.warnings.map((warning, idx) => (
                        <div key={idx}>• {warning}</div>
                      ))}
                    </div>
                  )}

                  {booking.safety_assessment.recommendation && (
                    <p className="text-xs text-gray-700 dark:text-gray-300 mt-2 italic">
                      {booking.safety_assessment.recommendation}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
