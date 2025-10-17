/**
 * Weather-Based Rescheduling Alert System
 * Monitors weather conditions and suggests appointment rescheduling
 * Integrates with OpenWeather API for real-time weather data
 */

import { logger } from '@/lib/logger';
import { addHours } from 'date-fns';

export interface WeatherCondition {
  main: string; // e.g., "Rain", "Snow", "Clear"
  description: string; // e.g., "heavy intensity rain"
  icon: string;
  temperature: number; // Fahrenheit
  feelsLike: number;
  humidity: number; // Percentage
  windSpeed: number; // mph
  windGust?: number; // mph
  visibility: number; // meters
  precipitation?: number; // mm
  snowDepth?: number; // inches
  uvIndex?: number;
  alerts?: WeatherAlert[];
}

export interface WeatherAlert {
  event: string; // e.g., "Winter Storm Warning"
  headline: string;
  description: string;
  severity: 'Extreme' | 'Severe' | 'Moderate' | 'Minor' | 'Unknown';
  urgency: 'Immediate' | 'Expected' | 'Future' | 'Past' | 'Unknown';
  start: Date;
  end: Date;
}

export interface WeatherForecast {
  date: Date;
  condition: WeatherCondition;
  hourly: Array<{
    time: Date;
    condition: WeatherCondition;
  }>;
}

export interface ReschedulingRecommendation {
  appointmentId: string;
  reason: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  weatherCondition: WeatherCondition;
  suggestedAlternatives: Date[];
  autoReschedule: boolean; // Should be automatically rescheduled
}

/**
 * Fetch current weather for location
 */
export async function getCurrentWeather(
  latitude: number,
  longitude: number
): Promise<WeatherCondition | null> {
  const apiKey = process.env.OPENWEATHER_API_KEY;

  if (!apiKey) {
    logger.warn('OpenWeather API key not configured');
    return null;
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=imperial`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.cod !== 200) {
      logger.error({ code: data.cod, message: data.message }, 'Weather API error');
      return null;
    }

    return {
      main: data.weather[0].main,
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      temperature: data.main.temp,
      feelsLike: data.main.feels_like,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      windGust: data.wind.gust,
      visibility: data.visibility,
      precipitation: data.rain?.['1h'] || data.snow?.['1h'],
    };
  } catch (error) {
    logger.error({ error }, 'Failed to fetch weather data');
    return null;
  }
}

/**
 * Fetch weather forecast
 */
export async function getWeatherForecast(
  latitude: number,
  longitude: number,
  days: number = 5
): Promise<WeatherForecast[]> {
  const apiKey = process.env.OPENWEATHER_API_KEY;

  if (!apiKey) {
    logger.warn('OpenWeather API key not configured');
    return [];
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=imperial`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.cod !== '200') {
      logger.error({ code: data.cod }, 'Weather forecast API error');
      return [];
    }

    // Group hourly forecast by day
    const dailyForecasts = new Map<string, WeatherForecast>();

    data.list.forEach((item: any) => {
      const date = new Date(item.dt * 1000);
      const dateKey = date.toISOString().split('T')[0];

      const hourlyCondition: WeatherCondition = {
        main: item.weather[0].main,
        description: item.weather[0].description,
        icon: item.weather[0].icon,
        temperature: item.main.temp,
        feelsLike: item.main.feels_like,
        humidity: item.main.humidity,
        windSpeed: item.wind.speed,
        windGust: item.wind.gust,
        visibility: item.visibility,
        precipitation: item.rain?.['3h'] || item.snow?.['3h'],
      };

      if (!dailyForecasts.has(dateKey)) {
        dailyForecasts.set(dateKey, {
          date,
          condition: hourlyCondition,
          hourly: [],
        });
      }

      dailyForecasts.get(dateKey)!.hourly.push({
        time: date,
        condition: hourlyCondition,
      });
    });

    return Array.from(dailyForecasts.values()).slice(0, days);
  } catch (error) {
    logger.error({ error }, 'Failed to fetch weather forecast');
    return [];
  }
}

/**
 * Get severe weather alerts for location
 */
export async function getWeatherAlerts(
  latitude: number,
  longitude: number
): Promise<WeatherAlert[]> {
  const apiKey = process.env.OPENWEATHER_API_KEY;

  if (!apiKey) {
    return [];
  }

  try {
    const url = `https://api.openweathermap.org/data/3.0/onecall?lat=${latitude}&lon=${longitude}&exclude=current,minutely,daily&appid=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (!data.alerts) {
      return [];
    }

    return data.alerts.map((alert: any) => ({
      event: alert.event,
      headline: alert.tags?.[0] || alert.event,
      description: alert.description,
      severity: alert.tags?.includes('Extreme') ? 'Extreme' :
                alert.tags?.includes('Severe') ? 'Severe' : 'Moderate',
      urgency: 'Expected',
      start: new Date(alert.start * 1000),
      end: new Date(alert.end * 1000),
    }));
  } catch (error) {
    logger.error({ error }, 'Failed to fetch weather alerts');
    return [];
  }
}

/**
 * Determine if weather conditions are safe for appointment
 */
export function isWeatherSafeForAppointment(
  weather: WeatherCondition,
  appointmentType: string
): { safe: boolean; reason?: string; severity: string } {
  // Extreme cold (below 0°F)
  if (weather.temperature < 0 || weather.feelsLike < -10) {
    return {
      safe: false,
      reason: `Extreme cold warning: ${Math.round(weather.feelsLike)}°F feels like temperature`,
      severity: 'critical',
    };
  }

  // Extreme heat (above 100°F)
  if (weather.temperature > 100 || weather.feelsLike > 110) {
    return {
      safe: false,
      reason: `Extreme heat warning: ${Math.round(weather.feelsLike)}°F feels like temperature`,
      severity: 'critical',
    };
  }

  // Heavy precipitation
  if (weather.precipitation && weather.precipitation > 10) {
    return {
      safe: false,
      reason: `Heavy precipitation: ${weather.precipitation}mm per hour`,
      severity: 'high',
    };
  }

  // Snow conditions
  if (weather.main === 'Snow' && weather.precipitation && weather.precipitation > 5) {
    return {
      safe: false,
      reason: `Heavy snow conditions`,
      severity: 'high',
    };
  }

  // High winds
  if (weather.windSpeed > 40 || (weather.windGust && weather.windGust > 50)) {
    return {
      safe: false,
      reason: `High wind warning: ${Math.round(weather.windGust || weather.windSpeed)} mph gusts`,
      severity: 'high',
    };
  }

  // Poor visibility
  if (weather.visibility < 1000) {
    return {
      safe: false,
      reason: `Poor visibility: ${Math.round(weather.visibility / 1609.34 * 10) / 10} miles`,
      severity: 'medium',
    };
  }

  // Thunderstorms for outdoor work
  if (weather.main === 'Thunderstorm' && appointmentType.includes('outdoor')) {
    return {
      safe: false,
      reason: `Thunderstorm conditions unsafe for outdoor work`,
      severity: 'high',
    };
  }

  return { safe: true, severity: 'low' };
}

/**
 * Check appointments for weather-related rescheduling needs
 */
export async function checkAppointmentsForWeather(
  appointments: Array<{
    id: string;
    scheduledDate: Date;
    location: { latitude: number; longitude: number; address: string };
    serviceType: string;
    priority: string;
  }>
): Promise<ReschedulingRecommendation[]> {
  const recommendations: ReschedulingRecommendation[] = [];

  logger.info({
    appointments: appointments.length,
  }, 'Checking appointments for weather conditions');

  for (const appointment of appointments) {
    try {
      // Get weather forecast for appointment date
      const forecast = await getWeatherForecast(
        appointment.location.latitude,
        appointment.location.longitude,
        7
      );

      // Find forecast for appointment date
      const appointmentDateStr = appointment.scheduledDate
        .toISOString()
        .split('T')[0];

      const relevantForecast = forecast.find(
        (f) => f.date.toISOString().split('T')[0] === appointmentDateStr
      );

      if (!relevantForecast) {
        continue; // No forecast data available
      }

      // Get hourly forecast for appointment time
      const appointmentHour = appointment.scheduledDate.getHours();
      const hourlyForecast = relevantForecast.hourly.find(
        (h) => h.time.getHours() === appointmentHour
      );

      const weatherCondition = hourlyForecast?.condition || relevantForecast.condition;

      // Check if weather is safe
      const safetyCheck = isWeatherSafeForAppointment(
        weatherCondition,
        appointment.serviceType
      );

      if (!safetyCheck.safe) {
        // Check for weather alerts
        const alerts = await getWeatherAlerts(
          appointment.location.latitude,
          appointment.location.longitude
        );

        // Find alternative dates with better weather
        const alternatives: Date[] = [];

        for (const futureForecast of forecast) {
          if (futureForecast.date > appointment.scheduledDate) {
            const futureCheck = isWeatherSafeForAppointment(
              futureForecast.condition,
              appointment.serviceType
            );

            if (futureCheck.safe && alternatives.length < 3) {
              alternatives.push(futureForecast.date);
            }
          }
        }

        // Determine if should auto-reschedule
        const autoReschedule =
          safetyCheck.severity === 'critical' ||
          (safetyCheck.severity === 'high' && appointment.priority !== 'emergency');

        recommendations.push({
          appointmentId: appointment.id,
          reason: safetyCheck.reason || 'Unsafe weather conditions',
          severity: safetyCheck.severity as any,
          weatherCondition,
          suggestedAlternatives: alternatives,
          autoReschedule,
        });

        logger.warn({
          appointmentId: appointment.id,
          date: appointment.scheduledDate,
          reason: safetyCheck.reason,
          severity: safetyCheck.severity,
        }, 'Unsafe weather conditions detected for appointment');
      }
    } catch (error) {
      logger.error(`Failed to check weather for appointment ${appointment.id}`, {
        error,
      });
    }
  }

  logger.info({
    total: appointments.length,
    recommendations: recommendations.length,
    autoReschedule: recommendations.filter((r) => r.autoReschedule).length,
  }, 'Weather check complete');

  return recommendations;
}

/**
 * Get optimal appointment time considering weather
 */
export async function getOptimalAppointmentTime(
  location: { latitude: number; longitude: number },
  preferredDate: Date,
  serviceType: string
): Promise<{ date: Date; weatherScore: number; condition: WeatherCondition }[]> {
  const forecast = await getWeatherForecast(location.latitude, location.longitude, 7);

  const options: Array<{
    date: Date;
    weatherScore: number;
    condition: WeatherCondition;
  }> = [];

  for (const day of forecast) {
    for (const hour of day.hourly) {
      // Only consider business hours (8 AM - 6 PM)
      const hourOfDay = hour.time.getHours();
      if (hourOfDay < 8 || hourOfDay > 18) {
        continue;
      }

      const safetyCheck = isWeatherSafeForAppointment(hour.condition, serviceType);

      // Calculate weather score (0-100)
      let score = safetyCheck.safe ? 100 : 0;

      // Adjust score based on conditions
      if (safetyCheck.safe) {
        // Prefer mild temperatures (60-75°F)
        const tempScore = Math.max(
          0,
          100 - Math.abs(hour.condition.temperature - 67.5) * 2
        );

        // Prefer lower wind speeds
        const windScore = Math.max(0, 100 - hour.condition.windSpeed * 2);

        // Prefer good visibility
        const visibilityScore = Math.min(100, (hour.condition.visibility / 10000) * 100);

        score = (tempScore + windScore + visibilityScore) / 3;
      }

      options.push({
        date: hour.time,
        weatherScore: Math.round(score),
        condition: hour.condition,
      });
    }
  }

  // Sort by weather score (best first)
  return options.sort((a, b) => b.weatherScore - a.weatherScore);
}

/**
 * Send weather alert notifications
 */
export async function sendWeatherAlertNotifications(
  recommendations: ReschedulingRecommendation[]
): Promise<void> {
  for (const recommendation of recommendations) {
    // In a real implementation, this would send notifications via:
    // - SMS (Twilio)
    // - Email (Resend)
    // - Push notifications
    // - In-app notifications

    logger.info({
      appointmentId: recommendation.appointmentId,
      severity: recommendation.severity,
      autoReschedule: recommendation.autoReschedule,
    }, 'Weather alert notification sent');

    // TODO: Implement actual notification sending
    // await sendSMS(customer.phone, `Weather alert: ${recommendation.reason}`);
    // await sendEmail(customer.email, 'Weather Alert', emailTemplate);
  }
}

export default {
  getCurrentWeather,
  getWeatherForecast,
  getWeatherAlerts,
  isWeatherSafeForAppointment,
  checkAppointmentsForWeather,
  getOptimalAppointmentTime,
  sendWeatherAlertNotifications,
};
