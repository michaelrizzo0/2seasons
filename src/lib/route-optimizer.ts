/**
 * Route Optimization Service
 * Uses Mapbox Directions API to calculate optimal routes
 */

import { createClient } from '@/lib/supabase/server';

export interface Waypoint {
  id: string;
  address: string;
  lat: number;
  lng: number;
  booking_id?: string;
  customer_id?: string;
  estimated_duration_minutes?: number;
}

export interface OptimizedRoute {
  waypoints: Waypoint[];
  total_distance_miles: number;
  total_duration_minutes: number;
  route_geometry: any; // GeoJSON LineString
}

export interface RouteOptimizationOptions {
  origin: { address: string; lat: number; lng: number };
  destination?: { address: string; lat: number; lng: number };
  waypoints: Waypoint[];
  profile?: 'driving-traffic' | 'driving' | 'walking' | 'cycling';
}

/**
 * Calculate optimal route using Mapbox Directions API
 */
export async function optimizeRoute(
  options: RouteOptimizationOptions
): Promise<OptimizedRoute> {
  const mapboxToken = process.env.MAPBOX_TOKEN;
  if (!mapboxToken) {
    throw new Error('MAPBOX_TOKEN not configured');
  }

  const profile = options.profile || 'driving-traffic';

  // Build coordinates string for Mapbox API
  // Format: lng,lat;lng,lat;...
  const coordinates: string[] = [];

  // Add origin
  coordinates.push(`${options.origin.lng},${options.origin.lat}`);

  // Add waypoints
  options.waypoints.forEach((wp) => {
    coordinates.push(`${wp.lng},${wp.lat}`);
  });

  // Add destination if provided, otherwise return to origin
  if (options.destination) {
    coordinates.push(`${options.destination.lng},${options.destination.lat}`);
  } else {
    coordinates.push(`${options.origin.lng},${options.origin.lat}`);
  }

  const coordinatesString = coordinates.join(';');

  // Call Mapbox Directions API
  const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordinatesString}?` +
    new URLSearchParams({
      access_token: mapboxToken,
      geometries: 'geojson',
      overview: 'full',
      steps: 'true',
      banner_instructions: 'true',
      voice_instructions: 'true',
    });

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Mapbox API error: ${error.message || response.statusText}`);
  }

  const data = await response.json();

  if (!data.routes || data.routes.length === 0) {
    throw new Error('No route found');
  }

  const route = data.routes[0];

  // Convert meters to miles
  const totalDistanceMiles = (route.distance / 1609.34);

  // Convert seconds to minutes
  const totalDurationMinutes = Math.ceil(route.duration / 60);

  // Calculate cumulative distances and durations for each waypoint
  const optimizedWaypoints: Waypoint[] = [];
  let cumulativeDistance = 0;
  let cumulativeDuration = 0;

  for (let i = 0; i < options.waypoints.length; i++) {
    const leg = route.legs[i];

    cumulativeDistance += leg.distance;
    cumulativeDuration += leg.duration;

    optimizedWaypoints.push({
      ...options.waypoints[i],
      estimated_duration_minutes: Math.ceil(leg.duration / 60),
    });
  }

  return {
    waypoints: optimizedWaypoints,
    total_distance_miles: parseFloat(totalDistanceMiles.toFixed(2)),
    total_duration_minutes: totalDurationMinutes,
    route_geometry: route.geometry,
  };
}

/**
 * Get distance between two coordinates using Mapbox Matrix API
 */
export async function getDistance(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): Promise<{ distance_miles: number; duration_minutes: number }> {
  const mapboxToken = process.env.MAPBOX_TOKEN;
  if (!mapboxToken) {
    throw new Error('MAPBOX_TOKEN not configured');
  }

  const coordinates = `${from.lng},${from.lat};${to.lng},${to.lat}`;

  const url = `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coordinates}?` +
    new URLSearchParams({
      access_token: mapboxToken,
    });

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Mapbox API error: ${error.message || response.statusText}`);
  }

  const data = await response.json();

  if (!data.routes || data.routes.length === 0) {
    throw new Error('No route found');
  }

  const route = data.routes[0];

  return {
    distance_miles: parseFloat((route.distance / 1609.34).toFixed(2)),
    duration_minutes: Math.ceil(route.duration / 60),
  };
}

/**
 * Create route from booking IDs
 */
export async function createRouteFromBookings(
  employeeId: string,
  bookingIds: string[],
  routeName: string,
  routeDate: string,
  originAddress?: string
) {
  const supabase = await createClient();

  // Get employee's default address if not provided
  let origin = originAddress;
  if (!origin) {
    const { data: employee } = await supabase
      .from('employees')
      .select('address')
      .eq('id', employeeId)
      .single();

    origin = employee?.address || '';
  }

  if (!origin) {
    throw new Error('Origin address is required');
  }

  // Call database function to create route
  const { data, error } = await supabase.rpc('create_route_from_bookings', {
    p_employee_id: employeeId,
    p_booking_ids: bookingIds,
    p_route_name: routeName,
    p_route_date: routeDate,
    p_origin_address: origin,
  });

  if (error) {
    throw new Error(`Failed to create route: ${error.message}`);
  }

  return data as string; // Returns route ID
}

/**
 * Get route progress
 */
export async function getRouteProgress(routeId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('get_route_progress', {
    p_route_id: routeId,
  });

  if (error) {
    throw new Error(`Failed to get route progress: ${error.message}`);
  }

  return data?.[0] || null;
}

/**
 * Complete waypoint
 */
export async function completeWaypoint(
  waypointId: string,
  completionNotes?: string
) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('complete_waypoint', {
    p_waypoint_id: waypointId,
    p_completion_notes: completionNotes,
  });

  if (error) {
    throw new Error(`Failed to complete waypoint: ${error.message}`);
  }

  return data;
}
