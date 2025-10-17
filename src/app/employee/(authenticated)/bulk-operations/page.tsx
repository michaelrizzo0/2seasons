"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import BulkOperationStatus from "@/components/bulk/BulkOperationStatus";
import { TableSkeleton } from "@/components/employee/Skeletons";
import { logger } from '@/lib/logger';

interface BulkOperation {
  id: string;
  type: 'email' | 'tag' | 'export' | 'update';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  employee_name: string;
  target_entity_type: string;
  total_items: number;
  items_processed: number;
  items_succeeded: number;
  items_failed: number;
  progress_percentage: number;
  created_at: string;
  started_at?: string;
  completed_at?: string;
}

const STATUS_COLORS = {
  pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  processing: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  completed: 'bg-green-500/20 text-green-300 border-green-500/30',
  failed: 'bg-red-500/20 text-red-300 border-red-500/30',
  cancelled: 'bg-gray-500/20 text-gray-300 border-gray-500/30'
};

const TYPE_ICONS: Record<string, string> = {
  email: '📧',
  tag: '🏷️',
  export: '📥',
  update: '✏️'
};

const TYPE_LABELS = {
  email: 'Email',
  tag: 'Tag',
  export: 'Export',
  update: 'Update'
};

export default function BulkOperationsPage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [operations, setOperations] = useState<BulkOperation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [selectedOperation, setSelectedOperation] = useState<string | null>(null);

  const canAccess = permissions?.client_database_access === 'read' ||
                     permissions?.client_database_access === 'write' ||
                     permissions?.client_database_access === 'admin';

  useEffect(() => {
    if (canAccess) {
      loadOperations();
    }
  }, [page, typeFilter, statusFilter, canAccess]);

  // Auto-refresh for in-progress operations
  useEffect(() => {
    const hasInProgress = operations.some(
      op => op.status === 'processing' || op.status === 'pending'
    );

    if (hasInProgress && canAccess) {
      const interval = setInterval(() => {
        loadOperations();
      }, 5000); // Refresh every 5 seconds

      return () => clearInterval(interval);
    }
  }, [operations, canAccess]);

  async function loadOperations() {
    if (!canAccess) return;

    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(typeFilter && { type: typeFilter }),
        ...(statusFilter && { status: statusFilter })
      });

      const response = await fetch(`/api/bulk/operations?${params}`);

      if (!response.ok) {
        throw new Error("Failed to load bulk operations");
      }

      const data = await response.json();
      setOperations(data.operations);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load bulk operations');
      showToast("Failed to load bulk operations", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const formatDuration = (started?: string, completed?: string) => {
    if (!started || !completed) return 'N/A';

    const start = new Date(started).getTime();
    const end = new Date(completed).getTime();
    const durationMs = end - start;

    const seconds = Math.floor(durationMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  if (!canAccess) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-semibold">Bulk Operations</h1>
        <div className="glass rounded-xl2 p-8 text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
          <p className="text-white/60">
            You don't have permission to access bulk operations.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold">Bulk Operations</h1>
        <p className="text-white/60 mt-1">
          Manage and monitor bulk operations for emails, tags, exports, and updates
        </p>
      </div>

      {/* Filters */}
      <div className="glass rounded-xl2 p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label htmlFor="type-filter" className="block text-sm font-medium mb-2">
              Filter by Type
            </label>
            <select
              id="type-filter"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            >
              <option value="">All Types</option>
              <option value="email">Email</option>
              <option value="tag">Tag</option>
              <option value="export">Export</option>
              <option value="update">Update</option>
            </select>
          </div>
          <div className="flex-1">
            <label htmlFor="status-filter" className="block text-sm font-medium mb-2">
              Filter by Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Operations List */}
      {isLoading ? (
        <TableSkeleton rows={limit} />
      ) : operations.length === 0 ? (
        <div className="glass rounded-xl2 overflow-hidden">
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-xl font-semibold mb-2">No bulk operations found</h3>
            <p className="text-white/60">
              {typeFilter || statusFilter
                ? "Try adjusting your filters"
                : "Start a bulk operation from the clients, bookings, or invoices page"}
            </p>
          </div>
        </div>
      ) : (
        <div className="glass rounded-xl2 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5 border-b border-white/10">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">Type</th>
                  <th className="px-6 py-4 text-left font-semibold">Status</th>
                  <th className="px-6 py-4 text-left font-semibold">Entity</th>
                  <th className="px-6 py-4 text-center font-semibold">Progress</th>
                  <th className="px-6 py-4 text-center font-semibold">Results</th>
                  <th className="px-6 py-4 text-left font-semibold">Created</th>
                  <th className="px-6 py-4 text-center font-semibold">Duration</th>
                  <th className="px-6 py-4 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {operations.map((operation) => (
                  <tr key={operation.id} className="hover:bg-white/5 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{TYPE_ICONS[operation.type]}</span>
                        <span className="font-medium">{TYPE_LABELS[operation.type]}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-lg text-xs border ${STATUS_COLORS[operation.status]}`}>
                        {operation.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-white/70">
                      {operation.target_entity_type}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full max-w-[100px] bg-white/10 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              operation.status === 'failed' ? 'bg-red-500' :
                              operation.status === 'completed' ? 'bg-green-500' :
                              'bg-blue-500'
                            }`}
                            style={{ width: `${operation.progress_percentage}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-white/60">
                          {operation.items_processed}/{operation.total_items}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-3 text-xs">
                        <span className="text-green-400">✓ {operation.items_succeeded}</span>
                        <span className="text-red-400">✗ {operation.items_failed}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-white/70">
                      {new Date(operation.created_at).toLocaleDateString()}<br/>
                      <span className="text-xs text-white/50">
                        {new Date(operation.created_at).toLocaleTimeString()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center text-sm text-white/70">
                      {formatDuration(operation.started_at, operation.completed_at)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => setSelectedOperation(operation.id)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm transition"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="text-sm text-white/60">
              Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, total)} of {total}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(1)}
                disabled={page === 1}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm transition disabled:opacity-30 disabled:cursor-not-allowed"
              >
                First
              </button>
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm transition disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Previous
              </button>

              <div className="px-4 py-2 glass rounded-lg text-sm">
                Page {page} of {totalPages}
              </div>

              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm transition disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Next
              </button>
              <button
                onClick={() => setPage(totalPages)}
                disabled={page === totalPages}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm transition disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Last
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Operation Status Modal */}
      {selectedOperation && (
        <BulkOperationStatus
          operationId={selectedOperation}
          onClose={() => {
            setSelectedOperation(null);
            loadOperations(); // Refresh list when closing
          }}
        />
      )}
    </div>
  );
}
