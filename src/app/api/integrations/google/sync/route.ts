import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { GoogleCalendarService } from '@/lib/google-calendar';
import { logger } from '@/lib/logger';

/**
 * POST /api/integrations/google/sync
 * Manually triggers a sync between bookings and Google Calendar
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

    // Verify user is an employee
    const { data: employee, error: employeeError } = await supabase
      .from('employees')
      .select('id, role, name')
      .eq('id', session.user.id)
      .single();

    if (employeeError || !employee) {
      return NextResponse.json(
        { error: 'Access denied - Employee account required' },
        { status: 403 }
      );
    }

    // Get employee's Google Calendar connection
    const { data: connection, error: connectionError } = await supabase
      .from('google_calendar_connections')
      .select('*')
      .eq('employee_id', employee.id)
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

    if (connection.connection_status !== 'active') {
      return NextResponse.json(
        {
          error: 'Connection inactive',
          message: `Calendar connection status: ${connection.connection_status}`,
        },
        { status: 400 }
      );
    }

    if (!connection.sync_enabled) {
      return NextResponse.json(
        {
          error: 'Sync disabled',
          message: 'Calendar sync is currently disabled',
        },
        { status: 400 }
      );
    }

    // Parse request body for sync options
    const body = await request.json().catch(() => ({}));
    const syncDirection = body.direction || connection.sync_direction;

    // Validate sync direction
    if (!['bidirectional', 'to_google', 'from_google'].includes(syncDirection)) {
      return NextResponse.json(
        { error: 'Invalid sync direction' },
        { status: 400 }
      );
    }

    // Initialize Google Calendar service
    const googleCalendarService = new GoogleCalendarService(supabase);

    // Check if a sync is already in progress
    const { data: recentSync } = await supabase
      .from('calendar_sync_log')
      .select('id, status, started_at')
      .eq('connection_id', connection.id)
      .eq('status', 'started')
      .gte('started_at', new Date(Date.now() - 5 * 60 * 1000).toISOString()) // Last 5 minutes
      .single();

    if (recentSync) {
      return NextResponse.json(
        {
          error: 'Sync in progress',
          message: 'A sync operation is already running',
          syncId: recentSync.id,
        },
        { status: 409 }
      );
    }

    // Perform the sync
    const syncResult = await googleCalendarService.performSync(
      connection.id,
      'manual',
      {
        direction: syncDirection,
        triggeredBy: employee.name || employee.id,
      }
    );

    // Log the sync attempt
    await supabase.from('audit_logs').insert({
      employee_id: employee.id,
      action: 'google_calendar_manual_sync',
      resource_type: 'integration',
      resource_id: connection.id,
      metadata: {
        sync_id: syncResult.syncLogId,
        direction: syncDirection,
        status: syncResult.status,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Sync completed',
      result: {
        syncId: syncResult.syncLogId,
        status: syncResult.status,
        eventsSynced: syncResult.eventsSynced,
        eventsCreated: syncResult.eventsCreated,
        eventsUpdated: syncResult.eventsUpdated,
        eventsDeleted: syncResult.eventsDeleted,
        errorsCount: syncResult.errorsCount,
        durationMs: syncResult.durationMs,
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Google Calendar sync error');

    return NextResponse.json(
      {
        error: 'Sync failed',
        message: error instanceof Error ? error.message : 'Unknown error',
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/integrations/google/sync
 * Gets the status of the most recent sync
 */
export async function GET(request: NextRequest) {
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

    // Get employee's Google Calendar connection
    const { data: connection, error: connectionError } = await supabase
      .from('google_calendar_connections')
      .select('id, last_sync_at, last_sync_status, last_error')
      .eq('employee_id', session.user.id)
      .single();

    if (connectionError || !connection) {
      return NextResponse.json(
        {
          error: 'Google Calendar not connected',
        },
        { status: 404 }
      );
    }

    // Get recent sync logs
    const { data: recentSyncs, error: syncError } = await supabase
      .from('calendar_sync_log')
      .select('*')
      .eq('connection_id', connection.id)
      .order('started_at', { ascending: false })
      .limit(10);

    if (syncError) {
      logger.error({ data: syncError }, 'Error fetching sync logs');
    }

    return NextResponse.json({
      connection: {
        id: connection.id,
        lastSyncAt: connection.last_sync_at,
        lastSyncStatus: connection.last_sync_status,
        lastError: connection.last_error,
      },
      recentSyncs: recentSyncs || [],
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching sync status');

    return NextResponse.json(
      {
        error: 'Failed to fetch sync status',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
