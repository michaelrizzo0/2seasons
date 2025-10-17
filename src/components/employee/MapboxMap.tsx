"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import MapboxGeocoder from "@mapbox/mapbox-gl-geocoder";
import "@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css";
import "mapbox-gl/dist/mapbox-gl.css";
import { logger } from '@/lib/logger';

interface ZipCode {
  id: string;
  zip_code: string;
  city?: string;
  state?: string;
}

interface CustomPin {
  id: string;
  name: string;
  coordinates: [number, number];
}

interface MapboxMapProps {
  zipCodes: ZipCode[];
  customPins?: CustomPin[];
  onAddPin?: (pin: Omit<CustomPin, "id">) => void;
  onRemovePin?: (id: string) => void;
}

// Mapbox access token
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4NXVycTA2emYycXBndHRqcmZ3N3gifQ.rJcFIG214AriISLbB6B5aw";

const MAP_STYLES = [
  { value: "mapbox://styles/mapbox/dark-v11", label: "Dark" },
  { value: "mapbox://styles/mapbox/streets-v12", label: "Street" },
  { value: "mapbox://styles/mapbox/satellite-streets-v12", label: "Satellite" },
  { value: "mapbox://styles/mapbox/outdoors-v12", label: "Outdoors" },
];

export default function MapboxMap({ zipCodes, customPins = [], onAddPin, onRemovePin }: MapboxMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const customMarkers = useRef<mapboxgl.Marker[]>([]);
  const userLocationMarker = useRef<mapboxgl.Marker | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapStyle, setMapStyle] = useState(MAP_STYLES[0].value);
  const [showLiveLocation, setShowLiveLocation] = useState(false);
  const [addingPin, setAddingPin] = useState(false);
  const [newPinCoords, setNewPinCoords] = useState<[number, number] | null>(null);
  const [newPinName, setNewPinName] = useState("");

  // Geocode ZIP code to get coordinates
  async function geocodeZip(zipCode: string): Promise<[number, number] | null> {
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${zipCode}.json?country=US&types=postcode&access_token=${MAPBOX_TOKEN}`
      );
      const data = await response.json();

      if (data.features && data.features.length > 0) {
        return data.features[0].center as [number, number];
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to geocode ZIP ${zipCode}');
    }
    return null;
  }

  // Add service area circle to map
  function addServiceAreaCircle(center: [number, number], zipCode: string, radius: number = 10) {
    if (!map.current) return;

    // Create circle using turf-like math
    const points = 64;
    const distanceX = radius / (111.320 * Math.cos((center[1] * Math.PI) / 180));
    const distanceY = radius / 110.574;

    const coordinates = [];
    for (let i = 0; i < points; i++) {
      const theta = (i / points) * (2 * Math.PI);
      const x = distanceX * Math.cos(theta);
      const y = distanceY * Math.sin(theta);
      coordinates.push([center[0] + x, center[1] + y]);
    }
    coordinates.push(coordinates[0]); // Close the circle

    const sourceId = `service-area-${zipCode}`;
    const layerId = `service-area-layer-${zipCode}`;

    // Add source if it doesn't exist
    if (!map.current.getSource(sourceId)) {
      map.current.addSource(sourceId, {
        type: "geojson",
        data: {
          type: "Feature",
          properties: { zipCode },
          geometry: {
            type: "Polygon",
            coordinates: [coordinates],
          },
        },
      });

      // Add fill layer
      map.current.addLayer({
        id: layerId,
        type: "fill",
        source: sourceId,
        paint: {
          "fill-color": "#3b82f6",
          "fill-opacity": 0.2,
        },
      });

      // Add border layer
      map.current.addLayer({
        id: `${layerId}-border`,
        type: "line",
        source: sourceId,
        paint: {
          "line-color": "#3b82f6",
          "line-width": 2,
          "line-opacity": 0.8,
        },
      });
    }
  }

  // Handle map style change
  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    map.current.setStyle(mapStyle);
  }, [mapStyle, mapLoaded]);

  // Handle live location toggle
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    if (showLiveLocation) {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const coords: [number, number] = [
              position.coords.longitude,
              position.coords.latitude,
            ];

            // Remove existing user location marker
            if (userLocationMarker.current) {
              userLocationMarker.current.remove();
            }

            // Create custom blue marker for user location
            const el = document.createElement("div");
            el.className = "user-location-marker";
            el.style.width = "20px";
            el.style.height = "20px";
            el.style.borderRadius = "50%";
            el.style.backgroundColor = "#3b82f6";
            el.style.border = "3px solid white";
            el.style.boxShadow = "0 0 10px rgba(59, 130, 246, 0.5)";

            const marker = new mapboxgl.Marker({ element: el })
              .setLngLat(coords)
              .setPopup(
                new mapboxgl.Popup({ offset: 25 }).setHTML(`
                  <div style="color: #000; padding: 8px;">
                    <strong>Your Location</strong>
                  </div>
                `)
              )
              .addTo(map.current!);

            userLocationMarker.current = marker;

            // Fly to user location
            map.current!.flyTo({
              center: coords,
              zoom: 12,
              duration: 2000,
            });
          },
          (error) => {
            logger.error({ error: error.message || error, stack: error.stack }, 'Error getting location');
          }
        );
      }
    } else {
      // Remove user location marker
      if (userLocationMarker.current) {
        userLocationMarker.current.remove();
        userLocationMarker.current = null;
      }
    }
  }, [showLiveLocation, mapLoaded]);

  // Handle adding custom pins
  useEffect(() => {
    if (!map.current || !mapLoaded || !addingPin) return;

    const handleMapClick = (e: mapboxgl.MapMouseEvent) => {
      setNewPinCoords([e.lngLat.lng, e.lngLat.lat]);
    };

    map.current.on("click", handleMapClick);

    return () => {
      map.current?.off("click", handleMapClick);
    };
  }, [addingPin, mapLoaded]);

  // Render custom pins
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear existing custom markers
    customMarkers.current.forEach((marker) => marker.remove());
    customMarkers.current = [];

    // Add custom pin markers
    customPins.forEach((pin) => {
      const marker = new mapboxgl.Marker({ color: "#f59e0b" })
        .setLngLat(pin.coordinates)
        .setPopup(
          new mapboxgl.Popup({ offset: 25 }).setHTML(`
            <div style="color: #000; padding: 8px;">
              <strong style="font-size: 16px;">${pin.name}</strong><br/>
              ${onRemovePin ? `<button onclick="window.removePin('${pin.id}')" style="margin-top: 8px; padding: 4px 8px; background: #ef4444; color: white; border: none; border-radius: 4px; cursor: pointer;">Remove</button>` : ''}
            </div>
          `)
        )
        .addTo(map.current!);

      customMarkers.current.push(marker);
    });

    // Expose removePin function to window for popup buttons
    if (onRemovePin) {
      (window as any).removePin = (id: string) => {
        onRemovePin(id);
      };
    }
  }, [customPins, mapLoaded, onRemovePin]);

  useEffect(() => {
    if (!mapContainer.current) return;

    // Set Mapbox access token
    mapboxgl.accessToken = MAPBOX_TOKEN;

    // Initialize map
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: mapStyle,
      center: [-98.5795, 39.8283], // Center of USA
      zoom: 4,
    });

    // Add navigation controls with larger size
    const nav = new mapboxgl.NavigationControl({
      visualizePitch: true,
    });
    map.current.addControl(nav, "top-right");

    // Add geocoder (search box)
    const geocoder = new MapboxGeocoder({
      accessToken: MAPBOX_TOKEN,
      mapboxgl: mapboxgl as any,
      marker: false,
      placeholder: "Search for location...",
    });
    map.current.addControl(geocoder as any, "top-left");

    // Handle map load
    map.current.on("load", () => {
      setMapLoaded(true);
    });

    return () => {
      markers.current.forEach((marker) => marker.remove());
      customMarkers.current.forEach((marker) => marker.remove());
      if (userLocationMarker.current) {
        userLocationMarker.current.remove();
      }
      map.current?.remove();
    };
  }, []);

  // Add/update markers when ZIP codes change
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear existing markers
    markers.current.forEach((marker) => marker.remove());
    markers.current = [];

    // Add new markers for each ZIP code
    if (zipCodes.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();

      Promise.all(
        zipCodes.map(async (zip) => {
          const coords = await geocodeZip(zip.zip_code);
          if (coords) {
            // Add marker
            const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
              <div style="color: #000; padding: 8px;">
                <strong style="font-size: 16px;">${zip.zip_code}</strong><br/>
                <span style="font-size: 14px;">${zip.city || "Unknown"}, ${zip.state || "Unknown"}</span>
              </div>
            `);

            const marker = new mapboxgl.Marker({ color: "#3b82f6" })
              .setLngLat(coords)
              .setPopup(popup)
              .addTo(map.current!);

            markers.current.push(marker);
            bounds.extend(coords);

            // Add service area circle (10 mile radius)
            addServiceAreaCircle(coords, zip.zip_code, 10);
          }
        })
      ).then(() => {
        // Fit map to show all markers
        if (!bounds.isEmpty() && map.current) {
          map.current.fitBounds(bounds, {
            padding: 100,
            maxZoom: 10,
          });
        }
      });
    }
  }, [zipCodes, mapLoaded]);

  const handleSavePinName = () => {
    if (newPinCoords && newPinName.trim() && onAddPin) {
      onAddPin({
        name: newPinName.trim(),
        coordinates: newPinCoords,
      });
      setNewPinCoords(null);
      setNewPinName("");
      setAddingPin(false);
    }
  };

  return (
    <div className="relative">
      <div ref={mapContainer} className="w-full h-[500px] rounded-xl overflow-hidden" />

      {/* Map Controls */}
      <div className="absolute top-4 right-4 flex flex-col gap-2 z-10">
        {/* Map Style Selector */}
        <select
          value={mapStyle}
          onChange={(e) => setMapStyle(e.target.value)}
          className="px-3 py-2 bg-white/90 backdrop-blur-sm text-gray-900 rounded-lg shadow-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {MAP_STYLES.map((style) => (
            <option key={style.value} value={style.value}>
              {style.label}
            </option>
          ))}
        </select>

        {/* Live Location Toggle */}
        <button
          onClick={() => setShowLiveLocation(!showLiveLocation)}
          className={`px-3 py-2 backdrop-blur-sm rounded-lg shadow-lg text-sm font-medium transition ${
            showLiveLocation
              ? "bg-blue-500 text-white"
              : "bg-white/90 text-gray-900 hover:bg-white"
          }`}
          title="Show my location"
        >
          {showLiveLocation ? "📍 Live" : "📍 Location"}
        </button>

        {/* Add Pin Toggle */}
        {onAddPin && (
          <button
            onClick={() => setAddingPin(!addingPin)}
            className={`px-3 py-2 backdrop-blur-sm rounded-lg shadow-lg text-sm font-medium transition ${
              addingPin
                ? "bg-orange-500 text-white"
                : "bg-white/90 text-gray-900 hover:bg-white"
            }`}
            title="Add custom location pin"
          >
            {addingPin ? "📌 Adding..." : "📌 Add Pin"}
          </button>
        )}
      </div>

      {/* Pin Name Modal */}
      {newPinCoords && (
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-20 rounded-xl">
          <div className="bg-white text-gray-900 rounded-xl p-6 shadow-2xl max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Name this location</h3>
            <input
              type="text"
              value={newPinName}
              onChange={(e) => setNewPinName(e.target.value)}
              placeholder="e.g., Office 1, Warehouse, etc."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSavePinName();
                if (e.key === "Escape") {
                  setNewPinCoords(null);
                  setNewPinName("");
                }
              }}
            />
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setNewPinCoords(null);
                  setNewPinName("");
                }}
                className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePinName}
                disabled={!newPinName.trim()}
                className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Adding Pin Instructions */}
      {addingPin && !newPinCoords && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-orange-500 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-medium z-10">
          Click anywhere on the map to add a pin
        </div>
      )}

      {/* Info overlay */}
      {zipCodes.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm rounded-xl">
          <div className="text-center p-6">
            <div className="text-4xl mb-3">🗺️</div>
            <p className="text-lg font-medium mb-2">No Service Areas Yet</p>
            <p className="text-sm text-white/60">
              Add ZIP codes to visualize your coverage area
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
