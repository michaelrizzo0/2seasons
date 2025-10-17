"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import MapboxDraw from "@mapbox/mapbox-gl-draw";
import "@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css";
import "mapbox-gl/dist/mapbox-gl.css";

interface Zone {
  id: string;
  name: string;
  zone_type: string;
  fill_color?: string;
  stroke_color?: string;
}

interface ServiceAreaEditorProps {
  zones: Zone[];
  onPolygonCreated?: (polygon: any) => void;
  onPolygonUpdated?: (polygon: any) => void;
  onPolygonDeleted?: (polygonId: string) => void;
  initialPolygons?: any[];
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

export default function ServiceAreaEditor({
  zones,
  onPolygonCreated,
  onPolygonUpdated,
  onPolygonDeleted,
  initialPolygons = [],
}: ServiceAreaEditorProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const draw = useRef<MapboxDraw | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapStyle, setMapStyle] = useState(MAP_STYLES[0].value);
  const [selectedZone, setSelectedZone] = useState<string>("");
  const [drawMode, setDrawMode] = useState<"simple_select" | "draw_polygon">(
    "simple_select"
  );
  const [showPolygonForm, setShowPolygonForm] = useState(false);
  const [currentPolygon, setCurrentPolygon] = useState<any>(null);
  const [polygonName, setPolygonName] = useState("");
  const [polygonDescription, setPolygonDescription] = useState("");

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    // Initialize map
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: mapStyle,
      center: [-88.4, 42.5], // Lake Geneva area
      zoom: 9,
    });

    // Initialize Mapbox Draw
    draw.current = new MapboxDraw({
      displayControlsDefault: false,
      controls: {
        polygon: true,
        trash: true,
      },
      defaultMode: "simple_select",
      styles: [
        // Polygon fill
        {
          id: "gl-draw-polygon-fill",
          type: "fill",
          filter: ["all", ["==", "$type", "Polygon"], ["!=", "mode", "static"]],
          paint: {
            "fill-color": "#3b82f6",
            "fill-opacity": 0.3,
          },
        },
        // Polygon outline
        {
          id: "gl-draw-polygon-stroke-active",
          type: "line",
          filter: ["all", ["==", "$type", "Polygon"], ["!=", "mode", "static"]],
          paint: {
            "line-color": "#3b82f6",
            "line-width": 3,
          },
        },
        // Polygon vertices
        {
          id: "gl-draw-polygon-and-line-vertex-halo-active",
          type: "circle",
          filter: ["all", ["==", "meta", "vertex"], ["==", "$type", "Point"]],
          paint: {
            "circle-radius": 6,
            "circle-color": "#fff",
          },
        },
        {
          id: "gl-draw-polygon-and-line-vertex-active",
          type: "circle",
          filter: ["all", ["==", "meta", "vertex"], ["==", "$type", "Point"]],
          paint: {
            "circle-radius": 4,
            "circle-color": "#3b82f6",
          },
        },
      ],
    });

    map.current.addControl(draw.current as any, "top-left");

    // Add navigation controls
    map.current.addControl(
      new mapboxgl.NavigationControl({ visualizePitch: true }),
      "top-right"
    );

    // Handle map load
    map.current.on("load", () => {
      setMapLoaded(true);

      // Load initial polygons
      if (initialPolygons.length > 0 && draw.current) {
        initialPolygons.forEach((polygon) => {
          if (polygon.geojson) {
            draw.current?.add(polygon.geojson);
          }
        });
      }
    });

    // Handle polygon creation
    map.current.on("draw.create", (e) => {
      const feature = e.features[0];
      setCurrentPolygon(feature);
      setShowPolygonForm(true);
    });

    // Handle polygon update
    map.current.on("draw.update", (e) => {
      const feature = e.features[0];
      if (onPolygonUpdated) {
        onPolygonUpdated({
          id: feature.id,
          geojson: feature,
        });
      }
    });

    // Handle polygon deletion
    map.current.on("draw.delete", (e) => {
      const feature = e.features[0];
      if (onPolygonDeleted) {
        onPolygonDeleted(feature.id as string);
      }
    });

    return () => {
      map.current?.remove();
    };
  }, []);

  // Handle map style change
  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    map.current.setStyle(mapStyle);
  }, [mapStyle, mapLoaded]);

  // Handle draw mode change
  useEffect(() => {
    if (!draw.current) return;
    draw.current.changeMode(drawMode);
  }, [drawMode]);

  const handleSavePolygon = () => {
    if (!currentPolygon || !polygonName.trim()) return;

    const zone = zones.find((z) => z.id === selectedZone);

    if (onPolygonCreated) {
      onPolygonCreated({
        name: polygonName,
        description: polygonDescription,
        geojson: currentPolygon,
        zone_id: selectedZone || null,
        fill_color: zone?.fill_color || "#3b82f6",
        stroke_color: zone?.stroke_color || "#3b82f6",
      });
    }

    // Reset form
    setShowPolygonForm(false);
    setCurrentPolygon(null);
    setPolygonName("");
    setPolygonDescription("");
    setSelectedZone("");
    setDrawMode("simple_select");
  };

  const handleCancelPolygon = () => {
    if (currentPolygon && draw.current) {
      draw.current.delete(currentPolygon.id);
    }
    setShowPolygonForm(false);
    setCurrentPolygon(null);
    setPolygonName("");
    setPolygonDescription("");
    setDrawMode("simple_select");
  };

  return (
    <div className="relative">
      <div
        ref={mapContainer}
        className="w-full h-[600px] rounded-xl overflow-hidden"
      />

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

        {/* Draw Mode Toggle */}
        <button
          onClick={() =>
            setDrawMode(
              drawMode === "simple_select" ? "draw_polygon" : "simple_select"
            )
          }
          className={`px-3 py-2 backdrop-blur-sm rounded-lg shadow-lg text-sm font-medium transition ${
            drawMode === "draw_polygon"
              ? "bg-blue-500 text-white"
              : "bg-white/90 text-gray-900 hover:bg-white"
          }`}
        >
          {drawMode === "draw_polygon" ? "Drawing..." : "Draw Polygon"}
        </button>
      </div>

      {/* Polygon Form Modal */}
      {showPolygonForm && (
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-20 rounded-xl">
          <div className="bg-white text-gray-900 rounded-xl p-6 shadow-2xl max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto">
            <h3 className="text-xl font-semibold mb-4">
              Name Your Service Area
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Polygon Name *
                </label>
                <input
                  type="text"
                  value={polygonName}
                  onChange={(e) => setPolygonName(e.target.value)}
                  placeholder="e.g., Lake Geneva Downtown"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Description
                </label>
                <textarea
                  value={polygonDescription}
                  onChange={(e) => setPolygonDescription(e.target.value)}
                  placeholder="Optional description..."
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Assign to Zone
                </label>
                <select
                  value={selectedZone}
                  onChange={(e) => setSelectedZone(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">No Zone (Optional)</option>
                  {zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name} ({zone.zone_type})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleCancelPolygon}
                className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePolygon}
                disabled={!polygonName.trim()}
                className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save Polygon
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      {drawMode === "draw_polygon" && !showPolygonForm && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-medium z-10">
          Click on the map to draw a polygon. Double-click to finish.
        </div>
      )}
    </div>
  );
}
