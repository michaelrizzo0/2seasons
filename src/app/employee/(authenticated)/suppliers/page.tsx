"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/components/Toast";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import Link from "next/link";
import { logger } from '@/lib/logger';

interface Supplier {
  id: string;
  company_name: string;
  brand?: string;
  salesperson_name?: string;
  salesperson_email?: string;
  salesperson_phone?: string;
  main_phone?: string;
  main_email?: string;
  website?: string;
  city?: string;
  state?: string;
  payment_terms?: string;
  notes?: string;
}

export default function SuppliersPage() {
  const { showToast } = useToast();
  const { permissions } = useEmployeeAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  useEffect(() => {
    loadSuppliers();
  }, [page, searchQuery]);

  async function loadSuppliers() {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(searchQuery && { search: searchQuery }),
      });

      const response = await fetch(`/api/employee/suppliers?${params}`);
      if (response.ok) {
        const data = await response.json();
        setSuppliers(data.suppliers);
        setTotalPages(Math.ceil(data.total / limit));
      } else {
        showToast("Failed to load suppliers", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load suppliers');
      showToast("Failed to load suppliers", "error");
    } finally {
      setIsLoading(false);
    }
  }

  if (!permissions?.equipment_database_access || permissions.equipment_database_access === "none") {
    return (
      <div className="glass rounded-xl2 p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
        <p className="text-white/60">You don't have permission to view suppliers.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Supplier Database</h1>
          <p className="text-white/60 mt-1">
            Manage HVAC equipment suppliers and vendors
          </p>
        </div>
        <Link href="/employee/suppliers/new" className="btn btn-primary">+ Add Supplier</Link>
      </div>

      {/* Search */}
      <div className="glass rounded-xl2 p-6">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by company name, brand, or salesperson..."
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

      {/* Suppliers Table */}
      <div className="glass rounded-xl2 p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          </div>
        ) : suppliers.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🏢</div>
            <h3 className="text-xl font-semibold mb-2">No Suppliers Found</h3>
            <p className="text-white/60">
              {searchQuery
                ? "Try adjusting your search"
                : "Add your first supplier to get started"}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-white/10">
                  <tr className="text-left">
                    <th className="pb-3 font-semibold">Company</th>
                    <th className="pb-3 font-semibold">Brand</th>
                    <th className="pb-3 font-semibold">Salesperson</th>
                    <th className="pb-3 font-semibold">Contact</th>
                    <th className="pb-3 font-semibold">Location</th>
                    <th className="pb-3 font-semibold">Terms</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {suppliers.map((supplier) => (
                    <tr key={supplier.id} className="hover:bg-white/5 transition">
                      <td className="py-4">
                        <div className="font-medium">{supplier.company_name}</div>
                        {supplier.website && (
                          <a
                            href={supplier.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-400 hover:text-blue-300"
                          >
                            Visit website →
                          </a>
                        )}
                      </td>
                      <td className="py-4 text-white/70">
                        {supplier.brand || "-"}
                      </td>
                      <td className="py-4">
                        {supplier.salesperson_name ? (
                          <div>
                            <div className="font-medium text-sm">
                              {supplier.salesperson_name}
                            </div>
                            {supplier.salesperson_email && (
                              <a
                                href={`mailto:${supplier.salesperson_email}`}
                                className="text-xs text-blue-400 hover:text-blue-300"
                              >
                                {supplier.salesperson_email}
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-white/40">-</span>
                        )}
                      </td>
                      <td className="py-4">
                        {supplier.main_phone ? (
                          <div>
                            <div className="text-sm">{supplier.main_phone}</div>
                            {supplier.main_email && (
                              <a
                                href={`mailto:${supplier.main_email}`}
                                className="text-xs text-blue-400 hover:text-blue-300"
                              >
                                {supplier.main_email}
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-white/40">-</span>
                        )}
                      </td>
                      <td className="py-4 text-white/70">
                        {supplier.city && supplier.state
                          ? `${supplier.city}, ${supplier.state}`
                          : "-"}
                      </td>
                      <td className="py-4 text-white/70">
                        {supplier.payment_terms || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-6 pt-6 border-t border-white/10">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn btn-outline btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-sm text-white/60">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn btn-outline btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
