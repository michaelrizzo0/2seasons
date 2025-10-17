/**
 * POST /api/employee/routes/optimize
 * Calculate optimal route for technician visits
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { optimizeRoute, type Waypoint } from '@/lib/route-optimizer';
import { logger } from '@/lib/logger';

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
      .select('id')
      .eq('auth_user_id', user.id)
      .single();

    if (!employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }

    const body = await request.json();

    const {
      route_id,
      origin,
      destination,
      waypoints,
      profile = 'driving-traffic',
    } = body;

    // Validate input
    if (!origin || !waypoints || waypoints.length === 0) {
      return NextResponse.json(
        { error: 'Origin and waypoints are required' },
        { status: 400 }
      );
    }

    // Calculate optimal route
    const optimizedRoute = await optimizeRoute({
      origin,
      destination,
      waypoints,
      profile,
    });

    // If route_id provided, update the route in database
    if (route_id) {
      // Update route with optimization results
      const { error: updateError } = await supabase
        .from('optimized_routes')
        .update({
          total_distance_miles: optimizedRoute.total_distance_miles,
          total_duration_minutes: optimizedRoute.total_duration_minutes,
          route_geometry: optimizedRoute.route_geometry,
          status: 'optimized',
          optimization_algorithm: 'mapbox',
          optimization_params: { profile },
        })
        .eq('id', route_id)
        .eq('employee_id', employee.id);

      if (updateError) {
        return NextResponse.json(
          { error: `Failed to update route: ${updateError.message}` },
          { status: 500 }
        );
      }

      // Update waypoints with estimated times
      for (let i = 0; i < optimizedRoute.waypoints.length; i++) {
        const waypoint = optimizedRoute.waypoints[i];

        const { error: waypointError } = await supabase
          .from('route_waypoints')
          .update({
            sequence_order: i + 1,
            estimated_duration_minutes: waypoint.estimated_duration_minutes,
          })
          .eq('id', waypoint.id)
          .eq('route_id', route_id);

        if (waypointError) {
          logger.error({ data: waypointError }, 'Failed to update waypoint');
        }
      }

      // Fetch updated route
      const { data: updatedRoute } = await supabase
        .from('optimized_routes')
        .select('*, route_waypoints(*)')
        .eq('id', route_id)
        .single();

      return NextResponse.json({
        success: true,
        route: updatedRoute,
        optimization: optimizedRoute,
      });
    }

    // Otherwise just return optimization results
    return NextResponse.json({
      success: true,
      optimization: optimizedRoute,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Route optimization error');
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
