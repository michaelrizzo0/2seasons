/**
 * Route Optimization System
 * Implements Traveling Salesman Problem (TSP) solution for efficient technician routing
 * Uses nearest neighbor heuristic with 2-opt optimization
 */

import { logger } from '@/lib/logger';

export interface Location {
  id: string;
  address: string;
  latitude: number;
  longitude: number;
  serviceTime: number; // Minutes required for service
  priority: number; // 1 (low) to 5 (high)
  timeWindow?: {
    start: Date;
    end: Date;
  };
}

export interface Route {
  technicianId: string;
  locations: Location[];
  totalDistance: number; // Miles
  totalTime: number; // Minutes
  startLocation: Location;
  endLocation: Location;
  estimatedStart: Date;
  estimatedEnd: Date;
}

export interface RouteOptimizationResult {
  routes: Route[];
  totalDistance: number;
  totalTime: number;
  optimizationScore: number; // 0-100
  unassignedLocations: Location[];
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3959; // Earth's radius in miles

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return distance;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Calculate travel time between two locations
 * Assumes average speed of 30 mph in city
 */
export function calculateTravelTime(distance: number): number {
  const averageSpeed = 30; // mph
  const timeInHours = distance / averageSpeed;
  return Math.ceil(timeInHours * 60); // Convert to minutes
}

/**
 * Nearest Neighbor TSP Heuristic
 * Greedy algorithm that picks closest unvisited location
 */
function nearestNeighborTSP(
  locations: Location[],
  startLocation: Location
): Location[] {
  if (locations.length === 0) return [];

  const unvisited = [...locations];
  const route: Location[] = [];
  let current = startLocation;

  while (unvisited.length > 0) {
    // Find nearest unvisited location
    let nearestIndex = 0;
    let minDistance = Infinity;

    for (let i = 0; i < unvisited.length; i++) {
      const distance = calculateDistance(
        current.latitude,
        current.longitude,
        unvisited[i].latitude,
        unvisited[i].longitude
      );

      // Factor in priority (high priority locations preferred even if slightly farther)
      const weightedDistance = distance / Math.pow(unvisited[i].priority, 0.5);

      if (weightedDistance < minDistance) {
        minDistance = weightedDistance;
        nearestIndex = i;
      }
    }

    // Add nearest location to route
    const nearest = unvisited.splice(nearestIndex, 1)[0];
    route.push(nearest);
    current = nearest;
  }

  return route;
}

/**
 * 2-Opt Optimization
 * Improves TSP solution by eliminating route crossings
 */
function twoOptOptimization(route: Location[]): Location[] {
  if (route.length < 4) return route;

  let improved = true;
  let optimizedRoute = [...route];

  while (improved) {
    improved = false;

    for (let i = 0; i < optimizedRoute.length - 2; i++) {
      for (let j = i + 2; j < optimizedRoute.length; j++) {
        // Calculate current distance
        const currentDist =
          calculateDistance(
            optimizedRoute[i].latitude,
            optimizedRoute[i].longitude,
            optimizedRoute[i + 1].latitude,
            optimizedRoute[i + 1].longitude
          ) +
          calculateDistance(
            optimizedRoute[j].latitude,
            optimizedRoute[j].longitude,
            optimizedRoute[j === optimizedRoute.length - 1 ? j : j + 1]
              ?.latitude || optimizedRoute[j].latitude,
            optimizedRoute[j === optimizedRoute.length - 1 ? j : j + 1]
              ?.longitude || optimizedRoute[j].longitude
          );

        // Calculate distance if we reverse segment
        const newDist =
          calculateDistance(
            optimizedRoute[i].latitude,
            optimizedRoute[i].longitude,
            optimizedRoute[j].latitude,
            optimizedRoute[j].longitude
          ) +
          calculateDistance(
            optimizedRoute[i + 1].latitude,
            optimizedRoute[i + 1].longitude,
            optimizedRoute[j === optimizedRoute.length - 1 ? j : j + 1]
              ?.latitude || optimizedRoute[j].latitude,
            optimizedRoute[j === optimizedRoute.length - 1 ? j : j + 1]
              ?.longitude || optimizedRoute[j].longitude
          );

        if (newDist < currentDist) {
          // Reverse segment between i+1 and j
          const newRoute = [
            ...optimizedRoute.slice(0, i + 1),
            ...optimizedRoute.slice(i + 1, j + 1).reverse(),
            ...optimizedRoute.slice(j + 1),
          ];
          optimizedRoute = newRoute;
          improved = true;
        }
      }
    }
  }

  return optimizedRoute;
}

/**
 * Check if location can be visited within time window
 */
function isWithinTimeWindow(
  location: Location,
  arrivalTime: Date
): boolean {
  if (!location.timeWindow) return true;

  return (
    arrivalTime >= location.timeWindow.start &&
    arrivalTime <= location.timeWindow.end
  );
}

/**
 * Calculate route metrics
 */
function calculateRouteMetrics(
  route: Location[],
  startLocation: Location,
  startTime: Date
): {
  totalDistance: number;
  totalTime: number;
  estimatedEnd: Date;
  violations: number;
} {
  let totalDistance = 0;
  let totalTime = 0;
  let violations = 0;
  let currentTime = new Date(startTime);

  let prevLocation = startLocation;

  for (const location of route) {
    // Calculate distance and travel time
    const distance = calculateDistance(
      prevLocation.latitude,
      prevLocation.longitude,
      location.latitude,
      location.longitude
    );

    const travelTime = calculateTravelTime(distance);

    totalDistance += distance;
    totalTime += travelTime;

    // Update current time
    currentTime = new Date(currentTime.getTime() + travelTime * 60000);

    // Check time window violation
    if (!isWithinTimeWindow(location, currentTime)) {
      violations++;
    }

    // Add service time
    totalTime += location.serviceTime;
    currentTime = new Date(
      currentTime.getTime() + location.serviceTime * 60000
    );

    prevLocation = location;
  }

  return {
    totalDistance: Math.round(totalDistance * 10) / 10,
    totalTime,
    estimatedEnd: currentTime,
    violations,
  };
}

/**
 * Optimize routes for multiple technicians
 */
export async function optimizeRoutes(
  technicians: Array<{
    id: string;
    startLocation: Location;
    endLocation: Location;
    shiftStart: Date;
    shiftEnd: Date;
    maxLocations: number;
  }>,
  locations: Location[]
): Promise<RouteOptimizationResult> {
  logger.info({
    technicians: technicians.length,
    locations: locations.length,
  }, 'Starting route optimization');

  const routes: Route[] = [];
  const unassignedLocations: Location[] = [];

  // Sort locations by priority (high to low)
  const sortedLocations = [...locations].sort(
    (a, b) => b.priority - a.priority
  );

  const remainingLocations = [...sortedLocations];

  // Assign locations to technicians
  for (const tech of technicians) {
    // Get locations for this technician (greedy assignment)
    const techLocations: Location[] = [];

    // Use nearest neighbor with capacity constraint
    let currentLocation = tech.startLocation;
    let currentTime = new Date(tech.shiftStart);

    while (
      techLocations.length < tech.maxLocations &&
      remainingLocations.length > 0
    ) {
      // Find nearest location that fits in time window
      let bestIndex = -1;
      let bestScore = Infinity;

      for (let i = 0; i < remainingLocations.length; i++) {
        const loc = remainingLocations[i];

        // Calculate distance
        const distance = calculateDistance(
          currentLocation.latitude,
          currentLocation.longitude,
          loc.latitude,
          loc.longitude
        );

        const travelTime = calculateTravelTime(distance);

        // Estimate arrival time
        const arrivalTime = new Date(
          currentTime.getTime() + travelTime * 60000
        );

        // Check if technician can complete this job before shift end
        const completionTime = new Date(
          arrivalTime.getTime() + loc.serviceTime * 60000
        );

        if (completionTime > tech.shiftEnd) {
          continue; // Skip if can't complete
        }

        // Calculate score (distance weighted by priority)
        const score = distance / Math.pow(loc.priority, 0.5);

        // Prefer locations within time window
        const timeWindowBonus = isWithinTimeWindow(loc, arrivalTime)
          ? 0
          : 100;

        const finalScore = score + timeWindowBonus;

        if (finalScore < bestScore) {
          bestScore = finalScore;
          bestIndex = i;
        }
      }

      if (bestIndex === -1) {
        break; // No more feasible locations
      }

      // Assign location to technician
      const assignedLocation = remainingLocations.splice(bestIndex, 1)[0];
      techLocations.push(assignedLocation);

      // Update current location and time
      const distance = calculateDistance(
        currentLocation.latitude,
        currentLocation.longitude,
        assignedLocation.latitude,
        assignedLocation.longitude
      );

      const travelTime = calculateTravelTime(distance);
      currentTime = new Date(
        currentTime.getTime() +
          travelTime * 60000 +
          assignedLocation.serviceTime * 60000
      );

      currentLocation = assignedLocation;
    }

    // Optimize route with 2-opt
    const optimizedRoute = twoOptOptimization(techLocations);

    // Calculate route metrics
    const metrics = calculateRouteMetrics(
      optimizedRoute,
      tech.startLocation,
      tech.shiftStart
    );

    routes.push({
      technicianId: tech.id,
      locations: optimizedRoute,
      totalDistance: metrics.totalDistance,
      totalTime: metrics.totalTime,
      startLocation: tech.startLocation,
      endLocation: tech.endLocation,
      estimatedStart: tech.shiftStart,
      estimatedEnd: metrics.estimatedEnd,
    });

    logger.info(`Route optimized for technician ${tech.id}`, {
      locations: optimizedRoute.length,
      distance: metrics.totalDistance,
      time: metrics.totalTime,
      violations: metrics.violations,
    });
  }

  // Remaining locations are unassigned
  unassignedLocations.push(...remainingLocations);

  // Calculate total metrics
  const totalDistance = routes.reduce(
    (sum, route) => sum + route.totalDistance,
    0
  );
  const totalTime = routes.reduce((sum, route) => sum + route.totalTime, 0);

  // Calculate optimization score (0-100)
  const assignedPercentage =
    (locations.length - unassignedLocations.length) / locations.length;
  const averageDistance =
    totalDistance / Math.max(routes.filter((r) => r.locations.length > 0).length, 1);
  const distanceScore = Math.max(0, 100 - averageDistance * 2); // Penalty for long routes
  const optimizationScore = Math.round(
    assignedPercentage * 70 + distanceScore * 0.3
  );

  logger.info({
    totalRoutes: routes.length,
    assignedLocations: locations.length - unassignedLocations.length,
    unassignedLocations: unassignedLocations.length,
    totalDistance,
    totalTime,
    optimizationScore,
  }, 'Route optimization complete');

  return {
    routes,
    totalDistance: Math.round(totalDistance * 10) / 10,
    totalTime,
    optimizationScore,
    unassignedLocations,
  };
}

/**
 * Get turn-by-turn directions using Google Maps API
 */
export async function getDirections(
  origin: Location,
  destination: Location,
  waypoints?: Location[]
): Promise<any> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    logger.warn('Google Maps API key not configured');
    return null;
  }

  try {
    const waypointsParam = waypoints
      ? waypoints
          .map((wp) => `${wp.latitude},${wp.longitude}`)
          .join('|')
      : '';

    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.latitude},${origin.longitude}&destination=${destination.latitude},${destination.longitude}${
      waypointsParam ? `&waypoints=${waypointsParam}` : ''
    }&key=${apiKey}&departure_time=now&traffic_model=best_guess`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK') {
      return {
        distance: data.routes[0].legs[0].distance.value / 1609.34, // Convert meters to miles
        duration: data.routes[0].legs[0].duration_in_traffic?.value || data.routes[0].legs[0].duration.value, // Seconds
        steps: data.routes[0].legs[0].steps,
        polyline: data.routes[0].overview_polyline.points,
      };
    }

    logger.error({ status: data.status }, 'Google Maps API error');
    return null;
  } catch (error) {
    logger.error({ error }, 'Failed to get directions');
    return null;
  }
}

/**
 * Calculate estimated arrival times with traffic
 */
export async function calculateArrivalTimesWithTraffic(
  route: Route
): Promise<
  Array<{
    location: Location;
    estimatedArrival: Date;
    estimatedDeparture: Date;
    trafficDelay: number; // Minutes
  }>
> {
  const arrivals: Array<{
    location: Location;
    estimatedArrival: Date;
    estimatedDeparture: Date;
    trafficDelay: number;
  }> = [];

  let currentTime = new Date(route.estimatedStart);
  let prevLocation = route.startLocation;

  for (const location of route.locations) {
    // Get real-time traffic data
    const directions = await getDirections(prevLocation, location);

    let travelTime: number;
    let trafficDelay = 0;

    if (directions) {
      travelTime = Math.ceil(directions.duration / 60); // Convert to minutes
      const baseTime = calculateTravelTime(directions.distance);
      trafficDelay = Math.max(0, travelTime - baseTime);
    } else {
      // Fall back to distance-based calculation
      const distance = calculateDistance(
        prevLocation.latitude,
        prevLocation.longitude,
        location.latitude,
        location.longitude
      );
      travelTime = calculateTravelTime(distance);
    }

    // Calculate arrival time
    const arrivalTime = new Date(
      currentTime.getTime() + travelTime * 60000
    );

    // Calculate departure time (arrival + service time)
    const departureTime = new Date(
      arrivalTime.getTime() + location.serviceTime * 60000
    );

    arrivals.push({
      location,
      estimatedArrival: arrivalTime,
      estimatedDeparture: departureTime,
      trafficDelay,
    });

    currentTime = departureTime;
    prevLocation = location;
  }

  return arrivals;
}

export default {
  optimizeRoutes,
  calculateDistance,
  calculateTravelTime,
  getDirections,
  calculateArrivalTimesWithTraffic,
};
