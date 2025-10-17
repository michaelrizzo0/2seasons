import { SupabaseClient } from '@supabase/supabase-js';
import { google } from 'googleapis';
import { logger } from '@/lib/logger';

interface TokenData {
  access_token: string;
  refresh_token: string;
  token_expiry: string;
}

interface SyncResult {
  syncLogId: string;
  status: 'success' | 'partial' | 'failed';
  eventsSynced: number;
  eventsCreated: number;
  eventsUpdated: number;
  eventsDeleted: number;
  errorsCount: number;
  durationMs: number;
  errors?: any[];
}

interface SyncOptions {
  direction?: 'bidirectional' | 'to_google' | 'from_google';
  triggeredBy?: string;
  startDate?: Date;
  endDate?: Date;
}

interface BookingData {
  id: string;
  title: string;
  start_time: string;
  end_time: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  address?: string;
  status: string;
  service?: string;
  notes?: string;
}

/**
 * Google Calendar Service
 * Handles OAuth token management, API interactions, and two-way sync logic
 */
export class GoogleCalendarService {
  private supabase: SupabaseClient;
  private clientId: string;
  private clientSecret: string;
  private redirectUri: string;

  constructor(supabase: SupabaseClient) {
    this.supabase = supabase;
    this.clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID || '';
    this.clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET || '';
    this.redirectUri = process.env.GOOGLE_CALENDAR_REDIRECT_URI || '';

    if (!this.clientId || !this.clientSecret || !this.redirectUri) {
      logger.warn('Google Calendar credentials not configured. Some features may not work.'
      );
    }
  }

  /**
   * Creates an authenticated OAuth2 client
   */
  private async getOAuth2Client(connectionId: string) {
    const { data: connection, error } = await this.supabase
      .from('google_calendar_connections')
      .select('access_token, refresh_token, token_expiry')
      .eq('id', connectionId)
      .single();

    if (error || !connection) {
      throw new Error('Connection not found');
    }

    const oauth2Client = new google.auth.OAuth2(
      this.clientId,
      this.clientSecret,
      this.redirectUri
    );

    oauth2Client.setCredentials({
      access_token: connection.access_token,
      refresh_token: connection.refresh_token,
    });

    // Check if token needs refresh
    const tokenExpiry = new Date(connection.token_expiry);
    const now = new Date();
    const bufferMinutes = 5;

    if (
      tokenExpiry.getTime() - now.getTime() <
      bufferMinutes * 60 * 1000
    ) {
      await this.refreshAccessToken(connectionId, connection.refresh_token);

      // Get updated tokens
      const { data: updatedConnection } = await this.supabase
        .from('google_calendar_connections')
        .select('access_token, refresh_token')
        .eq('id', connectionId)
        .single();

      if (updatedConnection) {
        oauth2Client.setCredentials({
          access_token: updatedConnection.access_token,
          refresh_token: updatedConnection.refresh_token,
        });
      }
    }

    return oauth2Client;
  }

  /**
   * Refreshes an expired access token
   */
  async refreshAccessToken(
    connectionId: string,
    refreshToken: string
  ): Promise<void> {
    try {
      const tokenResponse = await fetch(
        'https://oauth2.googleapis.com/token',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            client_id: this.clientId,
            client_secret: this.clientSecret,
            refresh_token: refreshToken,
            grant_type: 'refresh_token',
          }),
        }
      );

      if (!tokenResponse.ok) {
        const error = await tokenResponse.json();
        logger.error({ error: error.message || error, stack: error.stack }, 'Token refresh failed');

        // Mark connection as expired
        await this.supabase
          .from('google_calendar_connections')
          .update({
            connection_status: 'expired',
            last_error: error.error_description || 'Token refresh failed',
          })
          .eq('id', connectionId);

        throw new Error('Failed to refresh access token');
      }

      const tokens = await tokenResponse.json();
      const tokenExpiry = new Date(Date.now() + tokens.expires_in * 1000);

      // Update connection with new tokens
      await this.supabase
        .from('google_calendar_connections')
        .update({
          access_token: tokens.access_token,
          token_expiry: tokenExpiry.toISOString(),
          connection_status: 'active',
        })
        .eq('id', connectionId);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error refreshing access token');
      throw error;
    }
  }

  /**
   * Performs a sync operation
   */
  async performSync(
    connectionId: string,
    syncType: 'manual' | 'auto' | 'webhook' | 'initial',
    options: SyncOptions = {}
  ): Promise<SyncResult> {
    const startTime = Date.now();
    const errors: any[] = [];

    try {
      // Get connection details
      const { data: connection, error: connectionError } = await this.supabase
        .from('google_calendar_connections')
        .select('*')
        .eq('id', connectionId)
        .single();

      if (connectionError || !connection) {
        throw new Error('Connection not found');
      }

      const syncDirection = options.direction || connection.sync_direction;

      // Create sync log entry
      const { data: syncLog, error: syncLogError } = await this.supabase
        .from('calendar_sync_log')
        .insert({
          connection_id: connectionId,
          sync_type: syncType,
          sync_direction: syncDirection,
          status: 'started',
          triggered_by: options.triggeredBy,
        })
        .select('id')
        .single();

      if (syncLogError || !syncLog) {
        throw new Error('Failed to create sync log');
      }

      const syncLogId = syncLog.id;

      let eventsCreated = 0;
      let eventsUpdated = 0;
      let eventsDeleted = 0;

      // Sync bookings to Google Calendar
      if (
        syncDirection === 'bidirectional' ||
        syncDirection === 'to_google'
      ) {
        const toGoogleResult = await this.syncBookingsToGoogle(
          connectionId,
          connection,
          errors
        );
        eventsCreated += toGoogleResult.created;
        eventsUpdated += toGoogleResult.updated;
      }

      // Sync Google Calendar events to bookings
      if (
        syncDirection === 'bidirectional' ||
        syncDirection === 'from_google'
      ) {
        const fromGoogleResult = await this.syncGoogleToBookings(
          connectionId,
          connection,
          errors
        );
        eventsCreated += fromGoogleResult.created;
        eventsUpdated += fromGoogleResult.updated;
        eventsDeleted += fromGoogleResult.deleted;
      }

      const durationMs = Date.now() - startTime;
      const eventsSynced = eventsCreated + eventsUpdated + eventsDeleted;
      const status =
        errors.length === 0
          ? 'success'
          : eventsSynced > 0
          ? 'partial'
          : 'failed';

      // Update sync log
      await this.supabase
        .from('calendar_sync_log')
        .update({
          status,
          events_synced: eventsSynced,
          events_created: eventsCreated,
          events_updated: eventsUpdated,
          events_deleted: eventsDeleted,
          errors_count: errors.length,
          error_details: errors.length > 0 ? { errors } : null,
          duration_ms: durationMs,
          completed_at: new Date().toISOString(),
        })
        .eq('id', syncLogId);

      // Update connection
      await this.supabase
        .from('google_calendar_connections')
        .update({
          last_sync_at: new Date().toISOString(),
          last_sync_status: status,
          last_error: errors.length > 0 ? errors[0]?.message : null,
        })
        .eq('id', connectionId);

      return {
        syncLogId,
        status,
        eventsSynced,
        eventsCreated,
        eventsUpdated,
        eventsDeleted,
        errorsCount: errors.length,
        durationMs,
        errors: errors.length > 0 ? errors : undefined,
      };
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Sync error');

      const durationMs = Date.now() - startTime;

      return {
        syncLogId: '',
        status: 'failed',
        eventsSynced: 0,
        eventsCreated: 0,
        eventsUpdated: 0,
        eventsDeleted: 0,
        errorsCount: errors.length + 1,
        durationMs,
        errors: [
          ...errors,
          {
            message: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
          },
        ],
      };
    }
  }

  /**
   * Syncs bookings to Google Calendar
   */
  private async syncBookingsToGoogle(
    connectionId: string,
    connection: any,
    errors: any[]
  ): Promise<{ created: number; updated: number }> {
    let created = 0;
    let updated = 0;

    try {
      const oauth2Client = await this.getOAuth2Client(connectionId);
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

      // Get bookings that need syncing
      const { data: bookingsData, error: bookingsError } = await this.supabase
        .rpc('get_bookings_needing_sync', { p_connection_id: connectionId });

      if (bookingsError) {
        logger.error({ data: bookingsError }, 'Error fetching bookings');
        errors.push({
          message: 'Failed to fetch bookings',
          error: bookingsError,
        });
        return { created, updated };
      }

      for (const booking of bookingsData || []) {
        try {
          const bookingData = booking.booking_data as BookingData;
          const eventData = this.buildEventFromBooking(bookingData);

          if (booking.mapping_exists && booking.google_event_id) {
            // Update existing event
            await calendar.events.update({
              calendarId: connection.google_calendar_id,
              eventId: booking.google_event_id,
              requestBody: eventData,
            });

            // Update mapping
            await this.supabase
              .from('calendar_event_mappings')
              .update({
                last_synced_at: new Date().toISOString(),
                sync_status: 'synced',
                last_modified_source: 'booking',
                booking_snapshot: bookingData,
              })
              .eq('booking_id', booking.booking_id)
              .eq('connection_id', connectionId);

            updated++;
          } else {
            // Create new event
            const response = await calendar.events.insert({
              calendarId: connection.google_calendar_id,
              requestBody: eventData,
            });

            // Create mapping
            await this.supabase.from('calendar_event_mappings').insert({
              connection_id: connectionId,
              booking_id: booking.booking_id,
              google_event_id: response.data.id,
              google_calendar_id: connection.google_calendar_id,
              sync_status: 'synced',
              last_modified_source: 'booking',
              booking_snapshot: bookingData,
              google_snapshot: response.data,
            });

            created++;
          }
        } catch (error) {
          logger.error({ error: error.message || error, stack: error.stack }, 'Error syncing booking ${booking.booking_id}');
          errors.push({
            message: `Failed to sync booking ${booking.booking_id}`,
            error: error instanceof Error ? error.message : error,
          });

          // Mark mapping as error
          await this.supabase
            .from('calendar_event_mappings')
            .upsert({
              connection_id: connectionId,
              booking_id: booking.booking_id,
              google_event_id: booking.google_event_id || '',
              google_calendar_id: connection.google_calendar_id,
              sync_status: 'error',
              last_synced_at: new Date().toISOString(),
            });
        }
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error in syncBookingsToGoogle');
      errors.push({
        message: 'Failed to sync bookings to Google',
        error: error instanceof Error ? error.message : error,
      });
    }

    return { created, updated };
  }

  /**
   * Syncs Google Calendar events to bookings
   */
  private async syncGoogleToBookings(
    connectionId: string,
    connection: any,
    errors: any[]
  ): Promise<{ created: number; updated: number; deleted: number }> {
    let created = 0;
    let updated = 0;
    let deleted = 0;

    try {
      const oauth2Client = await this.getOAuth2Client(connectionId);
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

      // Calculate time range
      const now = new Date();
      const timeMin = new Date(
        now.getTime() - connection.sync_past_days * 24 * 60 * 60 * 1000
      );
      const timeMax = new Date(
        now.getTime() + connection.sync_future_days * 24 * 60 * 60 * 1000
      );

      // Get events from Google Calendar
      const response = await calendar.events.list({
        calendarId: connection.google_calendar_id,
        timeMin: timeMin.toISOString(),
        timeMax: timeMax.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
      });

      const googleEvents = response.data.items || [];

      // Get existing mappings
      const { data: existingMappings } = await this.supabase
        .from('calendar_event_mappings')
        .select('google_event_id, booking_id')
        .eq('connection_id', connectionId);

      const mappingsByEventId = new Map(
        existingMappings?.map((m) => [m.google_event_id, m]) || []
      );

      // Process events
      for (const event of googleEvents) {
        try {
          const mapping = mappingsByEventId.get(event.id || '');

          if (mapping) {
            // Event already mapped - check for updates
            // For now, we prioritize booking changes over Google changes
            // In a full implementation, we'd check timestamps and handle conflicts
            mappingsByEventId.delete(event.id || '');
          } else {
            // New event from Google - could create a booking
            // This is complex as it requires user approval
            // For now, we just log it
            if (process.env.NODE_ENV === 'development') { logger.debug({ data: event.summary }, 'New event from Google (not creating booking):'); };
          }
        } catch (error) {
          logger.error({ error: error.message || error, stack: error.stack }, 'Error processing event ${event.id}');
          errors.push({
            message: `Failed to process event ${event.id}`,
            error: error instanceof Error ? error.message : error,
          });
        }
      }

      // Check for deleted events
      for (const [eventId, mapping] of mappingsByEventId) {
        // Event exists in mapping but not in Google Calendar
        // Mark as deleted or handle accordingly
        await this.supabase
          .from('calendar_event_mappings')
          .update({
            sync_status: 'error',
            last_synced_at: new Date().toISOString(),
          })
          .eq('google_event_id', eventId)
          .eq('connection_id', connectionId);

        deleted++;
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error in syncGoogleToBookings');
      errors.push({
        message: 'Failed to sync Google events to bookings',
        error: error instanceof Error ? error.message : error,
      });
    }

    return { created, updated, deleted };
  }

  /**
   * Builds a Google Calendar event from booking data
   */
  private buildEventFromBooking(booking: BookingData): any {
    const startTime = new Date(booking.start_time);
    const endTime = new Date(booking.end_time);

    const description = [
      booking.service ? `Service: ${booking.service}` : '',
      booking.customer_name ? `Customer: ${booking.customer_name}` : '',
      booking.customer_phone ? `Phone: ${booking.customer_phone}` : '',
      booking.address ? `Address: ${booking.address}` : '',
      booking.notes ? `\nNotes: ${booking.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      summary: booking.title || 'Service Appointment',
      description,
      start: {
        dateTime: startTime.toISOString(),
        timeZone: 'America/New_York', // TODO: Make configurable
      },
      end: {
        dateTime: endTime.toISOString(),
        timeZone: 'America/New_York',
      },
      location: booking.address,
      attendees: booking.customer_email
        ? [{ email: booking.customer_email }]
        : undefined,
      reminders: {
        useDefault: true,
      },
      colorId: this.getColorForStatus(booking.status),
    };
  }

  /**
   * Gets Google Calendar color ID based on booking status
   */
  private getColorForStatus(status: string): string {
    const colorMap: Record<string, string> = {
      pending: '5', // Yellow
      confirmed: '9', // Blue
      scheduled: '9', // Blue
      in_progress: '11', // Red
      completed: '10', // Green
      cancelled: '8', // Gray
    };

    return colorMap[status] || '1'; // Default blue
  }

  /**
   * Sets up webhook for push notifications
   */
  async setupWebhook(
    connectionId: string,
    webhookUrl: string
  ): Promise<void> {
    try {
      const oauth2Client = await this.getOAuth2Client(connectionId);
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

      const { data: connection } = await this.supabase
        .from('google_calendar_connections')
        .select('google_calendar_id')
        .eq('id', connectionId)
        .single();

      if (!connection) {
        throw new Error('Connection not found');
      }

      const channelId = `calendar-sync-${connectionId}`;
      const expiration = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days

      const response = await calendar.events.watch({
        calendarId: connection.google_calendar_id,
        requestBody: {
          id: channelId,
          type: 'web_hook',
          address: webhookUrl,
          expiration: expiration.toString(),
        },
      });

      // Update connection with webhook info
      await this.supabase
        .from('google_calendar_connections')
        .update({
          push_channel_id: response.data.id,
          push_channel_resource_id: response.data.resourceId,
          push_channel_expiry: new Date(
            parseInt(response.data.expiration || '0')
          ).toISOString(),
        })
        .eq('id', connectionId);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error setting up webhook');
      throw error;
    }
  }

  /**
   * Handles incoming webhook notifications
   */
  async handleWebhook(
    channelId: string,
    resourceId: string
  ): Promise<void> {
    try {
      // Find connection by channel ID
      const { data: connection } = await this.supabase
        .from('google_calendar_connections')
        .select('id')
        .eq('push_channel_id', channelId)
        .eq('push_channel_resource_id', resourceId)
        .single();

      if (!connection) {
        logger.warn({ data: channelId }, 'Connection not found for webhook:');
        return;
      }

      // Trigger sync
      await this.performSync(connection.id, 'webhook');
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error handling webhook');
      throw error;
    }
  }
}

export default GoogleCalendarService;
