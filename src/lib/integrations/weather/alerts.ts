// =====================================================
// WEATHER ALERTS MONITORING
// Track and respond to severe weather alerts
// =====================================================

import { createClient } from '@/lib/supabase/server';
import { getWeatherAlerts, getWeatherClient } from './client';
import { notifySystemAlert } from '../slack/notifications';
import { logger } from '@/lib/logger';

// Monitor weather alerts for service areas
export async function monitorWeatherAlerts(companyId: string) {
  const supabase = await createClient();

  // Get company service areas
  const { data: company } = await supabase
    .from('companies')
    .select('*')
    .eq('id', companyId)
    .single();

  if (!company) return;

  // Check weather for company location (you'd have multiple locations in production)
  const lat = company.latitude || 42.3601; // Boston default
  const lon = company.longitude || -71.0589;

  try {
    const alerts = await getWeatherAlerts(lat, lon);

    for (const alert of alerts) {
      // Check if we've already recorded this alert
      const { data: existing } = await supabase
        .from('integration_weather_alerts')
        .select('id')
        .eq('company_id', companyId)
        .eq('alert_id', alert.id)
        .single();

      if (!existing) {
        // Record new alert
        await supabase.from('integration_weather_alerts').insert({
          company_id: companyId,
          alert_id: alert.id,
          event_type: alert.event,
          severity: alert.severity,
          location_name: company.city || 'Service Area',
          location_lat: lat,
          location_lng: lon,
          headline: alert.headline,
          description: alert.description,
          instructions: alert.instructions,
          effective: alert.effective,
          expires: alert.expires,
        });

        // Send notification for severe alerts
        if (['severe', 'extreme'].includes(alert.severity)) {
          await notifyWeatherAlert(companyId, alert);
        }
      }
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error monitoring weather alerts');
  }
}

// Notify about weather alert
async function notifyWeatherAlert(companyId: string, alert: any) {
  const supabase = await createClient();

  // Get Slack connection
  const { data: connection } = await supabase
    .from('integration_connections')
    .select('*')
    .eq('provider', 'slack')
    .eq('company_id', companyId)
    .eq('status', 'active')
    .single();

  if (connection) {
    const channel = connection.connection_metadata.channel_id;

    await notifySystemAlert(companyId, channel, {
      severity: alert.severity === 'extreme' ? 'critical' : 'warning',
      title: `Weather Alert: ${alert.event}`,
      message: `${alert.description}\n\n${alert.instructions || ''}`,
    });
  }
}

// Get active alerts for company
export async function getActiveAlerts(companyId: string) {
  const supabase = await createClient();

  const { data: alerts } = await supabase
    .from('integration_weather_alerts')
    .select('*')
    .eq('company_id', companyId)
    .gte('expires', new Date().toISOString())
    .order('severity', { ascending: false })
    .order('effective', { ascending: false });

  return alerts || [];
}

// Acknowledge alert
export async function acknowledgeAlert(alertId: string, userId: string) {
  const supabase = await createClient();

  await supabase
    .from('integration_weather_alerts')
    .update({
      acknowledged: true,
      acknowledged_by: userId,
      acknowledged_at: new Date().toISOString(),
    })
    .eq('id', alertId);
}

// Check for emergency conditions at location
export async function checkLocationEmergency(lat: number, lon: number) {
  const client = getWeatherClient();
  return client.checkEmergencyConditions(lat, lon);
}
