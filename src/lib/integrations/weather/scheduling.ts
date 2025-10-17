// =====================================================
// WEATHER-AWARE SCHEDULING
// Optimize scheduling based on weather conditions
// =====================================================

import { getWeatherForecast, getCurrentWeather } from './client';
import type { WeatherForecast } from '../types';

// Get optimal scheduling windows based on weather
export async function getOptimalSchedulingWindows(
  lat: number,
  lon: number,
  daysAhead: number = 7
): Promise<
  Array<{
    date: string;
    score: number;
    recommendation: string;
    conditions: string;
  }>
> {
  const forecast = await getWeatherForecast(lat, lon);

  return forecast.slice(0, daysAhead).map((day) => {
    let score = 100;
    let factors: string[] = [];

    // Temperature impact
    if (day.temp_max > 95 || day.temp_min < 25) {
      score -= 30;
      factors.push('extreme temperature');
    } else if (day.temp_max > 85 || day.temp_min < 32) {
      score -= 15;
      factors.push('challenging temperature');
    }

    // Precipitation impact
    if (day.precipitation_probability > 70) {
      score -= 25;
      factors.push('high precipitation chance');
    } else if (day.precipitation_probability > 40) {
      score -= 10;
      factors.push('moderate precipitation chance');
    }

    // Wind impact
    if (day.wind_speed > 25) {
      score -= 20;
      factors.push('high winds');
    } else if (day.wind_speed > 15) {
      score -= 10;
      factors.push('moderate winds');
    }

    // Generate recommendation
    let recommendation: string;
    if (score >= 80) {
      recommendation = 'Excellent - Ideal conditions for service calls';
    } else if (score >= 60) {
      recommendation = 'Good - Minor weather considerations';
    } else if (score >= 40) {
      recommendation = 'Fair - Plan for weather challenges';
    } else {
      recommendation = 'Poor - Reschedule if possible';
    }

    if (factors.length > 0) {
      recommendation += ` (${factors.join(', ')})`;
    }

    return {
      date: day.date,
      score,
      recommendation,
      conditions: day.conditions,
    };
  });
}

// Check if weather is suitable for outdoor work
export async function isWeatherSuitableForWork(
  lat: number,
  lon: number,
  serviceType: 'indoor' | 'outdoor' | 'mixed' = 'mixed'
): Promise<{
  suitable: boolean;
  reason?: string;
  conditions: any;
}> {
  const conditions = await getCurrentWeather(lat, lon);

  // Indoor work is always suitable
  if (serviceType === 'indoor') {
    return { suitable: true, conditions };
  }

  // Check various conditions
  if (conditions.temperature > 100) {
    return {
      suitable: false,
      reason: 'Extreme heat advisory - unsafe for outdoor work',
      conditions,
    };
  }

  if (conditions.temperature < 15) {
    return {
      suitable: false,
      reason: 'Extreme cold advisory - unsafe for outdoor work',
      conditions,
    };
  }

  if (conditions.wind_speed > 30) {
    return {
      suitable: false,
      reason: 'High wind advisory - unsafe for outdoor work',
      conditions,
    };
  }

  if (conditions.description.toLowerCase().includes('storm')) {
    return {
      suitable: false,
      reason: 'Storm conditions - unsafe for outdoor work',
      conditions,
    };
  }

  // Warnings for mixed work
  if (serviceType === 'mixed') {
    if (conditions.temperature > 90 || conditions.temperature < 25) {
      return {
        suitable: true,
        reason: 'Challenging temperature - take precautions',
        conditions,
      };
    }

    if (conditions.wind_speed > 20) {
      return {
        suitable: true,
        reason: 'High winds - take precautions',
        conditions,
      };
    }
  }

  return { suitable: true, conditions };
}

// Get weather-based service recommendations
export async function getServiceRecommendations(
  lat: number,
  lon: number
): Promise<string[]> {
  const conditions = await getCurrentWeather(lat, lon);
  const recommendations: string[] = [];

  // Temperature-based recommendations
  if (conditions.temperature > 90) {
    recommendations.push('High AC demand expected - prioritize AC service calls');
    recommendations.push('Recommend preventive maintenance to customers');
    recommendations.push('Stock up on AC parts and refrigerant');
  } else if (conditions.temperature < 32) {
    recommendations.push('High heating demand expected - prioritize heating calls');
    recommendations.push('Proactively check on vulnerable customers');
    recommendations.push('Stock up on heating system parts');
  }

  // Humidity recommendations
  if (conditions.humidity > 70) {
    recommendations.push('High humidity - promote dehumidifier services');
  }

  // Wind recommendations
  if (conditions.wind_speed > 20) {
    recommendations.push('High winds - check outdoor HVAC units for debris');
  }

  return recommendations;
}

// Predict emergency service demand
export async function predictEmergencyDemand(
  lat: number,
  lon: number
): Promise<{
  demand_level: 'low' | 'moderate' | 'high' | 'extreme';
  forecast: string;
  preparation_tips: string[];
}> {
  const forecast = await getWeatherForecast(lat, lon);
  const current = await getCurrentWeather(lat, lon);

  let demandLevel: 'low' | 'moderate' | 'high' | 'extreme' = 'low';
  const tips: string[] = [];

  // Check for extreme conditions in next 3 days
  const nearFuture = forecast.slice(0, 3);
  const maxTemp = Math.max(...nearFuture.map((d) => d.temp_max));
  const minTemp = Math.min(...nearFuture.map((d) => d.temp_min));

  if (maxTemp > 100 || minTemp < 10) {
    demandLevel = 'extreme';
    tips.push('All hands on deck - expect very high call volume');
    tips.push('Extend operating hours');
    tips.push('Prioritize emergency calls only');
  } else if (maxTemp > 95 || minTemp < 20) {
    demandLevel = 'high';
    tips.push('Expect increased call volume');
    tips.push('Add overtime shifts');
    tips.push('Stock critical parts');
  } else if (maxTemp > 90 || minTemp < 28) {
    demandLevel = 'moderate';
    tips.push('Slight increase in demand expected');
    tips.push('Ensure adequate staffing');
  } else {
    tips.push('Normal operations expected');
  }

  const forecastText = `Current: ${Math.round(current.temperature)}°F, Next 3 days: ${Math.round(minTemp)}°F - ${Math.round(maxTemp)}°F`;

  return {
    demand_level: demandLevel,
    forecast: forecastText,
    preparation_tips: tips,
  };
}
