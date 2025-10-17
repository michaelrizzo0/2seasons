'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, MapPin, Navigation } from 'lucide-react';

interface Waypoint {
  id: string;
  address: string;
  lat: number;
  lng: number;
  booking_id?: string;
}

interface RouteOptimizerProps {
  routeId?: string;
  waypoints: Waypoint[];
  origin: { address: string; lat: number; lng: number };
  destination?: { address: string; lat: number; lng: number };
  onOptimized?: (result: any) => void;
}

export function RouteOptimizer({
  routeId,
  waypoints,
  origin,
  destination,
  onOptimized,
}: RouteOptimizerProps) {
  const [optimizing, setOptimizing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleOptimize = async () => {
    try {
      setOptimizing(true);
      setError(null);

      const response = await fetch('/api/employee/routes/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          route_id: routeId,
          origin,
          destination,
          waypoints,
          profile: 'driving-traffic',
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to optimize route');
      }

      const data = await response.json();
      setResult(data);

      if (onOptimized) {
        onOptimized(data);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setOptimizing(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">Route Optimization</h3>
          <p className="text-sm text-muted-foreground">
            Calculate the most efficient route for your stops
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-start gap-2">
            <MapPin className="h-5 w-5 text-green-600 mt-0.5" />
            <div className="flex-1">
              <Label className="text-xs text-muted-foreground">Origin</Label>
              <p className="text-sm">{origin.address}</p>
            </div>
          </div>

          <div className="ml-7 border-l-2 border-dashed border-gray-300 pl-2 py-2">
            <p className="text-sm text-muted-foreground">
              {waypoints.length} stop{waypoints.length !== 1 ? 's' : ''}
            </p>
          </div>

          {destination && (
            <div className="flex items-start gap-2">
              <MapPin className="h-5 w-5 text-red-600 mt-0.5" />
              <div className="flex-1">
                <Label className="text-xs text-muted-foreground">Destination</Label>
                <p className="text-sm">{destination.address}</p>
              </div>
            </div>
          )}
        </div>

        {result && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
            <h4 className="font-medium text-sm">Optimized Route</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Total Distance</p>
                <p className="font-semibold">
                  {result.optimization.total_distance_miles.toFixed(1)} miles
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Estimated Time</p>
                <p className="font-semibold">
                  {Math.floor(result.optimization.total_duration_minutes / 60)}h{' '}
                  {result.optimization.total_duration_minutes % 60}m
                </p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <Button
          onClick={handleOptimize}
          disabled={optimizing || waypoints.length === 0}
          className="w-full"
        >
          {optimizing ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Optimizing...
            </>
          ) : (
            <>
              <Navigation className="h-4 w-4 mr-2" />
              Optimize Route
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}
