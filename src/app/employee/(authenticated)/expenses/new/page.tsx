"use client";

import { useState } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { useRouter } from "next/navigation";
import { logger } from '@/lib/logger';

export default function NewExpensePage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    description: "",
    amount: "",
    expense_date: new Date().toISOString().split("T")[0],
    category: "parts",
    receipt_url: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/employee/expenses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          amount: parseFloat(formData.amount),
        }),
      });

      if (response.ok) {
        showToast("Expense added successfully", "success");
        router.push("/employee/expenses");
      } else {
        showToast("Failed to add expense", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to add expense');
      showToast("Failed to add expense", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!permissions?.financial_dashboard_access || permissions.financial_dashboard_access === "none") {
    return (
      <div className="glass rounded-xl2 p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
        <p className="text-white/60">You don't have permission to add expenses.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Add New Expense</h1>
        <p className="text-white/60 mt-1">Record a business expense</p>
      </div>

      <form onSubmit={handleSubmit} className="glass rounded-xl2 p-6 space-y-6">
        <div>
          <label htmlFor="description" className="block text-sm font-medium mb-2">
            Description *
          </label>
          <input
            type="text"
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            required
            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            placeholder="Enter expense description"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="amount" className="block text-sm font-medium mb-2">
              Amount *
            </label>
            <input
              type="number"
              id="amount"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              required
              min="0"
              step="0.01"
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              placeholder="0.00"
            />
          </div>

          <div>
            <label htmlFor="expense_date" className="block text-sm font-medium mb-2">
              Date *
            </label>
            <input
              type="date"
              id="expense_date"
              value={formData.expense_date}
              onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
              required
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            />
          </div>
        </div>

        <div>
          <label htmlFor="category" className="block text-sm font-medium mb-2">
            Category *
          </label>
          <select
            id="category"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            required
            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
          >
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

        <div>
          <label htmlFor="receipt_url" className="block text-sm font-medium mb-2">
            Receipt URL
          </label>
          <input
            type="url"
            id="receipt_url"
            value={formData.receipt_url}
            onChange={(e) => setFormData({ ...formData, receipt_url: e.target.value })}
            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            placeholder="https://..."
          />
        </div>

        <div className="flex items-center gap-4 pt-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Adding..." : "Add Expense"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="btn btn-outline"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
