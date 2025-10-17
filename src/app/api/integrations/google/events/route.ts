import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { logger } from '@/lib/logger';

/**
 * GET /api/integrations/google/events
 * Lists synced events and their mappings
 * Query params:
 * - limit: number of results (default 50)
 * - offset: pagination offset
 * - status: filter by sync_status
 * - startDate: filter events from this date
 * - endDate: filter events to this date
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const searchParams = request.nextUrl.searchParams;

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

    // Get employee's Google Calendar connection
    const { data: connection, error: connectionError } = await supabase
      .from('google_calendar_connections')
      .select('id, google_email, google_calendar_id, sync_enabled')
      .eq('employee_id', session.user.id)
      .single();

    if (connectionError || !connection) {
      return NextResponse.json(
        {
          error: 'Google Calendar not connected',
          message: 'Please connect your Google Calendar first',
        },
        { status: 404 }
      );
    }

    // Parse query parameters
    const limit = Math.min(
      parseInt(searchParams.get('limit') || '50', 10),
      100
    );
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    const statusFilter = searchParams.get('status');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Build query for event mappings with booking details
    let query = supabase
      .from('calendar_event_mappings')
      .select(
        `
        id,
        booking_id,
        google_event_id,
        google_calendar_id,
        last_synced_at,
        sync_status,
        last_modified_source,
        booking_snapshot,
        google_snapshot,
        created_at,
        updated_at,
        bookings (
          id,
          preferred_date,
          status,
          notes,
          service_id,
          client_id,
          assigned_to,
          address_id,
          services (
            id,
            name,
            description,
            duration_hours
          ),
          clients (
            id,
            name,
            email,
            phone
          ),
          addresses (
            id,
            street,
            city,
            state,
            zip_code
          )
        )
      `
      )
      .eq('connection_id', connection.id);

    // Apply filters
    if (statusFilter) {
      query = query.eq('sync_status', statusFilter);
    }

    // For date filtering, we need to join with bookings
    if (startDate) {
      query = query.gte('bookings.preferred_date', startDate);
    }

    if (endDate) {
      query = query.lte('bookings.preferred_date', endDate);
    }

    // Apply pagination and ordering
    query = query
      .order('last_synced_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data: mappings, error: mappingsError, count } = await query;

    if (mappingsError) {
      logger.error({ data: mappingsError }, 'Error fetching event mappings');
      throw mappingsError;
    }

    // Get total count for pagination
    const { count: totalCount } = await supabase
      .from('calendar_event_mappings')
      .select('*', { count: 'exact', head: true })
      .eq('connection_id', connection.id);

    // Transform data for response
    const events = (mappings || []).map((mapping: any) => ({
      id: mapping.id,
      bookingId: mapping.booking_id,
      googleEventId: mapping.google_event_id,
      googleCalendarId: mapping.google_calendar_id,
      syncStatus: mapping.sync_status,
      lastSyncedAt: mapping.last_synced_at,
      lastModifiedSource: mapping.last_modified_source,
      createdAt: mapping.created_at,
      updatedAt: mapping.updated_at,
      booking: mapping.bookings
        ? {
            id: mapping.bookings.id,
            preferredDate: mapping.bookings.preferred_date,
            status: mapping.bookings.status,
            notes: mapping.bookings.notes,
            service: mapping.bookings.services,
            client: mapping.bookings.clients,
            address: mapping.bookings.addresses,
          }
        : null,
      bookingSnapshot: mapping.booking_snapshot,
      googleSnapshot: mapping.google_snapshot,
    }));

    // Get sync statistics
    const { data: stats } = await supabase
      .from('calendar_event_mappings')
      .select('sync_status')
      .eq('connection_id', connection.id);

    const syncStats = {
      total: stats?.length || 0,
      synced: stats?.filter((s) => s.sync_status === 'synced').length || 0,
      pending: stats?.filter((s) => s.sync_status === 'pending').length || 0,
      error: stats?.filter((s) => s.sync_status === 'error').length || 0,
      conflict: stats?.filter((s) => s.sync_status === 'conflict').length || 0,
    };

    return NextResponse.json({
      success: true,
      connection: {
        id: connection.id,
        googleEmail: connection.google_email,
        googleCalendarId: connection.google_calendar_id,
        syncEnabled: connection.sync_enabled,
      },
      events,
      pagination: {
        limit,
        offset,
        total: totalCount || 0,
        hasMore: (offset + limit) < (totalCount || 0),
      },
      stats: syncStats,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching synced events');

    return NextResponse.json(
      {
        error: 'Failed to fetch synced events',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/integrations/google/events?mapping_id={id}
 * Removes a specific event mapping (stops syncing a specific booking)
 */
export async function DELETE(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const searchParams = request.nextUrl.searchParams;
    const mappingId = searchParams.get('mapping_id');

    if (!mappingId) {
      return NextResponse.json(
        { error: 'mapping_id is required' },
        { status: 400 }
      );
    }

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

    // Get the mapping with connection verification
    const { data: mapping, error: mappingError } = await supabase
      .from('calendar_event_mappings')
      .select(
        `
        id,
        booking_id,
        google_event_id,
        connection_id,
        google_calendar_connections (
          employee_id,
          access_token,
          google_calendar_id
        )
      `
      )
      .eq('id', mappingId)
      .single();

    if (mappingError || !mapping) {
      return NextResponse.json(
        { error: 'Event mapping not found' },
        { status: 404 }
      );
    }

    // Verify ownership
    const connection = mapping.google_calendar_connections as any;
    if (connection.employee_id !== session.user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Delete the event from Google Calendar
    try {
      const deleteResponse = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${connection.google_calendar_id}/events/${mapping.google_event_id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${connection.access_token}`,
          },
        }
      );

      if (!deleteResponse.ok && deleteResponse.status !== 404) {
        const errorText = await deleteResponse.text();
        logger.error({ error: errorText }, 'Failed to delete Google Calendar event');
        // Continue anyway to remove mapping
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error deleting Google Calendar event');
      // Continue anyway to remove mapping
    }

    // Delete the mapping
    const { error: deleteError } = await supabase
      .from('calendar_event_mappings')
      .delete()
      .eq('id', mappingId);

    if (deleteError) {
      logger.error({ data: deleteError }, 'Error deleting mapping');
      throw deleteError;
    }

    // Log the action
    await supabase.from('audit_logs').insert({
      employee_id: session.user.id,
      action: 'google_calendar_event_unmapped',
      resource_type: 'integration',
      resource_id: mapping.booking_id,
      metadata: {
        mapping_id: mappingId,
        google_event_id: mapping.google_event_id,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Event mapping removed successfully',
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error removing event mapping');

    return NextResponse.json(
      {
        error: 'Failed to remove event mapping',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
