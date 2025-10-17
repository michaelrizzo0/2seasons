// =====================================================
// GOOGLE CALENDAR SYNC ENGINE
// Bidirectional sync for booking appointments
// =====================================================

import { createClient } from '@/lib/supabase/server';
import type { GoogleCalendarEvent, SyncResult } from '../types';
import { API_CONFIGS } from '../config';
import { getConnection } from './auth';
import { logSyncStart, logSyncComplete, logError } from '../utils';

const GCAL_API = API_CONFIGS.googleCalendar;

class GoogleCalendarClient {
  constructor(private accessToken: string) {}

  private async request(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(`${GCAL_API.baseUrl}/${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(`Google Calendar API error: ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  async listEvents(calendarId: string, timeMin: string, timeMax: string) {
    return this.request(
      `calendars/${encodeURIComponent(calendarId)}/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime`
    );
  }

  async createEvent(calendarId: string, event: GoogleCalendarEvent) {
    return this.request(`calendars/${encodeURIComponent(calendarId)}/events`, {
      method: 'POST',
      body: JSON.stringify(event),
    });
  }

  async updateEvent(calendarId: string, eventId: string, event: GoogleCalendarEvent) {
    return this.request(
      `calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
      {
        method: 'PUT',
        body: JSON.stringify(event),
      }
    );
  }

  async deleteEvent(calendarId: string, eventId: string) {
    return this.request(
      `calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
      {
        method: 'DELETE',
      }
    );
  }
}

async function getCalendarClient(userId: string): Promise<GoogleCalendarClient> {
  const connection = await getConnection(userId);
  return new GoogleCalendarClient(connection.access_token!);
}

// Sync booking to Google Calendar
export async function syncBookingToCalendar(
  bookingId: string,
  userId: string
): Promise<void> {
  const supabase = await createClient();
  const connection = await getConnection(userId);
  const client = await getCalendarClient(userId);
  const calendarId = connection.connection_metadata.calendar_id;

  // Get booking
  const { data: booking } = await supabase
    .from('bookings')
    .select('*, customers(*), services(*)')
    .eq('id', bookingId)
    .single();

  if (!booking) throw new Error('Booking not found');

  // Check if already synced
  const { data: existing } = await supabase
    .from('integration_google_calendar_events')
    .select('*')
    .eq('connection_id', connection.id)
    .eq('booking_id', bookingId)
    .single();

  const event: GoogleCalendarEvent = {
    summary: `${booking.services?.name || 'Service'} - ${booking.customers?.name}`,
    description: booking.notes || '',
    location: booking.service_address || booking.customers?.address,
    start: {
      dateTime: new Date(booking.scheduled_start).toISOString(),
      timeZone: 'America/New_York',
    },
    end: {
      dateTime: new Date(booking.scheduled_end).toISOString(),
      timeZone: 'America/New_York',
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 60 },
        { method: 'popup', minutes: 30 },
      ],
    },
  };

  let response;

  if (existing) {
    response = await client.updateEvent(calendarId, existing.event_id, event);
  } else {
    response = await client.createEvent(calendarId, event);
  }

  // Store mapping
  await supabase.from('integration_google_calendar_events').upsert({
    connection_id: connection.id,
    booking_id: bookingId,
    calendar_id: calendarId,
    event_id: response.id,
    sync_status: 'synced',
    last_synced_at: new Date().toISOString(),
  });
}

// Sync all bookings for a user
export async function syncAllBookingsToCalendar(userId: string): Promise<SyncResult> {
  const supabase = await createClient();
  const connection = await getConnection(userId);

  const syncLogId = await logSyncStart(connection.id, {
    sync_type: 'manual',
    sync_direction: 'outbound',
    entity_type: 'booking',
  });

  let succeeded = 0;
  let failed = 0;

  try {
    // Get user's future bookings
    const { data: bookings } = await supabase
      .from('bookings')
      .select('id')
      .eq('technician_id', userId)
      .gte('scheduled_start', new Date().toISOString())
      .order('scheduled_start', { ascending: true });

    if (bookings) {
      for (const booking of bookings) {
        try {
          await syncBookingToCalendar(booking.id, userId);
          succeeded++;
        } catch (error) {
          failed++;
          await logError(connection.id, {
            error_type: 'sync_error',
            error_message: error instanceof Error ? error.message : 'Unknown error',
            operation: 'sync_booking_to_calendar',
            entity_type: 'booking',
            entity_id: booking.id,
          });
        }
      }
    }

    await logSyncComplete(syncLogId, {
      status: failed === 0 ? 'completed' : 'partial',
      records_processed: bookings?.length || 0,
      records_succeeded: succeeded,
      records_failed: failed,
    });

    return {
      success: failed === 0,
      sync_log_id: syncLogId,
      records_processed: bookings?.length || 0,
      records_succeeded: succeeded,
      records_failed: failed,
      records_skipped: 0,
    };
  } catch (error) {
    await logSyncComplete(syncLogId, {
      status: 'failed',
      error_details: {
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    });
    throw error;
  }
}

// Delete booking from calendar
export async function deleteBookingFromCalendar(
  bookingId: string,
  userId: string
): Promise<void> {
  const supabase = await createClient();
  const connection = await getConnection(userId);
  const client = await getCalendarClient(userId);

  const { data: existing } = await supabase
    .from('integration_google_calendar_events')
    .select('*')
    .eq('connection_id', connection.id)
    .eq('booking_id', bookingId)
    .single();

  if (existing) {
    await client.deleteEvent(existing.calendar_id, existing.event_id);

    await supabase
      .from('integration_google_calendar_events')
      .delete()
      .eq('id', existing.id);
  }
}
