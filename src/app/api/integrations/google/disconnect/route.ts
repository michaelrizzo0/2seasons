import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { logger } from '@/lib/logger';

/**
 * DELETE /api/integrations/google/disconnect
 * Disconnects Google Calendar integration
 * - Revokes OAuth tokens with Google
 * - Optionally removes synced events from Google Calendar
 * - Deletes connection and mappings from database
 */
export async function DELETE(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });

    // Verify user is authenticated
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    // Parse request body for options
    const body = await request.json().catch(() => ({}));
    const removeEvents = body.removeEvents !== false; // Default to true

    // Get employee's Google Calendar connection
    const { data: connection, error: connectionError } = await supabase
      .from('google_calendar_connections')
      .select('*')
      .eq('employee_id', session.user.id)
      .single();

    if (connectionError || !connection) {
      return NextResponse.json(
        {
          error: 'Google Calendar not connected',
          message: 'No connection found to disconnect',
        },
        { status: 404 }
      );
    }

    const connectionId = connection.id;
    let deletedEventsCount = 0;
    const errors: string[] = [];

    // Remove events from Google Calendar if requested
    if (removeEvents) {
      try {
        // Get all event mappings
        const { data: mappings, error: mappingsError } = await supabase
          .from('calendar_event_mappings')
          .select('google_event_id, google_calendar_id')
          .eq('connection_id', connectionId);

        if (mappingsError) {
          logger.error({ data: mappingsError }, 'Error fetching event mappings');
          errors.push('Failed to fetch event mappings');
        } else if (mappings && mappings.length > 0) {
          // Delete events from Google Calendar
          for (const mapping of mappings) {
            try {
              const deleteResponse = await fetch(
                `https://www.googleapis.com/calendar/v3/calendars/${mapping.google_calendar_id}/events/${mapping.google_event_id}`,
                {
                  method: 'DELETE',
                  headers: {
                    Authorization: `Bearer ${connection.access_token}`,
                  },
                }
              );

              if (deleteResponse.ok || deleteResponse.status === 404) {
                deletedEventsCount++;
              } else {
                const errorText = await deleteResponse.text();
                logger.error({ error: errorText }, `Failed to delete event ${mapping.google_event_id}`);
                errors.push(
                  `Failed to delete event ${mapping.google_event_id}`
                );
              }
            } catch (error) {
              logger.error({ error: error.message || error, stack: error.stack }, 'Error deleting event ${mapping.google_event_id}');
              errors.push(
                `Error deleting event ${mapping.google_event_id}: ${
                  error instanceof Error ? error.message : 'Unknown error'
                }`
              );
            }
          }
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error removing events from Google Calendar');
        errors.push('Failed to remove events from Google Calendar');
      }
    }

    // Stop push notifications if configured
    if (connection.push_channel_id && connection.push_channel_resource_id) {
      try {
        const stopResponse = await fetch(
          'https://www.googleapis.com/calendar/v3/channels/stop',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${connection.access_token}`,
            },
            body: JSON.stringify({
              id: connection.push_channel_id,
              resourceId: connection.push_channel_resource_id,
            }),
          }
        );

        if (!stopResponse.ok) {
          const errorText = await stopResponse.text();
          logger.error({ error: errorText }, 'Failed to stop push notifications');
          errors.push('Failed to stop push notifications');
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error stopping push notifications');
        errors.push('Failed to stop push notifications');
      }
    }

    // Revoke OAuth token with Google
    try {
      const revokeResponse = await fetch(
        `https://oauth2.googleapis.com/revoke?token=${connection.access_token}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      if (!revokeResponse.ok) {
        const errorText = await revokeResponse.text();
        logger.error({ error: errorText }, 'Failed to revoke OAuth token');
        errors.push('Failed to revoke OAuth token');
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error revoking OAuth token');
      errors.push('Failed to revoke OAuth token');
    }

    // Delete event mappings (CASCADE will handle this, but explicit is better)
    const { error: mappingsDeleteError } = await supabase
      .from('calendar_event_mappings')
      .delete()
      .eq('connection_id', connectionId);

    if (mappingsDeleteError) {
      logger.error({ data: mappingsDeleteError }, 'Error deleting event mappings');
      errors.push('Failed to delete event mappings');
    }

    // Delete sync logs (CASCADE will handle this, but explicit is better)
    const { error: logsDeleteError } = await supabase
      .from('calendar_sync_log')
      .delete()
      .eq('connection_id', connectionId);

    if (logsDeleteError) {
      logger.error({ data: logsDeleteError }, 'Error deleting sync logs');
      errors.push('Failed to delete sync logs');
    }

    // Delete the connection
    const { error: connectionDeleteError } = await supabase
      .from('google_calendar_connections')
      .delete()
      .eq('id', connectionId);

    if (connectionDeleteError) {
      logger.error({ data: connectionDeleteError }, 'Error deleting connection');
      throw new Error('Failed to delete connection');
    }

    // Log the disconnection
    await supabase.from('audit_logs').insert({
      employee_id: session.user.id,
      action: 'google_calendar_disconnected',
      resource_type: 'integration',
      resource_id: connectionId,
      metadata: {
        google_email: connection.google_email,
        removed_events: removeEvents,
        deleted_events_count: deletedEventsCount,
        errors: errors.length > 0 ? errors : undefined,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Google Calendar disconnected successfully',
      details: {
        connectionId,
        googleEmail: connection.google_email,
        eventsRemoved: removeEvents,
        deletedEventsCount,
        errors: errors.length > 0 ? errors : undefined,
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error disconnecting Google Calendar');

    return NextResponse.json(
      {
        error: 'Failed to disconnect Google Calendar',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/integrations/google/disconnect/pause
 * Temporarily pauses sync without disconnecting
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });

    // Verify user is authenticated
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json().catch(() => ({}));
    const paused = body.paused !== false; // Default to true

    // Update connection sync status
    const { data: connection, error: updateError } = await supabase
      .from('google_calendar_connections')
      .update({
        sync_enabled: !paused,
      })
      .eq('employee_id', session.user.id)
      .select('id, google_email, sync_enabled')
      .single();

    if (updateError || !connection) {
      return NextResponse.json(
        {
          error: 'Failed to update sync status',
          message: updateError?.message || 'Connection not found',
        },
        { status: 404 }
      );
    }

    // Log the action
    await supabase.from('audit_logs').insert({
      employee_id: session.user.id,
      action: paused
        ? 'google_calendar_sync_paused'
        : 'google_calendar_sync_resumed',
      resource_type: 'integration',
      resource_id: connection.id,
      metadata: {
        google_email: connection.google_email,
      },
    });

    return NextResponse.json({
      success: true,
      message: paused
        ? 'Calendar sync paused'
        : 'Calendar sync resumed',
      connection: {
        id: connection.id,
        googleEmail: connection.google_email,
        syncEnabled: connection.sync_enabled,
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error updating sync status');

    return NextResponse.json(
      {
        error: 'Failed to update sync status',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
