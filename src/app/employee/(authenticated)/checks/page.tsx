"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { TableSkeleton } from "@/components/employee/Skeletons";
import { logger } from '@/lib/logger';

interface CheckPayment {
  id: string;
  amount: number;
  payment_date: string;
  payment_method: string;
  check_number?: string;
  check_status?: string;
  check_date?: string;
  deposited_at?: string;
  cleared_at?: string;
  notes?: string;
  invoice?: {
    invoice_number: string;
    total: number;
    customer?: {
      id: string;
      first_name: string;
      last_name: string;
      email?: string;
    };
  };
  processed_by_employee?: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

export default function ChecksPage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [checks, setChecks] = useState<CheckPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  const canWrite =
    permissions?.financial_dashboard_access === "write" ||
    permissions?.financial_dashboard_access === "admin";

  // Load checks
  useEffect(() => {
    loadChecks();
  }, [page, limit, statusFilter, searchQuery]);

  async function loadChecks() {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(statusFilter && { status: statusFilter }),
        ...(searchQuery && { search: searchQuery }),
      });

      const response = await fetch(`/api/employee/checks?${params}`);

      if (!response.ok) {
        throw new Error("Failed to load checks");
      }

      const data = await response.json();
      setChecks(data.checks);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load checks');
      showToast("Failed to load checks", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: "bg-yellow-500/20 text-yellow-300",
      deposited: "bg-blue-500/20 text-blue-300",
      cleared: "bg-green-500/20 text-green-300",
      bounced: "bg-red-500/20 text-red-300",
      cancelled: "bg-gray-500/20 text-gray-400",
    };

    return (
      <span
        className={`px-3 py-1 rounded-lg text-sm font-medium ${
          styles[status as keyof typeof styles] || styles.pending
        }`}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Check Tracking</h1>
          <p className="text-white/60 mt-1">
            {total} total check {total === 1 ? "payment" : "payments"}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass rounded-xl2 p-6 space-y-4">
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
              placeholder="Check number..."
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
              <option value="pending">Pending</option>
              <option value="deposited">Deposited</option>
              <option value="cleared">Cleared</option>
              <option value="bounced">Bounced</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Check Table */}
      {isLoading ? (
        <TableSkeleton rows={limit} />
      ) : checks.length === 0 ? (
        <div className="glass rounded-xl2 overflow-hidden">
          <div className="text-center py-20">
            <div className="text-6xl mb-4">💵</div>
            <h3 className="text-xl font-semibold mb-2">No checks found</h3>
            <p className="text-white/60">
              {searchQuery || statusFilter
                ? "Try adjusting your filters"
                : "Check payments will appear here"}
            </p>
          </div>
        </div>
      ) : (
        <div className="glass rounded-xl2 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5 border-b border-white/10">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">
                    Check #
                  </th>
                  <th className="px-6 py-4 text-left font-semibold">
                    Invoice
                  </th>
                  <th className="px-6 py-4 text-left font-semibold">
                    Customer
                  </th>
                  <th className="px-6 py-4 text-left font-semibold">
                    Payment Date
                  </th>
                  <th className="px-6 py-4 text-left font-semibold">Amount</th>
                  <th className="px-6 py-4 text-left font-semibold">
                    Check Date
                  </th>
                  <th className="px-6 py-4 text-left font-semibold">
                    Deposited
                  </th>
                  <th className="px-6 py-4 text-left font-semibold">
                    Cleared
                  </th>
                  <th className="px-6 py-4 text-left font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {checks.map((check) => (
                  <tr key={check.id} className="hover:bg-white/5 transition">
                    <td className="px-6 py-4">
                      <span className="font-mono font-medium">
                        {check.check_number || "-"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {check.invoice ? (
                        <span className="font-mono text-sm">
                          {check.invoice.invoice_number}
                        </span>
                      ) : (
                        <span className="text-white/40">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {check.invoice?.customer ? (
                        <div>
                          <p className="font-medium">
                            {check.invoice.customer.first_name}{" "}
                            {check.invoice.customer.last_name}
                          </p>
                          {check.invoice.customer.email && (
                            <p className="text-sm text-white/60">
                              {check.invoice.customer.email}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-white/40">Unknown</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {formatDate(check.payment_date)}
                    </td>
                    <td className="px-6 py-4 font-medium">
                      {formatCurrency(check.amount)}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {formatDate(check.check_date)}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {formatDate(check.deposited_at)}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {formatDate(check.cleared_at)}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(check.check_status || "pending")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-sm text-white/60">Show:</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(parseInt(e.target.value));
                    setPage(1);
                  }}
                  className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm"
                >
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
                <span className="text-xs text-white/50">per page</span>
              </div>
              <div className="text-sm text-white/60">
                Showing {(page - 1) * limit + 1}-
                {Math.min(page * limit, total)} of {total}
              </div>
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
                ← Prev
              </button>
              <div className="px-4 py-2 glass rounded-lg text-sm">
                Page {page} of {totalPages}
              </div>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm transition disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Next →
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
    </div>
  );
}
