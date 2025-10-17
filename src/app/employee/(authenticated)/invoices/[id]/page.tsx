"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';
import type { Invoice } from "@/types/invoice";

export default function InvoiceDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadInvoice();
  }, [params.id]);

  async function loadInvoice() {
    try {
      const response = await fetch(`/api/employee/invoices/${params.id}`);
      if (response.ok) {
        const data = await response.json();
        setInvoice(data.invoice);
      } else {
        showToast("Invoice not found", "error");
        router.push("/employee/invoices");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load invoice');
      showToast("Failed to load invoice", "error");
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

  const getStatusBadge = (status: string) => {
    const styles = {
      paid: "bg-green-500/20 text-green-300",
      partial: "bg-yellow-500/20 text-yellow-300",
      unpaid: "bg-blue-500/20 text-blue-300",
      overdue: "bg-red-500/20 text-red-300",
      void: "bg-gray-500/20 text-gray-400",
    };

    return (
      <span className={`px-4 py-2 rounded-lg text-sm font-medium ${styles[status as keyof typeof styles] || styles.unpaid}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="glass rounded-xl2 p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Invoice Not Found</h2>
        <Link href="/employee/invoices" className="btn btn-primary mt-4">
          Back to Invoices
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Invoice {invoice.invoice_number}</h1>
          <p className="text-white/60 mt-1">
            Created {formatDate(invoice.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {getStatusBadge(invoice.status)}
          <Link href="/employee/invoices" className="btn btn-outline">
            ← Back
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Invoice Details */}
          <div className="glass rounded-xl2 p-6">
            <h2 className="text-xl font-semibold mb-4">Invoice Information</h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-white/60 mb-1">Customer</div>
                {invoice.customer ? (
                  <div>
                    <div className="font-medium">
                      {invoice.customer.first_name} {invoice.customer.last_name}
                    </div>
                    {invoice.customer.email && (
                      <div className="text-sm text-white/70">{invoice.customer.email}</div>
                    )}
                    {invoice.customer.phone && (
                      <div className="text-sm text-white/70">{invoice.customer.phone}</div>
                    )}
                  </div>
                ) : (
                  <div className="text-white/40">Unknown</div>
                )}
              </div>

              <div>
                <div className="text-sm text-white/60 mb-1">Dates</div>
                <div className="text-sm">
                  <div>Invoice: {formatDate(invoice.invoice_date)}</div>
                  <div>Due: {formatDate(invoice.due_date)}</div>
                  {invoice.paid_at && <div>Paid: {formatDate(invoice.paid_at)}</div>}
                </div>
              </div>

              <div>
                <div className="text-sm text-white/60 mb-1">Terms</div>
                <div className="font-medium">{invoice.terms}</div>
              </div>

              <div>
                <div className="text-sm text-white/60 mb-1">Amount</div>
                <div className="text-2xl font-bold">{formatCurrency(invoice.total)}</div>
                {invoice.amount_paid > 0 && (
                  <div className="text-sm text-green-400">
                    Paid: {formatCurrency(invoice.amount_paid)}
                  </div>
                )}
                {invoice.total - invoice.amount_paid > 0 && (
                  <div className="text-sm text-red-400">
                    Due: {formatCurrency(invoice.total - invoice.amount_paid)}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="glass rounded-xl2 p-6">
            <h2 className="text-xl font-semibold mb-4">Line Items</h2>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-white/10">
                  <tr className="text-left">
                    <th className="pb-3 font-semibold">Description</th>
                    <th className="pb-3 font-semibold text-right">Qty</th>
                    <th className="pb-3 font-semibold text-right">Price</th>
                    <th className="pb-3 font-semibold text-right">Tax</th>
                    <th className="pb-3 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {invoice.items?.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3">
                        <div>
                          <div className="font-medium">{item.description}</div>
                          <div className="text-xs text-white/50 capitalize">{item.item_type}</div>
                        </div>
                      </td>
                      <td className="py-3 text-right">{item.quantity}</td>
                      <td className="py-3 text-right">{formatCurrency(item.unit_price)}</td>
                      <td className="py-3 text-right">
                        {item.tax_rate > 0 ? `${item.tax_rate}%` : "-"}
                        {item.tax_amount > 0 && (
                          <div className="text-xs text-white/60">{formatCurrency(item.tax_amount)}</div>
                        )}
                      </td>
                      <td className="py-3 text-right font-medium">{formatCurrency(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="mt-6 pt-6 border-t border-white/10 space-y-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{formatCurrency(invoice.subtotal)}</span>
              </div>
              {invoice.tax > 0 && (
                <div className="flex justify-between">
                  <span>Tax:</span>
                  <span>{formatCurrency(invoice.tax)}</span>
                </div>
              )}
              {invoice.discount_amount > 0 && (
                <div className="flex justify-between text-green-400">
                  <span>Discount:</span>
                  <span>-{formatCurrency(invoice.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-xl font-bold pt-2 border-t border-white/20">
                <span>Total:</span>
                <span>{formatCurrency(invoice.total)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div className="glass rounded-xl2 p-6">
              <h2 className="text-xl font-semibold mb-2">Notes</h2>
              <p className="text-white/80 whitespace-pre-wrap">{invoice.notes}</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Actions */}
          <div className="glass rounded-xl2 p-6">
            <h3 className="font-semibold mb-4">Actions</h3>
            <div className="space-y-2">
              <button className="w-full btn btn-primary">
                📄 Download PDF
              </button>
              <button className="w-full btn btn-outline">
                ✉️ Email Invoice
              </button>
              {invoice.status !== "paid" && invoice.status !== "void" && (
                <button className="w-full btn btn-outline">
                  💰 Record Payment
                </button>
              )}
            </div>
          </div>

          {/* Activity */}
          {invoice.activity && invoice.activity.length > 0 && (
            <div className="glass rounded-xl2 p-6">
              <h3 className="font-semibold mb-4">Activity</h3>
              <div className="space-y-3">
                {invoice.activity.slice(0, 5).map((activity) => (
                  <div key={activity.id} className="text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                      <span className="capitalize">{activity.action.replace("_", " ")}</span>
                    </div>
                    <div className="text-xs text-white/50 ml-4 mt-1">
                      {formatDate(activity.created_at)}
                      {activity.employee && ` by ${activity.employee.first_name} ${activity.employee.last_name}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Payment History */}
          {invoice.payments && invoice.payments.length > 0 && (
            <div className="glass rounded-xl2 p-6">
              <h3 className="font-semibold mb-4">Payments</h3>
              <div className="space-y-3">
                {invoice.payments.map((payment) => (
                  <div key={payment.id} className="flex justify-between items-center text-sm">
                    <div>
                      <div className="font-medium">{formatCurrency(payment.amount)}</div>
                      <div className="text-xs text-white/60">
                        {formatDate(payment.applied_at)}
                      </div>
                    </div>
                    {payment.payment && (
                      <div className="text-xs text-white/70 capitalize">
                        {payment.payment.payment_method}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
