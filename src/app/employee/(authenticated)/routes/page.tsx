"use client";

import { useState, useEffect, useCallback } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { RouteOptimizer } from "@/components/routes/RouteOptimizer";
import { RouteMap } from "@/components/routes/RouteMap";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { logger } from '@/lib/logger';
import {
  Calendar,
  MapPin,
  Navigation,
  Clock,
  TrendingUp,
  Plus,
  Play,
  CheckCircle,
  Trash2,
  Eye,
  RefreshCw,
} from "lucide-react";

interface RouteWaypoint {
  id: string;
  route_id: string;
  booking_id?: string;
  customer_id?: string;
  sequence_order: number;
  address: string;
  lat: number;
  lng: number;
  status: "pending" | "in_progress" | "completed" | "skipped";
  estimated_duration_minutes?: number;
  actual_arrival_time?: string;
  actual_departure_time?: string;
}

interface Route {
  id: string;
  employee_id: string;
  name: string;
  date: string;
  origin_address: string;
  destination_address?: string;
  status: "draft" | "optimized" | "in_progress" | "completed" | "cancelled";
  total_waypoints: number;
  total_distance_miles?: number;
  total_duration_minutes?: number;
  route_geometry?: any;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  route_waypoints?: RouteWaypoint[];
}

interface RouteProgress {
  total_waypoints: number;
  completed_waypoints: number;
  pending_waypoints: number;
  progress_percentage: number;
}

interface Booking {
  id: string;
  customer_id: string;
  scheduled_start: string;
  scheduled_end: string;
  service_category: string;
  status: string;
  customer?: {
    first_name: string;
    last_name: string;
  };
  address?: {
    full_address: string;
    latitude: number;
    longitude: number;
  };
}

export default function RoutesPage() {
  const { employee } = useEmployeeAuth();
  const { showToast } = useToast();

  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [dateFilter, setDateFilter] = useState<string>("");

  // Create route modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newRouteName, setNewRouteName] = useState("");
  const [newRouteDate, setNewRouteDate] = useState("");
  const [availableBookings, setAvailableBookings] = useState<Booking[]>([]);
  const [selectedBookings, setSelectedBookings] = useState<string[]>([]);

  // View route modal state
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [routeProgress, setRouteProgress] = useState<RouteProgress | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);

  useEffect(() => {
    loadRoutes();
  }, [statusFilter, dateFilter]);

  const loadRoutes = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (statusFilter) params.append("status", statusFilter);
      if (dateFilter) params.append("date", dateFilter);

      const response = await fetch(`/api/employee/routes?${params}`);
      if (!response.ok) {
        throw new Error("Failed to load routes");
      }

      const data = await response.json();
      setRoutes(data.routes || []);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load routes');
      showToast("Failed to load routes", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const loadAvailableBookings = async (date: string) => {
    try {
      const response = await fetch(
        `/api/employee/bookings?date=${date}&status=confirmed`
      );
      if (!response.ok) {
        throw new Error("Failed to load bookings");
      }

      const data = await response.json();
      setAvailableBookings(data.bookings || []);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load bookings');
      showToast("Failed to load available bookings", "error");
    }
  };

  const handleCreateRoute = async () => {
    if (!newRouteName || !newRouteDate) {
      showToast("Please provide route name and date", "warning");
      return;
    }

    try {
      setIsCreating(true);

      const response = await fetch("/api/employee/routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newRouteName,
          date: newRouteDate,
          booking_ids: selectedBookings,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create route");
      }

      const data = await response.json();
      showToast("Route created successfully", "success");

      // Reset form
      setNewRouteName("");
      setNewRouteDate("");
      setSelectedBookings([]);
      setShowCreateModal(false);

      // Reload routes
      loadRoutes();

      // Open the new route for optimization
      if (data.route) {
        viewRoute(data.route.id);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create route');
      showToast("Failed to create route", "error");
    } finally {
      setIsCreating(false);
    }
  };

  const viewRoute = async (routeId: string) => {
    try {
      const response = await fetch(`/api/employee/routes/${routeId}`);
      if (!response.ok) {
        throw new Error("Failed to load route details");
      }

      const data = await response.json();
      setSelectedRoute(data.route);
      setRouteProgress(data.progress);
      setShowViewModal(true);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load route');
      showToast("Failed to load route details", "error");
    }
  };

  const handleOptimizeRoute = useCallback(
    async (result: any) => {
      if (!selectedRoute) return;

      try {
        // Route is already optimized by the RouteOptimizer component
        // Just reload the route to get updated data
        const response = await fetch(`/api/employee/routes/${selectedRoute.id}`);
        if (response.ok) {
          const data = await response.json();
          setSelectedRoute(data.route);
          setRouteProgress(data.progress);
          showToast("Route optimized successfully", "success");
          loadRoutes();
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to refresh route');
      }
    },
    [selectedRoute, showToast]
  );

  const handleStartRoute = async (routeId: string) => {
    try {
      const response = await fetch(`/api/employee/routes/${routeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "in_progress",
          started_at: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to start route");
      }

      showToast("Route started", "success");
      loadRoutes();

      if (selectedRoute?.id === routeId) {
        viewRoute(routeId);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to start route');
      showToast("Failed to start route", "error");
    }
  };

  const handleCompleteRoute = async (routeId: string) => {
    try {
      const response = await fetch(`/api/employee/routes/${routeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "completed",
          completed_at: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to complete route");
      }

      showToast("Route completed", "success");
      loadRoutes();

      if (selectedRoute?.id === routeId) {
        viewRoute(routeId);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to complete route');
      showToast("Failed to complete route", "error");
    }
  };

  const handleDeleteRoute = async (routeId: string) => {
    if (!confirm("Are you sure you want to delete this route?")) {
      return;
    }

    try {
      const response = await fetch(`/api/employee/routes/${routeId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete route");
      }

      showToast("Route deleted successfully", "success");
      loadRoutes();

      if (selectedRoute?.id === routeId) {
        setShowViewModal(false);
        setSelectedRoute(null);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to delete route');
      showToast("Failed to delete route", "error");
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      draft: "bg-gray-500/20 text-gray-300",
      optimized: "bg-blue-500/20 text-blue-300",
      in_progress: "bg-yellow-500/20 text-yellow-300",
      completed: "bg-green-500/20 text-green-300",
      cancelled: "bg-red-500/20 text-red-300",
    };

    return (
      <span
        className={`px-3 py-1 rounded-lg text-xs font-medium ${
          styles[status as keyof typeof styles] || styles.draft
        }`}
      >
        {status.replace("_", " ").charAt(0).toUpperCase() +
          status.replace("_", " ").slice(1)}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDuration = (minutes?: number) => {
    if (!minutes) return "N/A";
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" label="Loading routes..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Routes</h1>
          <p className="text-white/60 mt-1">
            Optimize and manage your service routes
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          leftIcon={<Plus className="h-5 w-5" />}
          onClick={() => {
            setNewRouteName("");
            setNewRouteDate("");
            setSelectedBookings([]);
            setShowCreateModal(true);
          }}
        >
          Create Route
        </Button>
      </div>

      {/* Filters */}
      <div className="glass rounded-xl2 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Date</label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            >
              <option value="">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="optimized">Optimized</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="flex items-end">
            <Button
              variant="secondary"
              size="md"
              fullWidth
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={loadRoutes}
            >
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Routes List */}
      <div className="space-y-4">
        {routes.length === 0 ? (
          <div className="glass rounded-xl2 p-12 text-center">
            <div className="text-6xl mb-4">🗺️</div>
            <h3 className="text-xl font-semibold mb-2">No Routes Found</h3>
            <p className="text-white/60 mb-6">
              {statusFilter || dateFilter
                ? "Try adjusting your filters"
                : "Create your first route to get started"}
            </p>
            {!statusFilter && !dateFilter && (
              <Button
                variant="primary"
                size="lg"
                leftIcon={<Plus className="h-5 w-5" />}
                onClick={() => setShowCreateModal(true)}
              >
                Create Route
              </Button>
            )}
          </div>
        ) : (
          routes.map((route) => (
            <div
              key={route.id}
              className="glass rounded-xl2 p-6 hover:bg-white/10 transition"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-xl font-semibold">{route.name}</h3>
                    {getStatusBadge(route.status)}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-sm text-white/70">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      <span>{formatDate(route.date)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      <span>{route.total_waypoints} stops</span>
                    </div>
                    {route.total_distance_miles && (
                      <div className="flex items-center gap-2">
                        <Navigation className="h-4 w-4" />
                        <span>{route.total_distance_miles.toFixed(1)} miles</span>
                      </div>
                    )}
                    {route.total_duration_minutes && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>{formatDuration(route.total_duration_minutes)}</span>
                      </div>
                    )}
                  </div>

                  {route.status === "in_progress" && routeProgress && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-white/70">Progress</span>
                        <span className="font-medium">
                          {routeProgress.completed_waypoints} /{" "}
                          {routeProgress.total_waypoints}
                        </span>
                      </div>
                      <div className="w-full bg-white/10 rounded-full h-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full transition-all"
                          style={{
                            width: `${routeProgress.progress_percentage}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Eye className="h-4 w-4" />}
                    onClick={() => viewRoute(route.id)}
                  >
                    View
                  </Button>

                  {route.status === "draft" && (
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<TrendingUp className="h-4 w-4" />}
                      onClick={() => viewRoute(route.id)}
                    >
                      Optimize
                    </Button>
                  )}

                  {(route.status === "draft" || route.status === "optimized") && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Play className="h-4 w-4" />}
                      onClick={() => handleStartRoute(route.id)}
                    >
                      Start
                    </Button>
                  )}

                  {route.status === "in_progress" && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<CheckCircle className="h-4 w-4" />}
                      onClick={() => handleCompleteRoute(route.id)}
                    >
                      Complete
                    </Button>
                  )}

                  {(route.status === "draft" || route.status === "cancelled") && (
                    <Button
                      variant="destructive"
                      size="sm"
                      leftIcon={<Trash2 className="h-4 w-4" />}
                      onClick={() => handleDeleteRoute(route.id)}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Route Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Route"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
              Route Name
            </label>
            <input
              type="text"
              value={newRouteName}
              onChange={(e) => setNewRouteName(e.target.value)}
              placeholder="e.g., Morning Route - North District"
              className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
              Date
            </label>
            <input
              type="date"
              value={newRouteDate}
              onChange={(e) => {
                setNewRouteDate(e.target.value);
                if (e.target.value) {
                  loadAvailableBookings(e.target.value);
                }
              }}
              min={new Date().toISOString().split("T")[0]}
              className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
            />
          </div>

          {availableBookings.length > 0 && (
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                Select Bookings (Optional)
              </label>
              <div className="max-h-60 overflow-y-auto space-y-2 border border-gray-300 dark:border-gray-600 rounded-lg p-3">
                {availableBookings.map((booking) => (
                  <label
                    key={booking.id}
                    className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                  >
                    <input
                      type="checkbox"
                      checked={selectedBookings.includes(booking.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedBookings([...selectedBookings, booking.id]);
                        } else {
                          setSelectedBookings(
                            selectedBookings.filter((id) => id !== booking.id)
                          );
                        }
                      }}
                      className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <div className="flex-1 text-sm">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {booking.customer?.first_name}{" "}
                        {booking.customer?.last_name}
                      </div>
                      <div className="text-gray-600 dark:text-gray-400">
                        {booking.service_category}
                      </div>
                      {booking.address && (
                        <div className="text-gray-500 dark:text-gray-500 text-xs mt-1">
                          {booking.address.full_address}
                        </div>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => setShowCreateModal(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleCreateRoute}
              isLoading={isCreating}
              disabled={!newRouteName || !newRouteDate}
            >
              Create Route
            </Button>
          </div>
        </div>
      </Modal>

      {/* View/Edit Route Modal */}
      {selectedRoute && (
        <Modal
          isOpen={showViewModal}
          onClose={() => {
            setShowViewModal(false);
            setSelectedRoute(null);
            setRouteProgress(null);
          }}
          title={selectedRoute.name}
          size="full"
        >
          <div className="space-y-6">
            {/* Route Info */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="glass rounded-lg p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  Status
                </div>
                {getStatusBadge(selectedRoute.status)}
              </div>
              <div className="glass rounded-lg p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  Waypoints
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                  {selectedRoute.total_waypoints}
                </div>
              </div>
              <div className="glass rounded-lg p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  Distance
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                  {selectedRoute.total_distance_miles
                    ? `${selectedRoute.total_distance_miles.toFixed(1)} mi`
                    : "N/A"}
                </div>
              </div>
              <div className="glass rounded-lg p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  Duration
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatDuration(selectedRoute.total_duration_minutes)}
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            {selectedRoute.status === "in_progress" && routeProgress && (
              <div className="glass rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Route Progress
                  </span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {routeProgress.completed_waypoints} /{" "}
                    {routeProgress.total_waypoints} completed
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                  <div
                    className="bg-blue-600 h-3 rounded-full transition-all"
                    style={{
                      width: `${routeProgress.progress_percentage}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Route Optimizer */}
              {selectedRoute.route_waypoints &&
                selectedRoute.route_waypoints.length > 0 && (
                  <RouteOptimizer
                    routeId={selectedRoute.id}
                    waypoints={selectedRoute.route_waypoints.map((wp) => ({
                      id: wp.id,
                      address: wp.address,
                      lat: wp.lat,
                      lng: wp.lng,
                      booking_id: wp.booking_id,
                    }))}
                    origin={{
                      address: selectedRoute.origin_address,
                      lat: 0,
                      lng: 0,
                    }}
                    destination={
                      selectedRoute.destination_address
                        ? {
                            address: selectedRoute.destination_address,
                            lat: 0,
                            lng: 0,
                          }
                        : undefined
                    }
                    onOptimized={handleOptimizeRoute}
                  />
                )}

              {/* Waypoints List */}
              <div className="glass rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
                  Waypoints
                </h3>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {selectedRoute.route_waypoints &&
                  selectedRoute.route_waypoints.length > 0 ? (
                    selectedRoute.route_waypoints
                      .sort((a, b) => a.sequence_order - b.sequence_order)
                      .map((waypoint, index) => (
                        <div
                          key={waypoint.id}
                          className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                        >
                          <div
                            className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                              waypoint.status === "completed"
                                ? "bg-green-600"
                                : waypoint.status === "in_progress"
                                ? "bg-yellow-600"
                                : "bg-blue-600"
                            }`}
                          >
                            {waypoint.sequence_order}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {waypoint.address}
                            </div>
                            {waypoint.estimated_duration_minutes && (
                              <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                Estimated: {waypoint.estimated_duration_minutes}{" "}
                                minutes
                              </div>
                            )}
                            <div className="mt-1">
                              <span
                                className={`text-xs px-2 py-0.5 rounded ${
                                  waypoint.status === "completed"
                                    ? "bg-green-500/20 text-green-300"
                                    : waypoint.status === "in_progress"
                                    ? "bg-yellow-500/20 text-yellow-300"
                                    : "bg-gray-500/20 text-gray-300"
                                }`}
                              >
                                {waypoint.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                  ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      No waypoints added yet
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Map */}
            {selectedRoute.route_waypoints &&
              selectedRoute.route_waypoints.length > 0 && (
                <div className="glass rounded-lg p-6">
                  <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
                    Route Map
                  </h3>
                  <RouteMap
                    origin={{
                      address: selectedRoute.origin_address,
                      lat: selectedRoute.route_waypoints[0]?.lat || 0,
                      lng: selectedRoute.route_waypoints[0]?.lng || 0,
                    }}
                    destination={
                      selectedRoute.destination_address
                        ? {
                            address: selectedRoute.destination_address,
                            lat:
                              selectedRoute.route_waypoints[
                                selectedRoute.route_waypoints.length - 1
                              ]?.lat || 0,
                            lng:
                              selectedRoute.route_waypoints[
                                selectedRoute.route_waypoints.length - 1
                              ]?.lng || 0,
                          }
                        : undefined
                    }
                    waypoints={selectedRoute.route_waypoints.map((wp) => ({
                      id: wp.id,
                      address: wp.address,
                      lat: wp.lat,
                      lng: wp.lng,
                      sequence_order: wp.sequence_order,
                      status: wp.status,
                    }))}
                    routeGeometry={selectedRoute.route_geometry}
                    className="h-[500px] rounded-lg"
                  />
                </div>
              )}

            {/* Action Buttons */}
            <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
              {selectedRoute.status === "draft" && (
                <Button
                  variant="destructive"
                  leftIcon={<Trash2 className="h-4 w-4" />}
                  onClick={() => handleDeleteRoute(selectedRoute.id)}
                >
                  Delete Route
                </Button>
              )}

              {(selectedRoute.status === "draft" ||
                selectedRoute.status === "optimized") && (
                <Button
                  variant="primary"
                  leftIcon={<Play className="h-4 w-4" />}
                  onClick={() => handleStartRoute(selectedRoute.id)}
                >
                  Start Route
                </Button>
              )}

              {selectedRoute.status === "in_progress" && (
                <Button
                  variant="primary"
                  leftIcon={<CheckCircle className="h-4 w-4" />}
                  onClick={() => handleCompleteRoute(selectedRoute.id)}
                >
                  Complete Route
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
