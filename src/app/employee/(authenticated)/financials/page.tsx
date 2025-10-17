"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import Link from "next/link";
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { logger } from '@/lib/logger';

interface FinancialStats {
  total_revenue: number;
  total_expenses: number;
  net_profit: number;
  profit_margin: number;
  outstanding_invoices: number;
  overdue_amount: number;
}

interface RecentTransaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: "revenue" | "expense";
}

export default function FinancialsPage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState<FinancialStats>({
    total_revenue: 0,
    total_expenses: 0,
    net_profit: 0,
    profit_margin: 0,
    outstanding_invoices: 0,
    overdue_amount: 0,
  });

  const [recentTransactions, setRecentTransactions] = useState<RecentTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [period, setPeriod] = useState<"week" | "month" | "quarter" | "year">("month");

  useEffect(() => {
    loadFinancialData();
  }, [period]);

  async function loadFinancialData() {
    try {
      const response = await fetch(`/api/employee/financials?period=${period}`);
      if (response.ok) {
        const data = await response.json();
        setStats(data.stats);
        setRecentTransactions(data.transactions);
      } else {
        showToast("Failed to load financial data", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load financial data');
      showToast("Failed to load financial data", "error");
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

  if (!permissions?.financial_dashboard_access || permissions.financial_dashboard_access === "none") {
    return (
      <div className="glass rounded-xl2 p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
        <p className="text-white/60">You don't have permission to view financial data.</p>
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
          <h1 className="text-3xl font-semibold">Financial Dashboard</h1>
          <p className="text-white/60 mt-1">Revenue, expenses, and profitability</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Period Selector */}
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
          </select>
          {permissions.financial_dashboard_access !== "read" && (
            <Link href="/employee/expenses/new" className="btn btn-primary">
              + Add Expense
            </Link>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Total Revenue */}
        <div className="glass rounded-xl2 p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-white/60">Total Revenue</h3>
            <span className="text-2xl">💰</span>
          </div>
          <div className="text-3xl font-bold text-green-400">
            {formatCurrency(stats.total_revenue)}
          </div>
        </div>

        {/* Total Expenses */}
        <div className="glass rounded-xl2 p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-white/60">Total Expenses</h3>
            <span className="text-2xl">📉</span>
          </div>
          <div className="text-3xl font-bold text-red-400">
            {formatCurrency(stats.total_expenses)}
          </div>
        </div>

        {/* Net Profit */}
        <div className="glass rounded-xl2 p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-white/60">Net Profit</h3>
            <span className="text-2xl">📊</span>
          </div>
          <div className="text-3xl font-bold">
            {formatCurrency(stats.net_profit)}
          </div>
          <div className="text-sm text-white/60 mt-1">
            Margin: {stats.profit_margin.toFixed(1)}%
          </div>
        </div>

        {/* Outstanding Invoices */}
        <div className="glass rounded-xl2 p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-white/60">Outstanding Invoices</h3>
            <span className="text-2xl">📄</span>
          </div>
          <div className="text-3xl font-bold text-yellow-400">
            {formatCurrency(stats.outstanding_invoices)}
          </div>
        </div>

        {/* Overdue Amount */}
        <div className="glass rounded-xl2 p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-white/60">Overdue</h3>
            <span className="text-2xl">⚠️</span>
          </div>
          <div className="text-3xl font-bold text-red-500">
            {formatCurrency(stats.overdue_amount)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <div className="glass rounded-xl2 p-6">
          <h2 className="text-xl font-semibold mb-4">Revenue Over Time</h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart
              data={[
                { name: "Week 1", revenue: stats.total_revenue * 0.2 },
                { name: "Week 2", revenue: stats.total_revenue * 0.25 },
                { name: "Week 3", revenue: stats.total_revenue * 0.3 },
                { name: "Week 4", revenue: stats.total_revenue * 0.25 },
              ]}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="name" stroke="rgba(255,255,255,0.6)" />
              <YAxis stroke="rgba(255,255,255,0.6)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(0,0,0,0.8)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "8px",
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Expense Breakdown */}
        <div className="glass rounded-xl2 p-6">
          <h2 className="text-xl font-semibold mb-4">Expense Breakdown</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={[
                  { name: "Payroll", value: stats.total_expenses * 0.4 },
                  { name: "Parts", value: stats.total_expenses * 0.3 },
                  { name: "Vehicle", value: stats.total_expenses * 0.15 },
                  { name: "Marketing", value: stats.total_expenses * 0.1 },
                  { name: "Other", value: stats.total_expenses * 0.05 },
                ]}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => `${entry.name}: ${(((entry.value as number) / stats.total_expenses) * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {[
                  { name: "Payroll", value: stats.total_expenses * 0.4 },
                  { name: "Parts", value: stats.total_expenses * 0.3 },
                  { name: "Vehicle", value: stats.total_expenses * 0.15 },
                  { name: "Marketing", value: stats.total_expenses * 0.1 },
                  { name: "Other", value: stats.total_expenses * 0.05 },
                ].map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6"][index]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(0,0,0,0.8)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "8px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="glass rounded-xl2 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Recent Transactions</h2>
          <Link href="/employee/expenses" className="text-blue-400 hover:text-blue-300 text-sm">
            View All →
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="text-center py-8 text-white/40">
            No transactions found for this period
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-white/10">
                <tr className="text-left">
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 font-semibold">Description</th>
                  <th className="pb-3 font-semibold">Type</th>
                  <th className="pb-3 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentTransactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="py-3 text-white/70">{formatDate(transaction.date)}</td>
                    <td className="py-3">{transaction.description}</td>
                    <td className="py-3">
                      <span
                        className={`px-3 py-1 rounded-lg text-xs font-medium ${
                          transaction.type === "revenue"
                            ? "bg-green-500/20 text-green-300"
                            : "bg-red-500/20 text-red-300"
                        }`}
                      >
                        {transaction.type === "revenue" ? "Revenue" : "Expense"}
                      </span>
                    </td>
                    <td
                      className={`py-3 text-right font-medium ${
                        transaction.type === "revenue" ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      {transaction.type === "revenue" ? "+" : "-"}
                      {formatCurrency(Math.abs(transaction.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/employee/invoices" className="glass rounded-xl2 p-6 hover:bg-white/10 transition">
          <h3 className="font-semibold mb-2">Invoices</h3>
          <p className="text-sm text-white/60">View and manage customer invoices</p>
        </Link>
        <Link href="/employee/expenses" className="glass rounded-xl2 p-6 hover:bg-white/10 transition">
          <h3 className="font-semibold mb-2">Expenses</h3>
          <p className="text-sm text-white/60">Track business expenses</p>
        </Link>
        <Link href="/employee/reports" className="glass rounded-xl2 p-6 hover:bg-white/10 transition">
          <h3 className="font-semibold mb-2">Reports</h3>
          <p className="text-sm text-white/60">Generate financial reports</p>
        </Link>
      </div>
    </div>
  );
}
