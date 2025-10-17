"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import Link from "next/link";
import { logger } from '@/lib/logger';

interface WorkOrder {
  id: string;
  job_number: string;
  booking_id: string;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  start_time: string;
  end_time?: string;
  technician_notes?: string;
  customer_satisfaction_rating?: number;
  customer?: {
    first_name: string;
    last_name: string;
  };
  service_type?: string;
}

export default function WorkOrdersPage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  useEffect(() => {
    loadWorkOrders();
  }, [page, statusFilter, searchQuery]);

  async function loadWorkOrders() {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(statusFilter && { status: statusFilter }),
        ...(searchQuery && { search: searchQuery }),
      });

      const response = await fetch(`/api/employee/work-orders?${params}`);
      if (response.ok) {
        const data = await response.json();
        setWorkOrders(data.workOrders);
        setTotalPages(Math.ceil(data.total / limit));
      } else {
        showToast("Failed to load work orders", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load work orders');
      showToast("Failed to load work orders", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      scheduled: "bg-blue-500/20 text-blue-300",
      in_progress: "bg-yellow-500/20 text-yellow-300",
      completed: "bg-green-500/20 text-green-300",
      cancelled: "bg-gray-500/20 text-gray-400",
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${styles[status as keyof typeof styles] || styles.scheduled}`}>
        {status.replace("_", " ").charAt(0).toUpperCase() + status.replace("_", " ").slice(1)}
      </span>
    );
  };

  if (!permissions?.calendar_access || permissions.calendar_access === "none") {
    return (
      <div className="glass rounded-xl2 p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
        <p className="text-white/60">You don't have permission to view work orders.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Work Orders</h1>
          <p className="text-white/60 mt-1">Job completion and tracking</p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass rounded-xl2 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Search */}
          <div>
            <label className="block text-sm font-medium mb-2">Search</label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by job number or customer..."
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            />
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            >
              <option value="">All Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Work Orders Table */}
      <div className="glass rounded-xl2 p-6">
        {workOrders.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔧</div>
            <h3 className="text-xl font-semibold mb-2">No Work Orders Found</h3>
            <p className="text-white/60">
              {searchQuery || statusFilter
                ? "Try adjusting your filters"
                : "Work orders will appear here"}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-white/10">
                  <tr className="text-left">
                    <th className="pb-3 font-semibold">Job #</th>
                    <th className="pb-3 font-semibold">Customer</th>
                    <th className="pb-3 font-semibold">Service Type</th>
                    <th className="pb-3 font-semibold">Start Time</th>
                    <th className="pb-3 font-semibold">Status</th>
                    <th className="pb-3 font-semibold">Rating</th>
                    <th className="pb-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {workOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-white/5 transition">
                      <td className="py-4">
                        <span className="font-mono text-sm">{order.job_number}</span>
                      </td>
                      <td className="py-4">
                        {order.customer
                          ? `${order.customer.first_name} ${order.customer.last_name}`
                          : "Unknown"}
                      </td>
                      <td className="py-4 text-white/70">{order.service_type || "N/A"}</td>
                      <td className="py-4 text-white/70">{formatDate(order.start_time)}</td>
                      <td className="py-4">{getStatusBadge(order.status)}</td>
                      <td className="py-4">
                        {order.customer_satisfaction_rating ? (
                          <span className="text-yellow-400">
                            {"".repeat(order.customer_satisfaction_rating)}
                            {"".repeat(5 - order.customer_satisfaction_rating)}
                          </span>
                        ) : (
                          <span className="text-white/40">-</span>
                        )}
                      </td>
                      <td className="py-4 text-right">
                        <Link
                          href={`/employee/work-orders/${order.id}`}
                          className="text-blue-400 hover:text-blue-300 text-sm"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-6 pt-6 border-t border-white/10">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn btn-outline btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ← Previous
                </button>
                <span className="text-sm text-white/60">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn btn-outline btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
