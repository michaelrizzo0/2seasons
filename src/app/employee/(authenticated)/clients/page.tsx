"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { formatPhone } from "@/lib/format";
import { TableSkeleton } from "@/components/employee/Skeletons";
import { logger } from '@/lib/logger';

interface Customer {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  customer_since: string;
  addresses: { count: number }[];
  bookings: { count: number }[];
}

export default function ClientsPage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const canWrite = permissions?.client_database_access === "write" || permissions?.client_database_access === "admin";

  // Load customers
  useEffect(() => {
    loadCustomers();
  }, [page, limit, searchQuery, sortBy, sortOrder]);

  async function loadCustomers() {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        search: searchQuery,
        sortBy,
        sortOrder
      });

      const response = await fetch(`/api/employee/clients?${params}`);

      if (!response.ok) {
        throw new Error("Failed to load clients");
      }

      const data = await response.json();
      setCustomers(data.customers);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load clients');
      showToast("Failed to load clients", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const getSortIcon = (field: string) => {
    if (sortBy !== field) {
      return (
        <svg className="w-4 h-4 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }

    return sortOrder === "asc" ? (
      <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Clients</h1>
          <p className="text-white/60 mt-1">
            {total} total {total === 1 ? "client" : "clients"}
          </p>
        </div>

        {canWrite && (
          <Link href="/employee/clients/new" className="btn btn-primary">
            + Add Client
          </Link>
        )}
      </div>

      {/* Search and Filters */}
      <div className="glass rounded-xl2 p-6">
        {/* Search Bar */}
        <div className="relative max-w-2xl">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1); // Reset to first page on search
            }}
            placeholder="Search by name, email, phone, or address..."
            className="w-full px-4 py-3 pl-12 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
          />
          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>

      {/* Client Table */}
      {isLoading ? (
        <TableSkeleton rows={limit} />
      ) : customers.length === 0 ? (
        <div className="glass rounded-xl2 overflow-hidden">
          <div className="text-center py-20">
            <div className="text-6xl mb-4">👥</div>
            <h3 className="text-xl font-semibold mb-2">No clients found</h3>
            <p className="text-white/60">
              {searchQuery ? "Try a different search term" : "Add your first client to get started"}
            </p>
          </div>
        </div>
      ) : (
        <div className="glass rounded-xl2 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-white/5 border-b border-white/10">
                  <tr>
                    <th className="px-6 py-4 text-left">
                      <button
                        onClick={() => handleSort("first_name")}
                        className="flex items-center gap-2 font-semibold hover:text-blue-400 transition"
                      >
                        Name
                        {getSortIcon("first_name")}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-left">
                      <button
                        onClick={() => handleSort("email")}
                        className="flex items-center gap-2 font-semibold hover:text-blue-400 transition"
                      >
                        Contact
                        {getSortIcon("email")}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-center">
                      <span className="font-semibold">Addresses</span>
                    </th>
                    <th className="px-6 py-4 text-center">
                      <span className="font-semibold">Bookings</span>
                    </th>
                    <th className="px-6 py-4 text-center">
                      <button
                        onClick={() => handleSort("customer_since")}
                        className="flex items-center gap-2 font-semibold hover:text-blue-400 transition mx-auto"
                      >
                        Customer Since
                        {getSortIcon("customer_since")}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-center">
                      <span className="font-semibold">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {customers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-white/5 transition cursor-pointer">
                      <td className="px-6 py-4">
                        <Link href={`/employee/clients/${customer.id}`} className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-semibold">
                            {customer.first_name[0]}{customer.last_name[0]}
                          </div>
                          <div>
                            <p className="font-medium">
                              {customer.first_name} {customer.last_name}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-6 py-4">
                        <Link href={`/employee/clients/${customer.id}`} className="block">
                          <div className="space-y-1">
                            {customer.email && (
                              <p className="text-sm text-white/80">{customer.email}</p>
                            )}
                            {customer.phone && (
                              <p className="text-sm text-white/80">{formatPhone(customer.phone)}</p>
                            )}
                          </div>
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Link href={`/employee/clients/${customer.id}`} className="inline-block">
                          <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-lg text-sm">
                            {customer.addresses?.[0]?.count || 0}
                          </span>
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Link href={`/employee/clients/${customer.id}`} className="inline-block">
                          <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-lg text-sm">
                            {customer.bookings?.[0]?.count || 0}
                          </span>
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-white/70">
                        <Link href={`/employee/clients/${customer.id}`} className="block">
                          {new Date(customer.customer_since).toLocaleDateString()}
                        </Link>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          {customer.email && (
                            <a
                              href={`mailto:${customer.email}`}
                              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-sm transition"
                              title="Send email"
                              onClick={(e) => e.stopPropagation()}
                            >
                              ✉️
                            </a>
                          )}
                          {customer.phone && (
                            <a
                              href={`tel:${customer.phone}`}
                              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-sm transition"
                              title="Call"
                              onClick={(e) => e.stopPropagation()}
                            >
                              📞
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-3 sm:px-6 py-4 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm text-white/60 whitespace-nowrap">Show:</span>
                  <select
                    value={limit}
                    onChange={(e) => {
                      setLimit(parseInt(e.target.value));
                      setPage(1);
                    }}
                    className="px-2 sm:px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-xs sm:text-sm"
                  >
                    <option value="10">10</option>
                    <option value="20">20</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                  </select>
                  <span className="text-xs sm:text-sm text-white/60 whitespace-nowrap">per page</span>
                </div>
                <div className="text-xs sm:text-sm text-white/60">
                  Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, total)} of {total}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1 sm:gap-2 w-full sm:w-auto">
                <button
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                  className="px-2 sm:px-3 py-1.5 sm:py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs sm:text-sm transition disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  First
                </button>
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-2 sm:px-3 py-1.5 sm:py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs sm:text-sm transition disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  ← Prev
                </button>

                <div className="px-2 sm:px-4 py-1.5 sm:py-2 glass rounded-lg text-xs sm:text-sm whitespace-nowrap">
                  Page {page} of {totalPages}
                </div>

                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="px-2 sm:px-3 py-1.5 sm:py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs sm:text-sm transition disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  Next →
                </button>
                <button
                  onClick={() => setPage(totalPages)}
                  disabled={page === totalPages}
                  className="px-2 sm:px-3 py-1.5 sm:py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs sm:text-sm transition disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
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
