// =====================================================
// WEATHER API CLIENT
// OpenWeatherMap integration for weather data
// =====================================================

import type { WeatherConditions, WeatherForecast, WeatherAlert } from '../types';
import { API_CONFIGS } from '../config';
import { logger } from '@/lib/logger';

const WEATHER_API = API_CONFIGS.weather;

class WeatherClient {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = WEATHER_API.apiKey;
    this.baseUrl = WEATHER_API.baseUrl;
  }

  private async request(endpoint: string, params: Record<string, string> = {}) {
    const url = new URL(`${this.baseUrl}/${endpoint}`);
    url.searchParams.append('appid', this.apiKey);
    url.searchParams.append('units', WEATHER_API.units);

    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });

    const response = await fetch(url.toString());

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new Error(`Weather API error: ${error.message}`);
    }

    return response.json();
  }

  async getCurrentWeather(lat: number, lon: number): Promise<WeatherConditions> {
    const data = await this.request('weather', {
      lat: lat.toString(),
      lon: lon.toString(),
    });

    return {
      temperature: data.main.temp,
      feels_like: data.main.feels_like,
      humidity: data.main.humidity,
      wind_speed: data.wind.speed,
      wind_direction: data.wind.deg,
      pressure: data.main.pressure,
      description: data.weather[0].description,
      icon: data.weather[0].icon,
    };
  }

  async getForecast(lat: number, lon: number): Promise<WeatherForecast[]> {
    const data = await this.request('forecast', {
      lat: lat.toString(),
      lon: lon.toString(),
    });

    // Group by day and get daily summaries
    const dailyForecasts: Record<string, any[]> = {};

    data.list.forEach((item: any) => {
      const date = item.dt_txt.split(' ')[0];
      if (!dailyForecasts[date]) {
        dailyForecasts[date] = [];
      }
      dailyForecasts[date].push(item);
    });

    return Object.entries(dailyForecasts).map(([date, items]) => {
      const temps = items.map((i) => i.main.temp);
      const precip = items.map((i) => i.pop || 0);
      const winds = items.map((i) => i.wind.speed);

      return {
        date,
        temp_min: Math.min(...temps),
        temp_max: Math.max(...temps),
        conditions: items[0].weather[0].main,
        precipitation_probability: Math.max(...precip) * 100,
        wind_speed: Math.max(...winds),
      };
    });
  }

  async getAlerts(lat: number, lon: number): Promise<WeatherAlert[]> {
    try {
      // Note: OneCall API 3.0 is required for alerts (paid tier)
      const data = await this.request('onecall', {
        lat: lat.toString(),
        lon: lon.toString(),
        exclude: 'minutely,hourly,daily',
      });

      if (!data.alerts) return [];

      return data.alerts.map((alert: any) => ({
        id: `${alert.sender_name}_${alert.start}`,
        event: alert.event,
        severity: this.mapSeverity(alert.event),
        headline: alert.event,
        description: alert.description,
        instructions: alert.tags?.join(', '),
        effective: new Date(alert.start * 1000).toISOString(),
        expires: new Date(alert.end * 1000).toISOString(),
        affected_areas: [alert.sender_name],
      }));
    } catch (error) {
      logger.warn({ data: error }, 'Weather alerts not available:');
      return [];
    }
  }

  private mapSeverity(event: string): 'minor' | 'moderate' | 'severe' | 'extreme' {
    const eventLower = event.toLowerCase();
    if (eventLower.includes('extreme') || eventLower.includes('warning')) {
      return 'extreme';
    }
    if (eventLower.includes('severe')) {
      return 'severe';
    }
    if (eventLower.includes('watch') || eventLower.includes('advisory')) {
      return 'moderate';
    }
    return 'minor';
  }

  // Check for HVAC emergency conditions
  async checkEmergencyConditions(lat: number, lon: number): Promise<{
    is_emergency: boolean;
    reason?: string;
    temperature?: number;
  }> {
    const weather = await this.getCurrentWeather(lat, lon);

    // Extreme heat or cold that might cause HVAC emergencies
    if (weather.temperature > 95) {
      return {
        is_emergency: true,
        reason: 'Extreme heat warning',
        temperature: weather.temperature,
      };
    }

    if (weather.temperature < 20) {
      return {
        is_emergency: true,
        reason: 'Extreme cold warning',
        temperature: weather.temperature,
      };
    }

    return { is_emergency: false };
  }
}

// Singleton instance
let weatherClient: WeatherClient | null = null;

export function getWeatherClient(): WeatherClient {
  if (!weatherClient) {
    weatherClient = new WeatherClient();
  }
  return weatherClient;
}

// Helper functions
export async function getCurrentWeather(lat: number, lon: number) {
  const client = getWeatherClient();
  return client.getCurrentWeather(lat, lon);
}

export async function getWeatherForecast(lat: number, lon: number) {
  const client = getWeatherClient();
  return client.getForecast(lat, lon);
}

export async function getWeatherAlerts(lat: number, lon: number) {
  const client = getWeatherClient();
  return client.getAlerts(lat, lon);
}

export async function checkEmergencyConditions(lat: number, lon: number) {
  const client = getWeatherClient();
  return client.checkEmergencyConditions(lat, lon);
}
