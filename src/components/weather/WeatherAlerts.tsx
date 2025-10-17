'use client';

import { useEffect, useState } from 'react';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { logger } from '@/lib/logger';

interface WeatherAlert {
  id: string;
  event: string;
  severity: 'extreme' | 'severe' | 'moderate' | 'minor' | 'unknown';
  urgency: 'immediate' | 'expected' | 'future' | 'past' | 'unknown';
  headline: string;
  description: string;
  instruction?: string;
  onset: string;
  expires: string;
  affected_zip_codes?: string[];
  affected_bookings_count?: number;
}

interface WeatherAlertsProps {
  lat?: number;
  lon?: number;
  zip?: string;
  autoRefresh?: boolean;
  className?: string;
}

export function WeatherAlerts({
  lat,
  lon,
  zip,
  autoRefresh = true,
  className = '',
}: WeatherAlertsProps) {
  const [alerts, setAlerts] = useState<WeatherAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedAlert, setExpandedAlert] = useState<string | null>(null);

  useEffect(() => {
    fetchAlerts();

    if (autoRefresh) {
      // Refresh every 5 minutes
      const interval = setInterval(fetchAlerts, 5 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [lat, lon, zip]);

  const fetchAlerts = async () => {
    try {
      setError(null);

      const params = new URLSearchParams();
      if (lat && lon) {
        params.set('lat', lat.toString());
        params.set('lon', lon.toString());
      } else if (zip) {
        params.set('zip', zip);
      }
      params.set('active_only', 'true');

      const response = await fetch(`/api/weather/alerts?${params.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch weather alerts');
      }

      const data = await response.json();
      setAlerts(data.alerts || []);
    } catch (err: any) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Weather alerts fetch error');
      setError(err.message || 'Failed to load weather alerts');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityBadge = (severity: string) => {
    const badges = {
      extreme: {
        color: 'bg-red-600 text-white',
        icon: '🚨',
        label: 'EXTREME',
      },
      severe: {
        color: 'bg-orange-600 text-white',
        icon: '⚠️',
        label: 'SEVERE',
      },
      moderate: {
        color: 'bg-yellow-500 text-white',
        icon: '⚠️',
        label: 'MODERATE',
      },
      minor: {
        color: 'bg-blue-500 text-white',
        icon: 'ℹ️',
        label: 'MINOR',
      },
      unknown: {
        color: 'bg-gray-500 text-white',
        icon: '❓',
        label: 'UNKNOWN',
      },
    };

    const badge = badges[severity as keyof typeof badges] || badges.unknown;

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${badge.color}`}>
        <span className="mr-1">{badge.icon}</span>
        {badge.label}
      </span>
    );
  };

  const getUrgencyBadge = (urgency: string) => {
    const colors = {
      immediate: 'text-red-700 dark:text-red-400',
      expected: 'text-orange-700 dark:text-orange-400',
      future: 'text-yellow-700 dark:text-yellow-400',
      past: 'text-gray-500 dark:text-gray-400',
      unknown: 'text-gray-500 dark:text-gray-400',
    };

    return (
      <span className={`text-xs font-semibold uppercase ${colors[urgency as keyof typeof colors] || colors.unknown}`}>
        {urgency}
      </span>
    );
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

  const toggleAlert = (alertId: string) => {
    setExpandedAlert(expandedAlert === alertId ? null : alertId);
  };

  if (loading) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-4 ${className}`}>
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="md" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-4 ${className}`}>
        <div className="text-center text-red-600 dark:text-red-400">
          <p className="font-semibold">Unable to Load Alerts</p>
          <p className="text-sm mt-1">{error}</p>
          <button
            onClick={fetchAlerts}
            className="mt-2 text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-4 ${className}`}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            Weather Alerts
          </h3>
          <button
            onClick={fetchAlerts}
            className="text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
            title="Refresh alerts"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <span className="text-4xl mb-2 block">✅</span>
          <p className="font-medium">No active weather alerts</p>
          <p className="text-sm mt-1">All clear in your service area</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            Weather Alerts
          </h3>
          <span className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 text-xs font-bold px-2 py-1 rounded-full">
            {alerts.length}
          </span>
        </div>
        <button
          onClick={fetchAlerts}
          className="text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
          title="Refresh alerts"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* Alerts List */}
      <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-96 overflow-y-auto">
        {alerts.map((alert) => (
          <div key={alert.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            <div
              className="cursor-pointer"
              onClick={() => toggleAlert(alert.id)}
            >
              {/* Alert Header */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    {getSeverityBadge(alert.severity)}
                    {getUrgencyBadge(alert.urgency)}
                  </div>
                  <h4 className="font-semibold text-gray-900 dark:text-white text-sm">
                    {alert.event}
                  </h4>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform ${
                    expandedAlert === alert.id ? 'transform rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>

              {/* Alert Headline */}
              <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                {alert.headline}
              </p>

              {/* Time Range */}
              <div className="flex items-center space-x-4 text-xs text-gray-600 dark:text-gray-400">
                <span>
                  <span className="font-medium">Onset:</span> {formatDateTime(alert.onset)}
                </span>
                <span>
                  <span className="font-medium">Expires:</span> {formatDateTime(alert.expires)}
                </span>
              </div>

              {/* Affected Bookings */}
              {alert.affected_bookings_count !== undefined && alert.affected_bookings_count > 0 && (
                <div className="mt-2 text-xs text-orange-600 dark:text-orange-400 font-medium">
                  ⚠️ {alert.affected_bookings_count} booking{alert.affected_bookings_count !== 1 ? 's' : ''} may be affected
                </div>
              )}
            </div>

            {/* Expanded Details */}
            {expandedAlert === alert.id && (
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Description:
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                    {alert.description}
                  </p>
                </div>

                {alert.instruction && (
                  <div>
                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Instructions:
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                      {alert.instruction}
                    </p>
                  </div>
                )}

                {alert.affected_zip_codes && alert.affected_zip_codes.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Affected ZIP Codes:
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {alert.affected_zip_codes.join(', ')}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
