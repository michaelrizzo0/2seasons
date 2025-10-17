"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import dynamic from "next/dynamic";
import { logger } from '@/lib/logger';

// Dynamically import Mapbox components to avoid SSR issues
const ServiceAreaEditor = dynamic(
  () => import("@/components/maps/ServiceAreaEditor"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[600px] bg-white/5 rounded-xl flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    ),
  }
);

const ServiceAreaViewer = dynamic(
  () => import("@/components/maps/ServiceAreaViewer"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[500px] bg-white/5 rounded-xl flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    ),
  }
);

const ZonePricingPanel = dynamic(
  () => import("@/components/maps/ZonePricingPanel"),
  { ssr: false }
);

interface Zone {
  id: string;
  name: string;
  description?: string;
  zone_type: string;
  base_fee: number;
  per_mile_fee: number;
  minimum_fee: number;
  distance_tier_1_miles: number;
  distance_tier_1_fee: number;
  distance_tier_2_miles: number;
  distance_tier_2_fee: number;
  distance_tier_3_miles: number;
  distance_tier_3_fee: number;
  priority: number;
  requires_approval: boolean;
  max_daily_jobs?: number;
  is_active: boolean;
}

interface Polygon {
  id: string;
  name: string;
  description?: string;
  geojson: any;
  zone_id?: string;
  fill_color: string;
  stroke_color: string;
  is_active: boolean;
}

export default function ServiceAreasMapboxPage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();
  const [zones, setZones] = useState<Zone[]>([]);
  const [polygons, setPolygons] = useState<Polygon[]>([]);
  const [geojson, setGeojson] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"editor" | "viewer" | "zones">(
    "editor"
  );

  const hasAccess = permissions?.service_areas_access !== "none";
  const canEdit =
    permissions?.service_areas_access === "write" ||
    permissions?.service_areas_access === "admin";
  const isAdmin = permissions?.service_areas_access === "admin";

  useEffect(() => {
    if (hasAccess) {
      loadData();
    }
  }, [hasAccess]);

  async function loadData() {
    setIsLoading(true);
    try {
      await Promise.all([loadZones(), loadPolygons(), loadGeoJSON()]);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load data');
      showToast("Failed to load service area data", "error");
    } finally {
      setIsLoading(false);
    }
  }

  async function loadZones() {
    try {
      const response = await fetch("/api/service-areas/zones");
      if (response.ok) {
        const data = await response.json();
        setZones(data.zones || []);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load zones');
    }
  }

  async function loadPolygons() {
    try {
      const response = await fetch("/api/service-areas/polygon");
      if (response.ok) {
        const data = await response.json();
        setPolygons(data.polygons || []);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load polygons');
    }
  }

  async function loadGeoJSON() {
    try {
      const response = await fetch("/api/service-areas/map");
      if (response.ok) {
        const data = await response.json();
        setGeojson(data);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load GeoJSON');
    }
  }

  async function handlePolygonCreated(polygon: any) {
    try {
      const response = await fetch("/api/service-areas/polygon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(polygon),
      });

      if (response.ok) {
        showToast("Service area polygon created successfully", "success");
        await loadData();
      } else {
        const data = await response.json();
        showToast(data.error || "Failed to create polygon", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create polygon');
      showToast("Failed to create polygon", "error");
    }
  }

  async function handlePolygonUpdated(polygon: any) {
    try {
      const response = await fetch("/api/service-areas/polygon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(polygon),
      });

      if (response.ok) {
        showToast("Service area polygon updated successfully", "success");
        await loadData();
      } else {
        const data = await response.json();
        showToast(data.error || "Failed to update polygon", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to update polygon');
      showToast("Failed to update polygon", "error");
    }
  }

  async function handlePolygonDeleted(polygonId: string) {
    try {
      const response = await fetch(
        `/api/service-areas/polygon?id=${polygonId}`,
        {
          method: "DELETE",
        }
      );

      if (response.ok) {
        showToast("Service area polygon deleted successfully", "success");
        await loadData();
      } else {
        showToast("Failed to delete polygon", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to delete polygon');
      showToast("Failed to delete polygon", "error");
    }
  }

  async function handleZoneCreate(zone: Partial<Zone>) {
    try {
      const response = await fetch("/api/service-areas/zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(zone),
      });

      if (response.ok) {
        showToast("Zone created successfully", "success");
        await loadZones();
      } else {
        const data = await response.json();
        showToast(data.error || "Failed to create zone", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create zone');
      showToast("Failed to create zone", "error");
    }
  }

  async function handleZoneUpdate(id: string, zone: Partial<Zone>) {
    try {
      const response = await fetch("/api/service-areas/zones", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...zone }),
      });

      if (response.ok) {
        showToast("Zone updated successfully", "success");
        await loadZones();
      } else {
        const data = await response.json();
        showToast(data.error || "Failed to update zone", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to update zone');
      showToast("Failed to update zone", "error");
    }
  }

  async function handleZoneDelete(id: string) {
    try {
      const response = await fetch(`/api/service-areas/zones?id=${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        showToast("Zone deleted successfully", "success");
        await loadZones();
      } else {
        showToast("Failed to delete zone", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to delete zone');
      showToast("Failed to delete zone", "error");
    }
  }

  if (!hasAccess) {
    return (
      <div className="text-center py-20">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="text-2xl font-semibold mb-2">Access Restricted</h2>
        <p className="text-white/60">
          You don&apos;t have permission to view service areas
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">
            Mapbox Service Area Management
          </h1>
          <p className="text-white/60 mt-1">
            Draw polygons and configure pricing zones for service areas
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10">
        <button
          onClick={() => setActiveTab("editor")}
          className={`px-4 py-3 font-medium transition border-b-2 ${
            activeTab === "editor"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-white/60 hover:text-white/80"
          }`}
        >
          Polygon Editor
        </button>
        <button
          onClick={() => setActiveTab("viewer")}
          className={`px-4 py-3 font-medium transition border-b-2 ${
            activeTab === "viewer"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-white/60 hover:text-white/80"
          }`}
        >
          Map Viewer
        </button>
        <button
          onClick={() => setActiveTab("zones")}
          className={`px-4 py-3 font-medium transition border-b-2 ${
            activeTab === "zones"
              ? "border-blue-500 text-blue-400"
              : "border-transparent text-white/60 hover:text-white/80"
          }`}
        >
          Zone Pricing
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Polygon Editor Tab */}
          {activeTab === "editor" && (
            <div className="glass rounded-xl p-6">
              <div className="mb-4">
                <h2 className="text-xl font-semibold mb-2">
                  Interactive Map Editor
                </h2>
                <p className="text-sm text-white/60">
                  Draw polygons to define your service areas. Click the
                  &quot;Draw Polygon&quot; button and click points on the map.
                  Double-click to finish.
                </p>
              </div>
              {canEdit ? (
                <ServiceAreaEditor
                  zones={zones}
                  onPolygonCreated={handlePolygonCreated}
                  onPolygonUpdated={handlePolygonUpdated}
                  onPolygonDeleted={handlePolygonDeleted}
                  initialPolygons={polygons}
                />
              ) : (
                <div className="text-center py-12">
                  <div className="text-4xl mb-3">✏️</div>
                  <p className="text-white/60">
                    You don&apos;t have permission to edit service areas
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Map Viewer Tab */}
          {activeTab === "viewer" && (
            <div className="glass rounded-xl p-6">
              <div className="mb-4">
                <h2 className="text-xl font-semibold mb-2">Service Area Map</h2>
                <p className="text-sm text-white/60">
                  View all active service area polygons and their coverage
                </p>
              </div>
              <ServiceAreaViewer geojson={geojson} />
            </div>
          )}

          {/* Zone Pricing Tab */}
          {activeTab === "zones" && (
            <div className="glass rounded-xl p-6">
              <ZonePricingPanel
                zones={zones}
                onZoneCreate={isAdmin ? handleZoneCreate : undefined}
                onZoneUpdate={isAdmin ? handleZoneUpdate : undefined}
                onZoneDelete={isAdmin ? handleZoneDelete : undefined}
              />
            </div>
          )}
        </>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass rounded-xl p-6">
          <div className="text-3xl font-semibold mb-2">{zones.length}</div>
          <div className="text-sm text-white/60">Pricing Zones</div>
        </div>
        <div className="glass rounded-xl p-6">
          <div className="text-3xl font-semibold mb-2">{polygons.length}</div>
          <div className="text-sm text-white/60">Service Area Polygons</div>
        </div>
        <div className="glass rounded-xl p-6">
          <div className="text-3xl font-semibold mb-2">
            {geojson?.features?.length || 0}
          </div>
          <div className="text-sm text-white/60">Active Boundaries</div>
        </div>
      </div>
    </div>
  );
}
