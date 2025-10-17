"use client";

import { useState } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { formatCurrency, formatDate } from "@/lib/format";

export default function UnpaidBalancesPage() {
  const { permissions } = useEmployeeAuth();
  const [activeTab, setActiveTab] = useState<"invoices" | "checks">("invoices");
  const [sortBy, setSortBy] = useState<"date" | "customer" | "amount" | "age">("age");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [recordsPerPage, setRecordsPerPage] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);

  const hasAccess = permissions?.unpaid_balance_access !== "none";

  if (!hasAccess) {
    return (
      <div className="text-center py-20">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="text-2xl font-semibold mb-2">Access Restricted</h2>
        <p className="text-white/60">
          You don&apos;t have permission to view unpaid balances
        </p>
      </div>
    );
  }

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const getSortIcon = (field: typeof sortBy) => {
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
      <div>
        <h1 className="text-3xl font-semibold">Unpaid Balance Tracking</h1>
        <p className="text-white/60 mt-1">
          Manage outstanding invoices and check payments
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass rounded-xl2 p-6">
          <p className="text-white/60 text-sm mb-2">Total Due</p>
          <p className="text-3xl font-bold text-red-400">$24,580</p>
        </div>
        <div className="glass rounded-xl2 p-6">
          <p className="text-white/60 text-sm mb-2">1-30 Days</p>
          <p className="text-2xl font-bold text-yellow-400">$8,200</p>
        </div>
        <div className="glass rounded-xl2 p-6">
          <p className="text-white/60 text-sm mb-2">31-60 Days</p>
          <p className="text-2xl font-bold text-orange-400">$6,500</p>
        </div>
        <div className="glass rounded-xl2 p-6">
          <p className="text-white/60 text-sm mb-2">61-90 Days</p>
          <p className="text-2xl font-bold text-red-400">$4,880</p>
        </div>
        <div className="glass rounded-xl2 p-6">
          <p className="text-white/60 text-sm mb-2">90+ Days</p>
          <p className="text-2xl font-bold text-red-600">$5,000</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10">
        <button
          onClick={() => setActiveTab("invoices")}
          className={`px-6 py-3 font-medium transition border-b-2 ${
            activeTab === "invoices"
              ? "border-blue-500 text-white"
              : "border-transparent text-white/60 hover:text-white"
          }`}
        >
          💳 Unpaid Invoices
        </button>
        <button
          onClick={() => setActiveTab("checks")}
          className={`px-6 py-3 font-medium transition border-b-2 ${
            activeTab === "checks"
              ? "border-blue-500 text-white"
              : "border-transparent text-white/60 hover:text-white"
          }`}
        >
          ✅ Pending Checks
        </button>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-white/60">Show:</span>
          <select
            value={recordsPerPage}
            onChange={(e) => setRecordsPerPage(parseInt(e.target.value))}
            className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          >
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="50">50</option>
            <option value="100">100</option>
          </select>
          <span className="text-sm text-white/60">per page</span>
        </div>

        <button className="btn btn-outline btn-sm">
          📧 Send Reminders
        </button>
      </div>

      {/* Table */}
      <div className="glass rounded-xl2 overflow-hidden">
        <div className="text-center py-20">
          <div className="text-8xl mb-6">📋</div>
          <h2 className="text-3xl font-semibold mb-4">Invoice Tracking Coming Soon</h2>
          <p className="text-white/60 text-lg mb-6 max-w-2xl mx-auto">
            Complete unpaid balance management system including:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto text-left">
            <div className="glass rounded-xl p-4">
              <div className="text-3xl mb-2">📊</div>
              <h3 className="font-semibold mb-1">Aging Reports</h3>
              <p className="text-sm text-white/60">
                Track invoices by days past due
              </p>
            </div>
            <div className="glass rounded-xl p-4">
              <div className="text-3xl mb-2">📧</div>
              <h3 className="font-semibold mb-1">Auto Reminders</h3>
              <p className="text-sm text-white/60">
                Send payment reminders via email/SMS
              </p>
            </div>
            <div className="glass rounded-xl p-4">
              <div className="text-3xl mb-2">✅</div>
              <h3 className="font-semibold mb-1">Check Tracking</h3>
              <p className="text-sm text-white/60">
                Monitor checks until deposit clears
              </p>
            </div>
            <div className="glass rounded-xl p-4">
              <div className="text-3xl mb-2">💳</div>
              <h3 className="font-semibold mb-1">Payment Links</h3>
              <p className="text-sm text-white/60">
                Send secure payment links to customers
              </p>
            </div>
            <div className="glass rounded-xl p-4">
              <div className="text-3xl mb-2">📄</div>
              <h3 className="font-semibold mb-1">Export Reports</h3>
              <p className="text-sm text-white/60">
                Download aging reports and summaries
              </p>
            </div>
            <div className="glass rounded-xl p-4">
              <div className="text-3xl mb-2">🔔</div>
              <h3 className="font-semibold mb-1">Notifications</h3>
              <p className="text-sm text-white/60">
                Alerts for bounced checks or overdue
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
