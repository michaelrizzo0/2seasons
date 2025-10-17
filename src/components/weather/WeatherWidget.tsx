'use client';

import { useEffect, useState } from 'react';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { logger } from '@/lib/logger';

interface CurrentWeather {
  location: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  conditions: string;
  icon: string;
  timestamp: string;
}

interface WeatherWidgetProps {
  lat?: number;
  lon?: number;
  zip?: string;
  showDetails?: boolean;
  className?: string;
}

export function WeatherWidget({
  lat,
  lon,
  zip,
  showDetails = true,
  className = '',
}: WeatherWidgetProps) {
  const [weather, setWeather] = useState<CurrentWeather | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    fetchWeather();
    // Refresh every 10 minutes
    const interval = setInterval(fetchWeather, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [lat, lon, zip]);

  const fetchWeather = async () => {
    try {
      setError(null);

      const params = new URLSearchParams();
      if (lat && lon) {
        params.set('lat', lat.toString());
        params.set('lon', lon.toString());
      } else if (zip) {
        params.set('zip', zip);
      } else {
        throw new Error('Must provide either coordinates or ZIP code');
      }

      const response = await fetch(`/api/weather/current?${params.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch weather');
      }

      const data = await response.json();
      setWeather(data);
      setLastUpdated(new Date());
    } catch (err: any) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Weather fetch error');
      setError(err.message || 'Failed to load weather');
    } finally {
      setLoading(false);
    }
  };

  const getWeatherIcon = (icon: string) => {
    // OpenWeather icon codes
    const iconMap: Record<string, string> = {
      '01d': '☀️', // clear sky day
      '01n': '🌙', // clear sky night
      '02d': '⛅', // few clouds day
      '02n': '☁️', // few clouds night
      '03d': '☁️', // scattered clouds
      '03n': '☁️',
      '04d': '☁️', // broken clouds
      '04n': '☁️',
      '09d': '🌧️', // shower rain
      '09n': '🌧️',
      '10d': '🌦️', // rain day
      '10n': '🌧️', // rain night
      '11d': '⛈️', // thunderstorm
      '11n': '⛈️',
      '13d': '❄️', // snow
      '13n': '❄️',
      '50d': '🌫️', // mist
      '50n': '🌫️',
    };

    return iconMap[icon] || '🌤️';
  };

  const getTemperatureColor = (temp: number) => {
    if (temp >= 90) return 'text-red-600';
    if (temp >= 75) return 'text-orange-500';
    if (temp >= 60) return 'text-yellow-600';
    if (temp >= 45) return 'text-blue-500';
    return 'text-blue-700';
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
          <p className="font-semibold">Weather Unavailable</p>
          <p className="text-sm mt-1">{error}</p>
          <button
            onClick={fetchWeather}
            className="mt-2 text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!weather) {
    return null;
  }

  return (
    <div className={`bg-gradient-to-br from-blue-50 to-blue-100 dark:from-gray-800 dark:to-gray-900 rounded-lg shadow-md p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            Current Weather
          </h3>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {weather.location}
          </p>
        </div>
        <button
          onClick={fetchWeather}
          className="text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
          title="Refresh weather"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </button>
      </div>

      {/* Main Weather Display */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="text-5xl">{getWeatherIcon(weather.icon)}</div>
          <div>
            <div className={`text-4xl font-bold ${getTemperatureColor(weather.temperature)}`}>
              {Math.round(weather.temperature)}°F
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Feels like {Math.round(weather.feelsLike)}°F
            </div>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">
            {weather.conditions}
          </p>
        </div>
      </div>

      {/* Details */}
      {showDetails && (
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-blue-200 dark:border-gray-700">
          <div className="flex items-center space-x-2">
            <span className="text-lg">💧</span>
            <div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Humidity</p>
              <p className="text-sm font-semibold text-gray-800 dark:text-white">
                {weather.humidity}%
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-lg">💨</span>
            <div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Wind</p>
              <p className="text-sm font-semibold text-gray-800 dark:text-white">
                {Math.round(weather.windSpeed)} mph
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Last Updated */}
      {lastUpdated && (
        <div className="mt-3 pt-2 border-t border-blue-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Updated {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
      )}
    </div>
  );
}
