/**
 * Weather Service Library
 * Integrates with OpenWeatherMap and Weather.gov APIs for weather data
 */

import { getSupabaseAdmin } from './supabase-admin';
import { logger } from '@/lib/logger';

// =====================================================
// TYPES
// =====================================================

export interface WeatherConditions {
  temperature: number; // Fahrenheit
  feelsLike: number;
  humidity: number; // Percentage
  pressure: number; // hPa
  windSpeed: number; // mph
  windDirection: number; // degrees
  cloudCover: number; // Percentage
  visibility: number; // miles
  conditions: string; // Description (e.g., "Clear sky")
  icon: string; // Weather icon code
  precipitationProbability?: number; // Percentage
}

export interface CurrentWeather extends WeatherConditions {
  location: string;
  coordinates: {
    lat: number;
    lon: number;
  };
  timestamp: Date;
  sunrise?: Date;
  sunset?: Date;
}

export interface ForecastDay {
  date: Date;
  dateString: string; // YYYY-MM-DD
  tempHigh: number;
  tempLow: number;
  conditions: string;
  icon: string;
  precipitationProbability: number;
  windSpeed: number;
  humidity: number;
  hourlyForecasts?: HourlyForecast[];
}

export interface HourlyForecast extends WeatherConditions {
  timestamp: Date;
  hour: string; // HH:MM format
}

export interface WeatherAlert {
  id: string;
  event: string;
  severity: 'extreme' | 'severe' | 'moderate' | 'minor' | 'unknown';
  urgency: 'immediate' | 'expected' | 'future' | 'past' | 'unknown';
  certainty: 'observed' | 'likely' | 'possible' | 'unlikely' | 'unknown';
  headline: string;
  description: string;
  instruction?: string;
  onset: Date;
  expires: Date;
  affectedAreas: string[];
  affectedZipCodes?: string[];
  source: string;
}

export interface ServiceWeatherSafety {
  isSafe: boolean;
  warnings: string[];
  restrictions: string[];
  recommendation?: string;
}

// =====================================================
// OPENWEATHER API
// =====================================================

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;
const OPENWEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5';
const OPENWEATHER_ONECALL_URL = 'https://api.openweathermap.org/data/3.0/onecall';

/**
 * Kelvin to Fahrenheit conversion
 */
function kelvinToFahrenheit(kelvin: number): number {
  return Math.round((kelvin - 273.15) * 9/5 + 32);
}

/**
 * Meters per second to miles per hour
 */
function mpsToMph(mps: number): number {
  return Math.round(mps * 2.237);
}

/**
 * Meters to miles
 */
function metersToMiles(meters: number): number {
  return Math.round(meters * 0.000621371 * 100) / 100;
}

/**
 * Fetch current weather from OpenWeatherMap
 */
export async function fetchOpenWeatherCurrent(
  lat: number,
  lon: number
): Promise<CurrentWeather> {
  if (!OPENWEATHER_API_KEY || OPENWEATHER_API_KEY === '...') {
    throw new Error('OpenWeather API key not configured');
  }

  const url = `${OPENWEATHER_BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`OpenWeather API error: ${response.statusText}`);
  }

  const data = await response.json();

  return {
    location: data.name || `${lat}, ${lon}`,
    coordinates: { lat, lon },
    timestamp: new Date(data.dt * 1000),
    temperature: kelvinToFahrenheit(data.main.temp),
    feelsLike: kelvinToFahrenheit(data.main.feels_like),
    humidity: data.main.humidity,
    pressure: data.main.pressure,
    windSpeed: mpsToMph(data.wind.speed),
    windDirection: data.wind.deg || 0,
    cloudCover: data.clouds.all,
    visibility: metersToMiles(data.visibility || 10000),
    conditions: data.weather[0]?.description || 'Unknown',
    icon: data.weather[0]?.icon || '01d',
    sunrise: data.sys.sunrise ? new Date(data.sys.sunrise * 1000) : undefined,
    sunset: data.sys.sunset ? new Date(data.sys.sunset * 1000) : undefined,
  };
}

/**
 * Fetch 7-day forecast from OpenWeatherMap OneCall API
 */
export async function fetchOpenWeatherForecast(
  lat: number,
  lon: number
): Promise<ForecastDay[]> {
  if (!OPENWEATHER_API_KEY || OPENWEATHER_API_KEY === '...') {
    throw new Error('OpenWeather API key not configured');
  }

  const url = `${OPENWEATHER_ONECALL_URL}?lat=${lat}&lon=${lon}&exclude=minutely,alerts&appid=${OPENWEATHER_API_KEY}`;

  const response = await fetch(url);
  if (!response.ok) {
    // Fallback to basic forecast if OneCall not available
    return fetchOpenWeatherBasicForecast(lat, lon);
  }

  const data = await response.json();

  return data.daily.slice(0, 7).map((day: any) => ({
    date: new Date(day.dt * 1000),
    dateString: new Date(day.dt * 1000).toISOString().split('T')[0],
    tempHigh: kelvinToFahrenheit(day.temp.max),
    tempLow: kelvinToFahrenheit(day.temp.min),
    conditions: day.weather[0]?.description || 'Unknown',
    icon: day.weather[0]?.icon || '01d',
    precipitationProbability: Math.round((day.pop || 0) * 100),
    windSpeed: mpsToMph(day.wind_speed),
    humidity: day.humidity,
  }));
}

/**
 * Fetch basic 5-day forecast (fallback)
 */
async function fetchOpenWeatherBasicForecast(
  lat: number,
  lon: number
): Promise<ForecastDay[]> {
  const url = `${OPENWEATHER_BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`OpenWeather API error: ${response.statusText}`);
  }

  const data = await response.json();

  // Group by day and aggregate
  const dailyData = new Map<string, any[]>();

  data.list.forEach((item: any) => {
    const date = new Date(item.dt * 1000).toISOString().split('T')[0];
    if (!dailyData.has(date)) {
      dailyData.set(date, []);
    }
    dailyData.get(date)!.push(item);
  });

  const forecasts: ForecastDay[] = [];

  dailyData.forEach((items, dateString) => {
    const temps = items.map(i => kelvinToFahrenheit(i.main.temp));
    const pops = items.map(i => (i.pop || 0) * 100);

    forecasts.push({
      date: new Date(dateString),
      dateString,
      tempHigh: Math.max(...temps),
      tempLow: Math.min(...temps),
      conditions: items[0].weather[0]?.description || 'Unknown',
      icon: items[0].weather[0]?.icon || '01d',
      precipitationProbability: Math.round(Math.max(...pops)),
      windSpeed: mpsToMph(items[0].wind.speed),
      humidity: items[0].main.humidity,
    });
  });

  return forecasts.slice(0, 7);
}

// =====================================================
// WEATHER.GOV API (Backup/Alerts)
// =====================================================

const WEATHER_GOV_BASE_URL = 'https://api.weather.gov';
const WEATHER_GOV_USER_AGENT = process.env.WEATHER_GOV_USER_AGENT || '(2SeasonsHVAC, contact@2seasonshvac.com)';

/**
 * Fetch current weather from Weather.gov (backup)
 */
export async function fetchWeatherGovCurrent(
  lat: number,
  lon: number
): Promise<CurrentWeather> {
  try {
    // Get grid point
    const pointUrl = `${WEATHER_GOV_BASE_URL}/points/${lat.toFixed(4)},${lon.toFixed(4)}`;
    const pointResponse = await fetch(pointUrl, {
      headers: { 'User-Agent': WEATHER_GOV_USER_AGENT },
    });

    if (!pointResponse.ok) {
      throw new Error('Weather.gov point lookup failed');
    }

    const pointData = await pointResponse.json();
    const forecastUrl = pointData.properties.forecast;
    const observationStationsUrl = pointData.properties.observationStations;

    // Get latest observation
    const stationsResponse = await fetch(observationStationsUrl, {
      headers: { 'User-Agent': WEATHER_GOV_USER_AGENT },
    });

    if (!stationsResponse.ok) {
      throw new Error('Weather.gov stations lookup failed');
    }

    const stationsData = await stationsResponse.json();
    const firstStation = stationsData.features[0]?.id;

    if (!firstStation) {
      throw new Error('No weather stations found');
    }

    const obsUrl = `${firstStation}/observations/latest`;
    const obsResponse = await fetch(obsUrl, {
      headers: { 'User-Agent': WEATHER_GOV_USER_AGENT },
    });

    if (!obsResponse.ok) {
      throw new Error('Weather.gov observation failed');
    }

    const obsData = await obsResponse.json();
    const props = obsData.properties;

    return {
      location: props.station || `${lat}, ${lon}`,
      coordinates: { lat, lon },
      timestamp: new Date(props.timestamp),
      temperature: props.temperature.value !== null
        ? Math.round(props.temperature.value * 9/5 + 32)
        : 0,
      feelsLike: props.heatIndex?.value !== null
        ? Math.round(props.heatIndex.value * 9/5 + 32)
        : Math.round(props.temperature.value * 9/5 + 32),
      humidity: props.relativeHumidity.value || 0,
      pressure: props.barometricPressure.value || 0,
      windSpeed: props.windSpeed.value !== null
        ? Math.round(props.windSpeed.value * 0.621371)
        : 0,
      windDirection: props.windDirection.value || 0,
      cloudCover: 0, // Not provided
      visibility: props.visibility.value !== null
        ? metersToMiles(props.visibility.value)
        : 10,
      conditions: props.textDescription || 'Unknown',
      icon: '01d', // Weather.gov doesn't provide standard icons
    };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Weather.gov API error');
    throw error;
  }
}

/**
 * Fetch weather alerts from Weather.gov
 */
export async function fetchWeatherGovAlerts(
  lat: number,
  lon: number,
  radius: number = 50 // miles
): Promise<WeatherAlert[]> {
  try {
    const url = `${WEATHER_GOV_BASE_URL}/alerts/active?point=${lat},${lon}`;

    const response = await fetch(url, {
      headers: { 'User-Agent': WEATHER_GOV_USER_AGENT },
    });

    if (!response.ok) {
      throw new Error('Weather.gov alerts API error');
    }

    const data = await response.json();

    return data.features.map((feature: any) => {
      const props = feature.properties;

      return {
        id: props.id,
        event: props.event,
        severity: props.severity?.toLowerCase() || 'unknown',
        urgency: props.urgency?.toLowerCase() || 'unknown',
        certainty: props.certainty?.toLowerCase() || 'unknown',
        headline: props.headline || props.event,
        description: props.description || '',
        instruction: props.instruction,
        onset: new Date(props.onset),
        expires: new Date(props.expires),
        affectedAreas: props.areaDesc?.split(';').map((a: string) => a.trim()) || [],
        source: 'weather.gov',
      };
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Weather.gov alerts error');
    return [];
  }
}

// =====================================================
// UNIFIED WEATHER API
// =====================================================

/**
 * Get current weather (tries OpenWeather, falls back to Weather.gov)
 */
export async function getCurrentWeather(
  lat: number,
  lon: number
): Promise<CurrentWeather> {
  try {
    return await fetchOpenWeatherCurrent(lat, lon);
  } catch (error) {
    logger.warn({ data: error }, 'OpenWeather failed, trying Weather.gov:');
    return await fetchWeatherGovCurrent(lat, lon);
  }
}

/**
 * Get 7-day forecast
 */
export async function getWeatherForecast(
  lat: number,
  lon: number
): Promise<ForecastDay[]> {
  return await fetchOpenWeatherForecast(lat, lon);
}

/**
 * Get weather alerts for location
 */
export async function getWeatherAlerts(
  lat: number,
  lon: number
): Promise<WeatherAlert[]> {
  return await fetchWeatherGovAlerts(lat, lon);
}

// =====================================================
// DATABASE INTEGRATION
// =====================================================

/**
 * Store weather alert in database
 */
export async function storeWeatherAlert(
  alert: WeatherAlert,
  affectedZipCodes: string[]
): Promise<string> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('weather_alerts')
    .upsert({
      alert_id: alert.id,
      event: alert.event,
      severity: alert.severity,
      urgency: alert.urgency,
      certainty: alert.certainty,
      headline: alert.headline,
      description: alert.description,
      instruction: alert.instruction,
      onset: alert.onset.toISOString(),
      expires: alert.expires.toISOString(),
      affected_zip_codes: affectedZipCodes,
      affected_areas: alert.affectedAreas,
      source: alert.source,
      status: 'active',
      raw_data: alert,
    }, {
      onConflict: 'alert_id',
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Failed to store weather alert: ${error.message}`);
  }

  return data.id;
}

/**
 * Get active alerts from database for ZIP codes
 */
export async function getActiveAlertsForZipCodes(
  zipCodes: string[]
): Promise<any[]> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('weather_alerts')
    .select('*')
    .eq('status', 'active')
    .gt('expires', new Date().toISOString())
    .overlaps('affected_zip_codes', zipCodes)
    .order('severity', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch alerts: ${error.message}`);
  }

  return data || [];
}

/**
 * Expire old weather alerts
 */
export async function expireOldAlerts(): Promise<number> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase.rpc('expire_old_weather_alerts');

  if (error) {
    throw new Error(`Failed to expire alerts: ${error.message}`);
  }

  return 0; // Function returns count but we can't access it easily
}

// =====================================================
// WEATHER SAFETY ASSESSMENT
// =====================================================

/**
 * Check if weather conditions are safe for a service
 */
export async function checkServiceWeatherSafety(
  serviceCategory: string,
  weather: WeatherConditions
): Promise<ServiceWeatherSafety> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase.rpc('check_service_weather_safety', {
    p_service_category: serviceCategory,
    p_temperature_f: Math.round(weather.temperature),
    p_wind_speed_mph: Math.round(weather.windSpeed),
    p_precipitation_probability: weather.precipitationProbability || 0,
    p_conditions: normalizeWeatherCondition(weather.conditions),
  });

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Weather safety check error');
    return {
      isSafe: true,
      warnings: ['Unable to verify weather safety'],
      restrictions: [],
    };
  }

  const result = data[0];

  return {
    isSafe: result.is_safe,
    warnings: result.warnings || [],
    restrictions: result.restrictions || [],
    recommendation: result.is_safe
      ? 'Weather conditions are suitable for this service.'
      : 'Weather conditions may not be safe. Consider rescheduling.',
  };
}

/**
 * Normalize weather condition string for matching
 */
function normalizeWeatherCondition(condition: string): string | null {
  const lower = condition.toLowerCase();

  if (lower.includes('thunder')) return 'thunderstorm';
  if (lower.includes('tornado')) return 'tornado';
  if (lower.includes('ice')) return 'ice_storm';
  if (lower.includes('snow')) return 'heavy_snow';
  if (lower.includes('blizzard')) return 'blizzard';
  if (lower.includes('rain') && lower.includes('heavy')) return 'heavy_rain';
  if (lower.includes('wind') && lower.includes('high')) return 'high_wind';

  return null;
}

/**
 * Get bookings affected by current weather conditions
 */
export async function getBookingsAffectedByWeather(
  alertId?: string,
  startDate?: Date,
  endDate?: Date
): Promise<any[]> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase.rpc('get_bookings_affected_by_weather', {
    p_alert_id: alertId || null,
    p_date_start: startDate?.toISOString() || new Date().toISOString(),
    p_date_end: endDate?.toISOString() || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  });

  if (error) {
    throw new Error(`Failed to get affected bookings: ${error.message}`);
  }

  return data || [];
}

/**
 * Log weather impact on a booking
 */
export async function logWeatherImpact(params: {
  weatherAlertId?: string;
  bookingId: string;
  routeId?: string;
  weatherEvent: string;
  temperature?: number;
  conditions?: string;
  precipitationProbability?: number;
  windSpeed?: number;
  impactType: 'cancelled' | 'rescheduled' | 'delayed' | 'route_changed' | 'warning_issued' | 'no_impact';
  impactSeverity?: 'critical' | 'high' | 'medium' | 'low';
  actionTaken?: string;
  automatedAction?: boolean;
  notifiedCustomer?: boolean;
  notifiedTechnician?: boolean;
  handledByEmployeeId?: string;
  revenueImpact?: number;
  costImpact?: number;
  notes?: string;
  weatherData?: any;
}): Promise<string> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('weather_impact_log')
    .insert({
      weather_alert_id: params.weatherAlertId,
      booking_id: params.bookingId,
      route_id: params.routeId,
      weather_event: params.weatherEvent,
      temperature_f: params.temperature,
      conditions: params.conditions,
      precipitation_probability: params.precipitationProbability,
      wind_speed_mph: params.windSpeed,
      impact_type: params.impactType,
      impact_severity: params.impactSeverity,
      action_taken: params.actionTaken,
      automated_action: params.automatedAction || false,
      notified_customer: params.notifiedCustomer || false,
      notified_technician: params.notifiedTechnician || false,
      handled_by_employee_id: params.handledByEmployeeId,
      revenue_impact: params.revenueImpact,
      cost_impact: params.costImpact,
      notes: params.notes,
      weather_data: params.weatherData || {},
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Failed to log weather impact: ${error.message}`);
  }

  return data.id;
}

/**
 * Monitor weather and create alerts for service area
 */
export async function monitorWeatherForServiceArea(
  centerLat: number,
  centerLon: number,
  zipCodes: string[]
): Promise<{ alerts: WeatherAlert[]; storedCount: number }> {
  try {
    // Fetch alerts from Weather.gov
    const alerts = await fetchWeatherGovAlerts(centerLat, centerLon);

    if (alerts.length === 0) {
      return { alerts: [], storedCount: 0 };
    }

    // Store each alert
    let storedCount = 0;
    for (const alert of alerts) {
      try {
        await storeWeatherAlert(alert, zipCodes);
        storedCount++;
      } catch (error: any) {
        logger.error({ error: error.message || error, stack: error.stack, alertId: alert.id }, 'Failed to store alert');
      }
    }

    return { alerts, storedCount };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Weather monitoring error');
    return { alerts: [], storedCount: 0 };
  }
}
