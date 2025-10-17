"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

interface ServiceAreaViewerProps {
  geojson?: any; // GeoJSON FeatureCollection
  showControls?: boolean;
  height?: string;
  onFeatureClick?: (feature: any) => void;
}

const MAPBOX_TOKEN =
  process.env.NEXT_PUBLIC_MAPBOX_TOKEN ||
  "pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4NXVycTA2emYycXBndHRqcmZ3N3gifQ.rJcFIG214AriISLbB6B5aw";

const MAP_STYLES = [
  { value: "mapbox://styles/mapbox/dark-v11", label: "Dark" },
  { value: "mapbox://styles/mapbox/streets-v12", label: "Street" },
  {
    value: "mapbox://styles/mapbox/satellite-streets-v12",
    label: "Satellite",
  },
];

export default function ServiceAreaViewer({
  geojson,
  showControls = true,
  height = "500px",
  onFeatureClick,
}: ServiceAreaViewerProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapStyle, setMapStyle] = useState(MAP_STYLES[0].value);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: mapStyle,
      center: [-88.4, 42.5], // Lake Geneva area
      zoom: 9,
    });

    // Add navigation controls
    if (showControls) {
      map.current.addControl(
        new mapboxgl.NavigationControl({ visualizePitch: true }),
        "top-right"
      );
    }

    map.current.on("load", () => {
      setMapLoaded(true);
    });

    return () => {
      map.current?.remove();
    };
  }, [showControls]);

  // Handle map style change
  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    map.current.setStyle(mapStyle);
  }, [mapStyle, mapLoaded]);

  // Load service area polygons
  useEffect(() => {
    if (!map.current || !mapLoaded || !geojson) return;

    // Wait for style to load
    map.current.once("style.load", () => {
      if (!map.current) return;

      // Add source
      if (!map.current.getSource("service-areas")) {
        map.current.addSource("service-areas", {
          type: "geojson",
          data: geojson,
        });
      } else {
        const source = map.current.getSource(
          "service-areas"
        ) as mapboxgl.GeoJSONSource;
        source.setData(geojson);
      }

      // Add fill layer
      if (!map.current.getLayer("service-areas-fill")) {
        map.current.addLayer({
          id: "service-areas-fill",
          type: "fill",
          source: "service-areas",
          paint: {
            "fill-color": ["get", "fill_color"],
            "fill-opacity": ["get", "fill_opacity"],
          },
        });
      }

      // Add line layer
      if (!map.current.getLayer("service-areas-line")) {
        map.current.addLayer({
          id: "service-areas-line",
          type: "line",
          source: "service-areas",
          paint: {
            "line-color": ["get", "stroke_color"],
            "line-width": ["get", "stroke_width"],
            "line-opacity": ["get", "stroke_opacity"],
          },
        });
      }

      // Add click handler
      if (onFeatureClick) {
        map.current.on("click", "service-areas-fill", (e) => {
          if (e.features && e.features.length > 0) {
            onFeatureClick(e.features[0]);
          }
        });

        // Change cursor on hover
        map.current.on("mouseenter", "service-areas-fill", () => {
          if (map.current) {
            map.current.getCanvas().style.cursor = "pointer";
          }
        });

        map.current.on("mouseleave", "service-areas-fill", () => {
          if (map.current) {
            map.current.getCanvas().style.cursor = "";
          }
        });
      }

      // Fit bounds to show all polygons
      if (geojson.features && geojson.features.length > 0) {
        const bounds = new mapboxgl.LngLatBounds();

        geojson.features.forEach((feature: any) => {
          if (feature.geometry.type === "Polygon") {
            feature.geometry.coordinates[0].forEach((coord: number[]) => {
              bounds.extend(coord as [number, number]);
            });
          }
        });

        if (!bounds.isEmpty()) {
          map.current.fitBounds(bounds, {
            padding: 50,
            maxZoom: 12,
          });
        }
      }
    });
  }, [geojson, mapLoaded, onFeatureClick]);

  return (
    <div className="relative">
      <div
        ref={mapContainer}
        className="w-full rounded-xl overflow-hidden"
        style={{ height }}
      />

      {/* Map Style Selector */}
      {showControls && (
        <div className="absolute top-4 right-4 z-10">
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
        </div>
      )}

      {/* Empty state */}
      {(!geojson || !geojson.features || geojson.features.length === 0) && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm rounded-xl">
          <div className="text-center p-6">
            <div className="text-4xl mb-3">🗺️</div>
            <p className="text-lg font-medium mb-2">No Service Areas</p>
            <p className="text-sm text-white/60">
              Draw polygons to define your service areas
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
