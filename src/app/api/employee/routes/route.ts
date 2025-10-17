/**
 * GET /api/employee/routes - List all routes for authenticated employee
 * POST /api/employee/routes - Create new route
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get employee ID
    const { data: employee } = await supabase
      .from('employees')
      .select('id')
      .eq('auth_user_id', user.id)
      .single();

    if (!employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const date = searchParams.get('date');

    // Build query
    let query = supabase
      .from('routes_with_progress')
      .select('*')
      .eq('employee_id', employee.id)
      .order('date', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    if (date) {
      query = query.eq('date', date);
    }

    const { data: routes, error } = await query;

    if (error) {
      return NextResponse.json(
        { error: `Failed to fetch routes: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ routes });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Routes fetch error');
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get employee ID
    const { data: employee } = await supabase
      .from('employees')
      .select('id, address')
      .eq('auth_user_id', user.id)
      .single();

    if (!employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }

    const body = await request.json();

    const {
      name,
      date,
      origin_address,
      destination_address,
      booking_ids,
    } = body;

    // Validate required fields
    if (!name || !date) {
      return NextResponse.json(
        { error: 'Name and date are required' },
        { status: 400 }
      );
    }

    const origin = origin_address || employee.address;

    if (!origin) {
      return NextResponse.json(
        { error: 'Origin address is required' },
        { status: 400 }
      );
    }

    // Create route
    const { data: route, error: createError } = await supabase
      .from('optimized_routes')
      .insert({
        employee_id: employee.id,
        name,
        date,
        origin_address: origin,
        destination_address: destination_address || null,
        status: 'draft',
      })
      .select()
      .single();

    if (createError) {
      return NextResponse.json(
        { error: `Failed to create route: ${createError.message}` },
        { status: 500 }
      );
    }

    // If booking_ids provided, add waypoints from bookings
    if (booking_ids && booking_ids.length > 0) {
      const { data: bookings } = await supabase
        .from('bookings')
        .select('id, customer_id, service_address_id, addresses(full_address, latitude, longitude)')
        .in('id', booking_ids)
        .order('scheduled_start');

      if (bookings && bookings.length > 0) {
        const waypoints = bookings.map((booking: any, index: number) => ({
          route_id: route.id,
          booking_id: booking.id,
          customer_id: booking.customer_id,
          sequence_order: index + 1,
          address: booking.addresses?.full_address || '',
          lat: booking.addresses?.latitude || null,
          lng: booking.addresses?.longitude || null,
          status: 'pending',
        }));

        const { error: waypointsError } = await supabase
          .from('route_waypoints')
          .insert(waypoints);

        if (waypointsError) {
          logger.error({ data: waypointsError }, 'Failed to create waypoints');
        }

        // Update total waypoints
        await supabase
          .from('optimized_routes')
          .update({ total_waypoints: waypoints.length })
          .eq('id', route.id);
      }
    }

    // Fetch complete route with waypoints
    const { data: completeRoute } = await supabase
      .from('optimized_routes')
      .select('*, route_waypoints(*)')
      .eq('id', route.id)
      .single();

    return NextResponse.json({
      success: true,
      route: completeRoute,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Route creation error');
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
