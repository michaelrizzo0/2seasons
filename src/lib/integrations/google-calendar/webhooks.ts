// =====================================================
// GOOGLE CALENDAR WEBHOOK HANDLING
// Push notifications for calendar events
// =====================================================

import { createClient } from '@/lib/supabase/server';
import crypto from 'crypto';
import { API_CONFIGS } from '../config';
import { getConnection } from './auth';
import { logger } from '@/lib/logger';

const GCAL_API = API_CONFIGS.googleCalendar;

// Watch for calendar changes
export async function watchCalendar(userId: string) {
  const connection = await getConnection(userId);
  const calendarId = connection.connection_metadata.calendar_id;
  const channelId = crypto.randomUUID();
  const expiration = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days

  const response = await fetch(
    `${GCAL_API.baseUrl}/calendars/${encodeURIComponent(calendarId)}/events/watch`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${connection.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id: channelId,
        type: 'web_hook',
        address: `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/google-calendar/webhook`,
        expiration: expiration.toString(),
      }),
    }
  );

  if (!response.ok) {
    throw new Error('Failed to watch calendar');
  }

  const data = await response.json();
  const supabase = await createClient();

  // Update connection with channel info
  await supabase
    .from('integration_google_calendar_events')
    .update({
      channel_id: channelId,
      resource_id: data.resourceId,
      expiration: new Date(expiration).toISOString(),
    })
    .eq('connection_id', connection.id);

  return data;
}

// Process webhook notification
export async function processCalendarWebhook(
  channelId: string,
  resourceId: string,
  resourceState: string
) {
  if (resourceState !== 'sync') {
    const supabase = await createClient();

    // Find connection by channel
    const { data: event } = await supabase
      .from('integration_google_calendar_events')
      .select('*, integration_connections(*)')
      .eq('channel_id', channelId)
      .single();

    if (event) {
      // Trigger sync
      if (process.env.NODE_ENV === 'development') { logger.debug('Calendar changed, triggering sync'); };
      // You would implement incremental sync here
    }
  }
}

// Stop watching calendar
export async function stopWatchingCalendar(userId: string) {
  const supabase = await createClient();
  const connection = await getConnection(userId);

  const { data: events } = await supabase
    .from('integration_google_calendar_events')
    .select('channel_id, resource_id')
    .eq('connection_id', connection.id)
    .not('channel_id', 'is', null);

  if (events && events.length > 0) {
    for (const event of events) {
      await fetch(`${GCAL_API.baseUrl}/channels/stop`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${connection.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: event.channel_id,
          resourceId: event.resource_id,
        }),
      });
    }
  }
}
