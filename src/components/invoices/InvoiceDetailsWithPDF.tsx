"use client";

/**
 * Invoice Details Component with PDF Integration
 * Example component showing how to integrate InvoicePDFPreview
 * into an invoice details page
 */

import { useState } from 'react';
import InvoicePDFPreview, { InvoicePDFActions } from './InvoicePDFPreview';
import type { Invoice } from '@/types/invoice';

interface InvoiceDetailsWithPDFProps {
  invoice: Invoice;
}

export default function InvoiceDetailsWithPDF({ invoice }: InvoiceDetailsWithPDFProps) {
  const [showPDFPreview, setShowPDFPreview] = useState(false);

  return (
    <div className="space-y-6">
      {/* Invoice Header with PDF Actions */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Invoice #{invoice.invoice_number}
            </h1>
            <p className="text-gray-600 mt-1">
              Issued on {new Date(invoice.invoice_date).toLocaleDateString()}
            </p>
          </div>

          {/* PDF Action Buttons */}
          <InvoicePDFActions
            invoiceId={invoice.id}
            invoiceNumber={invoice.invoice_number}
            onPreview={() => setShowPDFPreview(true)}
          />
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-4">
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
              invoice.status === 'paid'
                ? 'bg-green-100 text-green-800'
                : invoice.status === 'overdue'
                ? 'bg-red-100 text-red-800'
                : invoice.status === 'partial'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-yellow-100 text-yellow-800'
            }`}
          >
            {invoice.status.toUpperCase()}
          </span>

          {invoice.due_date && (
            <span className="text-sm text-gray-600">
              Due: {new Date(invoice.due_date).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>

      {/* Invoice Details */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Invoice Details</h2>

        {/* Customer Information */}
        {invoice.customer && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Bill To:</h3>
            <p className="text-gray-900 font-medium">
              {invoice.customer.first_name} {invoice.customer.last_name}
            </p>
            {invoice.customer.email && (
              <p className="text-gray-600 text-sm">{invoice.customer.email}</p>
            )}
            {invoice.customer.phone && (
              <p className="text-gray-600 text-sm">{invoice.customer.phone}</p>
            )}
          </div>
        )}

        {/* Line Items */}
        {invoice.items && invoice.items.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Items:</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Qty
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {item.description}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">
                        ${item.unit_price.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">
                        ${item.total.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Totals */}
        <div className="border-t pt-4">
          <div className="flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium text-gray-900">
                  ${invoice.subtotal.toFixed(2)}
                </span>
              </div>

              {invoice.tax > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tax:</span>
                  <span className="font-medium text-gray-900">
                    ${invoice.tax.toFixed(2)}
                  </span>
                </div>
              )}

              {invoice.discount_amount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Discount:</span>
                  <span className="font-medium">
                    -${invoice.discount_amount.toFixed(2)}
                  </span>
                </div>
              )}

              <div className="flex justify-between text-lg font-bold border-t pt-2">
                <span className="text-gray-900">Total:</span>
                <span className="text-gray-900">${invoice.total.toFixed(2)}</span>
              </div>

              {invoice.amount_paid > 0 && (
                <>
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Amount Paid:</span>
                    <span className="font-medium">
                      -${invoice.amount_paid.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex justify-between text-lg font-bold border-t pt-2 text-red-600">
                    <span>Balance Due:</span>
                    <span>${(invoice.total - invoice.amount_paid).toFixed(2)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Notes */}
        {invoice.notes && (
          <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-yellow-900 mb-2">Notes:</h3>
            <p className="text-sm text-yellow-800">{invoice.notes}</p>
          </div>
        )}

        {/* Terms */}
        <div className="mt-6 text-sm text-gray-600">
          <p>
            <strong>Payment Terms:</strong> {invoice.terms}
          </p>
        </div>
      </div>

      {/* PDF Preview Modal */}
      <InvoicePDFPreview
        invoiceId={invoice.id}
        invoiceNumber={invoice.invoice_number}
        isOpen={showPDFPreview}
        onClose={() => setShowPDFPreview(false)}
      />
    </div>
  );
}
