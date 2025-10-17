"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { TableSkeleton } from "@/components/employee/Skeletons";
import { logger } from '@/lib/logger';
import type { Invoice } from "@/types/invoice";

export default function InvoicesPage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  const canWrite = permissions?.financial_dashboard_access === "write" || permissions?.financial_dashboard_access === "admin";

  // Load invoices
  useEffect(() => {
    loadInvoices();
  }, [page, limit, statusFilter, searchQuery]);

  async function loadInvoices() {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(statusFilter && { status: statusFilter }),
        ...(searchQuery && { search: searchQuery }),
      });

      const response = await fetch(`/api/employee/invoices?${params}`);

      if (!response.ok) {
        throw new Error("Failed to load invoices");
      }

      const data = await response.json();
      setInvoices(data.invoices);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load invoices');
      showToast("Failed to load invoices", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      paid: "bg-green-500/20 text-green-300",
      partial: "bg-yellow-500/20 text-yellow-300",
      unpaid: "bg-blue-500/20 text-blue-300",
      overdue: "bg-red-500/20 text-red-300",
      void: "bg-gray-500/20 text-gray-400",
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-sm font-medium ${styles[status as keyof typeof styles] || styles.unpaid}`}>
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Invoices</h1>
          <p className="text-white/60 mt-1">
            {total} total {total === 1 ? "invoice" : "invoices"}
          </p>
        </div>

        {canWrite && (
          <Link href="/employee/invoices/new" className="btn btn-primary">
            + Create Invoice
          </Link>
        )}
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
              placeholder="Invoice number..."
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
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partially Paid</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
              <option value="void">Void</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoice Table */}
      {isLoading ? (
        <TableSkeleton rows={limit} />
      ) : invoices.length === 0 ? (
        <div className="glass rounded-xl2 overflow-hidden">
          <div className="text-center py-20">
            <div className="text-6xl mb-4">💰</div>
            <h3 className="text-xl font-semibold mb-2">No invoices found</h3>
            <p className="text-white/60">
              {searchQuery || statusFilter ? "Try adjusting your filters" : "Create your first invoice to get started"}
            </p>
          </div>
        </div>
      ) : (
        <div className="glass rounded-xl2 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white/5 border-b border-white/10">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">Invoice #</th>
                  <th className="px-6 py-4 text-left font-semibold">Customer</th>
                  <th className="px-6 py-4 text-left font-semibold">Date</th>
                  <th className="px-6 py-4 text-left font-semibold">Due Date</th>
                  <th className="px-6 py-4 text-left font-semibold">Amount</th>
                  <th className="px-6 py-4 text-left font-semibold">Paid</th>
                  <th className="px-6 py-4 text-left font-semibold">Status</th>
                  <th className="px-6 py-4 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-white/5 transition">
                    <td className="px-6 py-4">
                      <span className="font-mono font-medium">{invoice.invoice_number}</span>
                    </td>
                    <td className="px-6 py-4">
                      {invoice.customer ? (
                        <div>
                          <p className="font-medium">
                            {invoice.customer.first_name} {invoice.customer.last_name}
                          </p>
                          {invoice.customer.email && (
                            <p className="text-sm text-white/60">{invoice.customer.email}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-white/40">Unknown</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm">{formatDate(invoice.invoice_date)}</td>
                    <td className="px-6 py-4 text-sm">{formatDate(invoice.due_date)}</td>
                    <td className="px-6 py-4 font-medium">{formatCurrency(invoice.total)}</td>
                    <td className="px-6 py-4 text-sm">
                      {invoice.amount_paid > 0 ? formatCurrency(invoice.amount_paid) : "-"}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(invoice.status)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          href={`/employee/invoices/${invoice.id}`}
                          className="px-3 py-1.5 bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 rounded-lg text-sm transition"
                        >
                          View
                        </Link>
                      </div>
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
                Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, total)} of {total}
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
