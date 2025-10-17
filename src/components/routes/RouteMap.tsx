'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface Waypoint {
  id: string;
  address: string;
  lat: number;
  lng: number;
  sequence_order: number;
  status?: string;
}

interface RouteMapProps {
  origin: { address: string; lat: number; lng: number };
  destination?: { address: string; lat: number; lng: number };
  waypoints: Waypoint[];
  routeGeometry?: any; // GeoJSON LineString
  className?: string;
}

export function RouteMap({
  origin,
  destination,
  waypoints,
  routeGeometry,
  className = 'h-[600px]',
}: RouteMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    if (!mapContainer.current) return;

    // Initialize map
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [origin.lng, origin.lat],
      zoom: 11,
    });

    map.current.on('load', () => {
      setMapLoaded(true);
    });

    return () => {
      map.current?.remove();
    };
  }, [origin]);

  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear existing markers and layers
    const markers = document.querySelectorAll('.mapboxgl-marker');
    markers.forEach((marker) => marker.remove());

    if (map.current.getLayer('route')) {
      map.current.removeLayer('route');
    }
    if (map.current.getSource('route')) {
      map.current.removeSource('route');
    }

    // Add origin marker
    const originEl = document.createElement('div');
    originEl.className = 'w-8 h-8 bg-green-600 rounded-full border-4 border-white shadow-lg';
    new mapboxgl.Marker(originEl)
      .setLngLat([origin.lng, origin.lat])
      .setPopup(new mapboxgl.Popup().setHTML(`<strong>Origin</strong><br>${origin.address}`))
      .addTo(map.current);

    // Add waypoint markers
    waypoints.forEach((waypoint) => {
      const el = document.createElement('div');
      el.className = 'flex items-center justify-center w-8 h-8 bg-blue-600 rounded-full border-4 border-white shadow-lg text-white text-xs font-bold';
      el.textContent = waypoint.sequence_order.toString();

      const statusColor =
        waypoint.status === 'completed'
          ? 'bg-green-600'
          : waypoint.status === 'in_progress'
          ? 'bg-yellow-600'
          : 'bg-blue-600';

      el.className = `flex items-center justify-center w-8 h-8 ${statusColor} rounded-full border-4 border-white shadow-lg text-white text-xs font-bold`;

      new mapboxgl.Marker(el)
        .setLngLat([waypoint.lng, waypoint.lat])
        .setPopup(
          new mapboxgl.Popup().setHTML(`
            <strong>Stop ${waypoint.sequence_order}</strong><br>
            ${waypoint.address}<br>
            <span class="text-sm text-gray-600">${waypoint.status || 'pending'}</span>
          `)
        )
        .addTo(map.current!);
    });

    // Add destination marker if provided
    if (destination) {
      const destEl = document.createElement('div');
      destEl.className = 'w-8 h-8 bg-red-600 rounded-full border-4 border-white shadow-lg';
      new mapboxgl.Marker(destEl)
        .setLngLat([destination.lng, destination.lat])
        .setPopup(
          new mapboxgl.Popup().setHTML(`<strong>Destination</strong><br>${destination.address}`)
        )
        .addTo(map.current);
    }

    // Add route line if geometry provided
    if (routeGeometry) {
      map.current.addSource('route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: routeGeometry,
        },
      });

      map.current.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#3b82f6',
          'line-width': 4,
          'line-opacity': 0.75,
        },
      });
    }

    // Fit map to show all markers
    const bounds = new mapboxgl.LngLatBounds();
    bounds.extend([origin.lng, origin.lat]);
    waypoints.forEach((wp) => bounds.extend([wp.lng, wp.lat]));
    if (destination) bounds.extend([destination.lng, destination.lat]);

    map.current.fitBounds(bounds, {
      padding: 50,
      maxZoom: 14,
    });
  }, [mapLoaded, origin, destination, waypoints, routeGeometry]);

  return <div ref={mapContainer} className={className} />;
}
