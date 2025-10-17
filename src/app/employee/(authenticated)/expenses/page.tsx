"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import Link from "next/link";
import { logger } from '@/lib/logger';

interface Expense {
  id: string;
  description: string;
  amount: number;
  expense_date: string;
  category: string;
  receipt_url?: string;
  created_at: string;
}

export default function ExpensesPage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  useEffect(() => {
    loadExpenses();
  }, [page, categoryFilter, searchQuery]);

  async function loadExpenses() {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(categoryFilter && { category: categoryFilter }),
        ...(searchQuery && { search: searchQuery }),
      });

      const response = await fetch(`/api/employee/expenses?${params}`);
      if (response.ok) {
        const data = await response.json();
        setExpenses(data.expenses);
        setTotalPages(Math.ceil(data.total / limit));
      } else {
        showToast("Failed to load expenses", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load expenses');
      showToast("Failed to load expenses", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getCategoryBadge = (category: string) => {
    const styles: Record<string, string> = {
      parts: "bg-blue-500/20 text-blue-300",
      equipment: "bg-purple-500/20 text-purple-300",
      payroll: "bg-green-500/20 text-green-300",
      insurance: "bg-yellow-500/20 text-yellow-300",
      vehicle: "bg-red-500/20 text-red-300",
      marketing: "bg-pink-500/20 text-pink-300",
      utilities: "bg-cyan-500/20 text-cyan-300",
      rent: "bg-orange-500/20 text-orange-300",
      other: "bg-gray-500/20 text-gray-400",
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${styles[category] || styles.other}`}>
        {category.charAt(0).toUpperCase() + category.slice(1)}
      </span>
    );
  };

  if (!permissions?.financial_dashboard_access || permissions.financial_dashboard_access === "none") {
    return (
      <div className="glass rounded-xl2 p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
        <p className="text-white/60">You don't have permission to view expenses.</p>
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Expenses</h1>
          <p className="text-white/60 mt-1">Track business expenses</p>
        </div>
        {permissions.financial_dashboard_access !== "read" && (
          <Link href="/employee/expenses/new" className="btn btn-primary">
            + Add Expense
          </Link>
        )}
      </div>

      <div className="glass rounded-xl2 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Search</label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search expenses..."
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            >
              <option value="">All Categories</option>
              <option value="parts">Parts</option>
              <option value="equipment">Equipment</option>
              <option value="payroll">Payroll</option>
              <option value="insurance">Insurance</option>
              <option value="vehicle">Vehicle</option>
              <option value="marketing">Marketing</option>
              <option value="utilities">Utilities</option>
              <option value="rent">Rent</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
      </div>

      <div className="glass rounded-xl2 p-6">
        {expenses.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">💰</div>
            <h3 className="text-xl font-semibold mb-2">No Expenses Found</h3>
            <p className="text-white/60">
              {searchQuery || categoryFilter
                ? "Try adjusting your filters"
                : "Add your first expense to get started"}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-white/10">
                  <tr className="text-left">
                    <th className="pb-3 font-semibold">Date</th>
                    <th className="pb-3 font-semibold">Description</th>
                    <th className="pb-3 font-semibold">Category</th>
                    <th className="pb-3 font-semibold text-right">Amount</th>
                    <th className="pb-3 font-semibold text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {expenses.map((expense) => (
                    <tr key={expense.id} className="hover:bg-white/5 transition">
                      <td className="py-4 text-white/70">{formatDate(expense.expense_date)}</td>
                      <td className="py-4">{expense.description}</td>
                      <td className="py-4">{getCategoryBadge(expense.category)}</td>
                      <td className="py-4 text-right font-medium text-red-400">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="py-4 text-right">
                        {expense.receipt_url ? (
                          <a
                            href={expense.receipt_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:text-blue-300 text-sm"
                          >
                            View
                          </a>
                        ) : (
                          <span className="text-white/40 text-sm">-</span>
                        )}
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
