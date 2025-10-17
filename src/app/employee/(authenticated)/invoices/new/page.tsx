"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';
import type { InvoiceFormData, InvoiceItemType } from "@/types/invoice";

interface Customer {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
}

export default function NewInvoicePage() {
  const router = useRouter();
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [formData, setFormData] = useState<InvoiceFormData>({
    customer_id: "",
    invoice_date: new Date().toISOString().split("T")[0],
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    terms: "Net 30",
    discount_amount: 0,
    discount_percentage: 0,
    notes: "",
    items: [
      {
        item_type: "service",
        description: "",
        quantity: 1,
        unit_price: 0,
        tax_rate: 0,
      },
    ],
  });

  // Load customers
  useEffect(() => {
    loadCustomers();
  }, [searchQuery]);

  async function loadCustomers() {
    try {
      const params = new URLSearchParams({
        limit: "50",
        ...(searchQuery && { search: searchQuery }),
      });

      const response = await fetch(`/api/employee/clients?${params}`);
      if (response.ok) {
        const data = await response.json();
        setCustomers(data.customers);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load customers');
    }
  }

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
        {
          item_type: "service",
          description: "",
          quantity: 1,
          unit_price: 0,
          tax_rate: 0,
        },
      ],
    });
  };

  const removeItem = (index: number) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const calculateItemTotal = (item: any) => {
    return item.quantity * item.unit_price;
  };

  const calculateItemTax = (item: any) => {
    return calculateItemTotal(item) * (item.tax_rate / 100);
  };

  const calculateSubtotal = () => {
    return formData.items.reduce((sum, item) => sum + calculateItemTotal(item), 0);
  };

  const calculateTotalTax = () => {
    return formData.items.reduce((sum, item) => sum + calculateItemTax(item), 0);
  };

  const calculateDiscount = () => {
    const subtotal = calculateSubtotal();
    if (formData.discount_percentage != null && formData.discount_percentage > 0) {
      return subtotal * (formData.discount_percentage / 100);
    }
    return formData.discount_amount ?? 0;
  };

  const calculateGrandTotal = () => {
    return calculateSubtotal() + calculateTotalTax() - calculateDiscount();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.customer_id) {
      showToast("Please select a customer", "error");
      return;
    }

    if (formData.items.length === 0) {
      showToast("Please add at least one item", "error");
      return;
    }

    if (formData.items.some((item) => !item.description || item.quantity <= 0 || item.unit_price < 0)) {
      showToast("Please fill in all item details", "error");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/employee/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error("Failed to create invoice");
      }

      const data = await response.json();
      showToast("Invoice created successfully", "success");
      router.push(`/employee/invoices/${data.invoice.id}`);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create invoice');
      showToast("Failed to create invoice", "error");
    } finally {
      setIsLoading(false);
    }
  };

  if (!permissions?.financial_dashboard_access || permissions.financial_dashboard_access === "none") {
    return (
      <div className="glass rounded-xl2 p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
        <p className="text-white/60">You don't have permission to create invoices.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Create Invoice</h1>
          <p className="text-white/60 mt-1">Generate a new customer invoice</p>
        </div>
        <button
          onClick={() => router.back()}
          className="btn btn-outline"
        >
          ← Back
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer & Dates */}
        <div className="glass rounded-xl2 p-6 space-y-4">
          <h2 className="text-xl font-semibold mb-4">Invoice Details</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer */}
            <div>
              <label className="block text-sm font-medium mb-2">Customer *</label>
              <select
                value={formData.customer_id}
                onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              >
                <option value="">Select customer...</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.first_name} {customer.last_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Terms */}
            <div>
              <label className="block text-sm font-medium mb-2">Payment Terms</label>
              <select
                value={formData.terms}
                onChange={(e) => setFormData({ ...formData, terms: e.target.value })}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              >
                <option value="Due on Receipt">Due on Receipt</option>
                <option value="Net 15">Net 15</option>
                <option value="Net 30">Net 30</option>
                <option value="Net 60">Net 60</option>
                <option value="Net 90">Net 90</option>
              </select>
            </div>

            {/* Invoice Date */}
            <div>
              <label className="block text-sm font-medium mb-2">Invoice Date *</label>
              <input
                type="date"
                value={formData.invoice_date}
                onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              />
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-sm font-medium mb-2">Due Date *</label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              />
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="glass rounded-xl2 p-6 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Line Items</h2>
            <button
              type="button"
              onClick={addItem}
              className="btn btn-outline btn--sm"
            >
              + Add Item
            </button>
          </div>

          <div className="space-y-4">
            {formData.items.map((item, index) => (
              <div key={index} className="p-4 bg-white/5 rounded-xl space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                  {/* Type */}
                  <div>
                    <label className="block text-sm font-medium mb-1">Type</label>
                    <select
                      value={item.item_type}
                      onChange={(e) => updateItem(index, "item_type", e.target.value)}
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm"
                    >
                      <option value="service">Service</option>
                      <option value="labor">Labor</option>
                      <option value="part">Part</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  {/* Description */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-1">Description *</label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(index, "description", e.target.value)}
                      placeholder="Item description..."
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm"
                      required
                    />
                  </div>

                  {/* Quantity */}
                  <div>
                    <label className="block text-sm font-medium mb-1">Qty *</label>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, "quantity", parseFloat(e.target.value) || 1)}
                      min="0.01"
                      step="0.01"
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm"
                      required
                    />
                  </div>

                  {/* Unit Price */}
                  <div>
                    <label className="block text-sm font-medium mb-1">Price *</label>
                    <input
                      type="number"
                      value={item.unit_price}
                      onChange={(e) => updateItem(index, "unit_price", parseFloat(e.target.value) || 0)}
                      min="0"
                      step="0.01"
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm"
                      required
                    />
                  </div>

                  {/* Tax Rate */}
                  <div>
                    <label className="block text-sm font-medium mb-1">Tax %</label>
                    <input
                      type="number"
                      value={item.tax_rate}
                      onChange={(e) => updateItem(index, "tax_rate", parseFloat(e.target.value) || 0)}
                      min="0"
                      max="100"
                      step="0.1"
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <div className="text-sm text-white/60">
                    Subtotal: {formatCurrency(calculateItemTotal(item))} |
                    Tax: {formatCurrency(calculateItemTax(item))} |
                    Total: {formatCurrency(calculateItemTotal(item) + calculateItemTax(item))}
                  </div>
                  {formData.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="text-red-400 hover:text-red-300 text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Discount & Notes */}
        <div className="glass rounded-xl2 p-6 space-y-4">
          <h2 className="text-xl font-semibold mb-4">Additional Details</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Discount Amount */}
            <div>
              <label className="block text-sm font-medium mb-2">Discount Amount ($)</label>
              <input
                type="number"
                value={formData.discount_amount}
                onChange={(e) => setFormData({ ...formData, discount_amount: parseFloat(e.target.value) || 0, discount_percentage: 0 })}
                min="0"
                step="0.01"
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              />
            </div>

            {/* Discount Percentage */}
            <div>
              <label className="block text-sm font-medium mb-2">Discount Percentage (%)</label>
              <input
                type="number"
                value={formData.discount_percentage}
                onChange={(e) => setFormData({ ...formData, discount_percentage: parseFloat(e.target.value) || 0, discount_amount: 0 })}
                min="0"
                max="100"
                step="0.1"
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              placeholder="Additional notes or terms..."
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition resize-none"
            />
          </div>
        </div>

        {/* Totals Summary */}
        <div className="glass rounded-xl2 p-6">
          <h2 className="text-xl font-semibold mb-4">Invoice Summary</h2>

          <div className="space-y-2">
            <div className="flex justify-between text-white/80">
              <span>Subtotal:</span>
              <span>{formatCurrency(calculateSubtotal())}</span>
            </div>
            <div className="flex justify-between text-white/80">
              <span>Tax:</span>
              <span>{formatCurrency(calculateTotalTax())}</span>
            </div>
            {((formData.discount_amount ?? 0) > 0 || (formData.discount_percentage ?? 0) > 0) && (
              <div className="flex justify-between text-green-400">
                <span>Discount:</span>
                <span>-{formatCurrency(calculateDiscount())}</span>
              </div>
            )}
            <div className="flex justify-between text-xl font-bold pt-2 border-t border-white/20">
              <span>Total:</span>
              <span>{formatCurrency(calculateGrandTotal())}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Creating..." : "Create Invoice"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="btn btn-outline"
            disabled={isLoading}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
