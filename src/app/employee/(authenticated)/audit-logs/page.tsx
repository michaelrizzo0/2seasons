"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";

/**
 * Audit Logs Admin Page
 *
 * View and search audit logs for compliance and security monitoring.
 * Only accessible to admin users (rank 5).
 */

interface AuditLog {
  id: string;
  actor_id?: string;
  actor_email?: string;
  actor_name?: string;
  user_email?: string;
  user_full_name?: string;
  action: string;
  entity: string;
  entity_id?: string;
  before?: any;
  after?: any;
  ip_address?: string;
  user_agent?: string;
  timestamp: string;
  metadata?: any;
}

export default function AuditLogsPage() {
  const { employee } = useEmployeeAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [entityFilter, setEntityFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [actorFilter, setActorFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [limit] = useState(50);
  const [offset, setOffset] = useState(0);

  // Selected log for details
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  // Check if employee is admin
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (employee) {
      // Check if employee has admin rank (rank 5)
      const checkAdmin = async () => {
        try {
          const res = await fetch(`/api/users/${employee.id}`);
          const data = await res.json();
          setIsAdmin(data.rank === 5);
          if (data.rank !== 5) {
            setError("Access denied: Admin privileges required");
            setLoading(false);
          }
        } catch (err) {
          setError("Failed to verify permissions");
          setLoading(false);
        }
      };
      checkAdmin();
    }
  }, [employee]);

  const fetchLogs = async () => {
    if (!isAdmin) return;

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (entityFilter) params.append("entity", entityFilter);
      if (actionFilter) params.append("action", actionFilter);
      if (actorFilter) params.append("actorId", actorFilter);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      params.append("limit", limit.toString());
      params.append("offset", offset.toString());

      const res = await fetch(`/api/audit/query?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch audit logs");
      }

      setLogs(data.data || []);
      setTotalCount(data.count || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch audit logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchLogs();
    }
  }, [isAdmin, offset]);

  const handleSearch = () => {
    setOffset(0);
    fetchLogs();
  };

  const handleExport = async () => {
    try {
      const params = new URLSearchParams();
      if (entityFilter) params.append("entity", entityFilter);
      if (actionFilter) params.append("action", actionFilter);
      if (actorFilter) params.append("actorId", actorFilter);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const res = await fetch(`/api/audit/export?${params.toString()}`);

      if (!res.ok) {
        throw new Error("Failed to export audit logs");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to export");
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case "INSERT":
        return "text-green-400 bg-green-400/10";
      case "UPDATE":
        return "text-blue-400 bg-blue-400/10";
      case "DELETE":
        return "text-red-400 bg-red-400/10";
      case "LOGIN":
        return "text-purple-400 bg-purple-400/10";
      case "LOGOUT":
        return "text-gray-400 bg-gray-400/10";
      default:
        return "text-white/70 bg-white/10";
    }
  };

  if (!isAdmin && !loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="glass rounded-xl2 p-8 text-center">
          <h1 className="text-2xl font-bold text-red-400 mb-4">Access Denied</h1>
          <p className="text-white/70">
            You need administrator privileges (rank 5) to view audit logs.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Audit Logs</h1>
          <p className="text-white/70 mt-1">
            View and search system activity for compliance and security
          </p>
        </div>
        <button
          onClick={handleExport}
          className="btn btn-outline"
          disabled={loading}
        >
          📥 Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-xl font-semibold mb-4">Filters</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Entity</label>
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="">All Entities</option>
              <option value="users">Users</option>
              <option value="clients">Clients</option>
              <option value="equipment">Equipment</option>
              <option value="service_requests">Service Requests</option>
              <option value="invoices">Invoices</option>
              <option value="payments">Payments</option>
              <option value="approved_zips">Approved ZIPs</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Action</label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="">All Actions</option>
              <option value="INSERT">Insert</option>
              <option value="UPDATE">Update</option>
              <option value="DELETE">Delete</option>
              <option value="LOGIN">Login</option>
              <option value="LOGOUT">Logout</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-1 flex items-end">
            <button
              onClick={handleSearch}
              disabled={loading}
              className="btn btn-primary w-full"
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="glass rounded-xl2 p-4 border-l-4 border-red-500 bg-red-500/10">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Results Count */}
      {!loading && !error && (
        <div className="flex items-center justify-between text-sm text-white/70">
          <span>
            Showing {offset + 1}-{Math.min(offset + limit, totalCount)} of{" "}
            {totalCount} entries
          </span>
          {totalCount > limit && (
            <div className="flex gap-2">
              <button
                onClick={() => setOffset(Math.max(0, offset - limit))}
                disabled={offset === 0}
                className="btn btn-outline btn--sm"
              >
                Previous
              </button>
              <button
                onClick={() => setOffset(offset + limit)}
                disabled={offset + limit >= totalCount}
                className="btn btn-outline btn--sm"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Audit Logs Table */}
      <div className="glass rounded-xl2 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="inline-block w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <p className="mt-4 text-white/70">Loading audit logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-white/70">No audit logs found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">
                    Timestamp
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">
                    Actor
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">
                    Action
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">
                    Entity
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">
                    Entity ID
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">
                    IP Address
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-white/5 transition cursor-pointer"
                    onClick={() => setSelectedLog(log)}
                  >
                    <td className="px-4 py-3 text-sm">
                      {formatTimestamp(log.timestamp)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {log.actor_name || log.user_full_name || (
                        <span className="text-white/50">System</span>
                      )}
                      {(log.actor_email || log.user_email) && (
                        <div className="text-xs text-white/50">
                          {log.actor_email || log.user_email}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${getActionColor(
                          log.action
                        )}`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">{log.entity}</td>
                    <td className="px-4 py-3 text-sm font-mono text-xs">
                      {log.entity_id ? (
                        log.entity_id.length > 12 ? (
                          <span title={log.entity_id}>
                            {log.entity_id.substring(0, 12)}...
                          </span>
                        ) : (
                          log.entity_id
                        )
                      ) : (
                        <span className="text-white/50">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-xs">
                      {log.ip_address || (
                        <span className="text-white/50">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button className="text-accent hover:underline text-sm">
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="glass rounded-xl2 p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-6">
              <h2 className="text-2xl font-bold">Audit Log Details</h2>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-white/70 hover:text-white text-2xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Timestamp
                  </label>
                  <p className="font-mono text-sm">
                    {formatTimestamp(selectedLog.timestamp)}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Action
                  </label>
                  <span
                    className={`inline-block px-2 py-1 rounded text-sm font-medium ${getActionColor(
                      selectedLog.action
                    )}`}
                  >
                    {selectedLog.action}
                  </span>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Entity
                  </label>
                  <p>{selectedLog.entity}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Entity ID
                  </label>
                  <p className="font-mono text-sm">
                    {selectedLog.entity_id || "—"}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Actor
                  </label>
                  <p>
                    {selectedLog.actor_name || selectedLog.user_full_name || "System"}
                  </p>
                  {(selectedLog.actor_email || selectedLog.user_email) && (
                    <p className="text-sm text-white/70">
                      {selectedLog.actor_email || selectedLog.user_email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    IP Address
                  </label>
                  <p className="font-mono text-sm">
                    {selectedLog.ip_address || "—"}
                  </p>
                </div>
              </div>

              {selectedLog.user_agent && (
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    User Agent
                  </label>
                  <p className="text-sm font-mono break-all">
                    {selectedLog.user_agent}
                  </p>
                </div>
              )}

              {selectedLog.before && (
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Before (Previous State)
                  </label>
                  <pre className="bg-black/30 p-4 rounded-xl text-xs overflow-x-auto">
                    {JSON.stringify(selectedLog.before, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.after && (
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    After (New State)
                  </label>
                  <pre className="bg-black/30 p-4 rounded-xl text-xs overflow-x-auto">
                    {JSON.stringify(selectedLog.after, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.metadata && (
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Metadata
                  </label>
                  <pre className="bg-black/30 p-4 rounded-xl text-xs overflow-x-auto">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="btn btn-outline"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
