"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface BulkExporterProps {
  selectedRecords: string[];
  entityType: 'customers' | 'bookings' | 'invoices';
  onComplete: (operationId: string) => void;
  onCancel: () => void;
}

const FIELD_OPTIONS: Record<string, { label: string; fields: string[] }> = {
  customers: {
    label: 'Customer',
    fields: [
      'id',
      'first_name',
      'last_name',
      'email',
      'phone',
      'verified_email',
      'verified_phone',
      'opted_in_sms',
      'opted_in_email',
      'opted_in_marketing',
      'customer_since',
      'tags',
      'notes'
    ]
  },
  bookings: {
    label: 'Booking',
    fields: [
      'id',
      'service_category',
      'status',
      'scheduled_start',
      'scheduled_end',
      'actual_start',
      'actual_end',
      'is_emergency',
      'priority',
      'estimated_cost',
      'actual_cost',
      'internal_notes',
      'customer_notes',
      'created_at'
    ]
  },
  invoices: {
    label: 'Invoice',
    fields: [
      'id',
      'invoice_number',
      'status',
      'issue_date',
      'due_date',
      'subtotal',
      'tax_amount',
      'total_amount',
      'amount_paid',
      'amount_due',
      'payment_status',
      'notes',
      'created_at'
    ]
  }
};

export default function BulkExporter({
  selectedRecords,
  entityType,
  onComplete,
  onCancel
}: BulkExporterProps) {
  const { showToast } = useToast();
  const [format, setFormat] = useState<'csv' | 'json' | 'xlsx'>('csv');
  const [includeRelations, setIncludeRelations] = useState(false);
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableFields = FIELD_OPTIONS[entityType]?.fields || [];

  const toggleField = (field: string) => {
    if (selectedFields.includes(field)) {
      setSelectedFields(selectedFields.filter(f => f !== field));
      setSelectAll(false);
    } else {
      setSelectedFields([...selectedFields, field]);
    }
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedFields([]);
      setSelectAll(false);
    } else {
      setSelectedFields([...availableFields]);
      setSelectAll(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/bulk/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          targetIds: selectedRecords,
          entityType,
          format,
          fields: selectedFields.length > 0 ? selectedFields : undefined,
          includeRelations
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to start export operation');
      }

      showToast(
        `Export operation started for ${selectedRecords.length} ${entityType}`,
        "success"
      );
      onComplete(data.operationId);
    } catch (error: any) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error starting export');
      showToast(error.message || "Failed to start export operation", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="glass rounded-xl2 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-2xl font-semibold">Export Records</h2>
          <p className="text-white/60 mt-1">
            Exporting {selectedRecords.length} {FIELD_OPTIONS[entityType]?.label.toLowerCase()}{' '}
            {selectedRecords.length === 1 ? 'record' : 'records'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium mb-3">
              Export Format *
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="format"
                  value="csv"
                  checked={format === 'csv'}
                  onChange={(e) => setFormat(e.target.value as 'csv' | 'json' | 'xlsx')}
                  className="w-4 h-4 text-blue-600"
                />
                <span>CSV</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="format"
                  value="json"
                  checked={format === 'json'}
                  onChange={(e) => setFormat(e.target.value as 'csv' | 'json' | 'xlsx')}
                  className="w-4 h-4 text-blue-600"
                />
                <span>JSON</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="format"
                  value="xlsx"
                  checked={format === 'xlsx'}
                  onChange={(e) => setFormat(e.target.value as 'csv' | 'json' | 'xlsx')}
                  className="w-4 h-4 text-blue-600"
                />
                <span>Excel (XLSX)</span>
              </label>
            </div>
          </div>

          {/* Include Relations */}
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeRelations}
                onChange={(e) => setIncludeRelations(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded"
              />
              <span className="text-sm font-medium">
                Include related data (addresses, bookings, etc.)
              </span>
            </label>
          </div>

          {/* Field Selection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium">
                Select Fields (leave empty to include all)
              </label>
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-sm text-blue-400 hover:text-blue-300 transition"
              >
                {selectAll ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <div className="glass rounded-lg p-4 max-h-64 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                {availableFields.map(field => (
                  <label
                    key={field}
                    className="flex items-center gap-2 cursor-pointer hover:bg-white/5 p-2 rounded transition"
                  >
                    <input
                      type="checkbox"
                      checked={selectedFields.includes(field)}
                      onChange={() => toggleField(field)}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm">
                      {field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Export Summary */}
          <div className="glass rounded-lg p-4">
            <p className="text-sm font-medium mb-2">Export Summary</p>
            <ul className="text-sm text-white/70 space-y-1">
              <li>Format: <span className="text-blue-300 font-medium">{format.toUpperCase()}</span></li>
              <li>Records: <span className="text-blue-300 font-medium">{selectedRecords.length}</span></li>
              <li>
                Fields:{' '}
                <span className="text-blue-300 font-medium">
                  {selectedFields.length > 0 ? selectedFields.length : 'All'}
                </span>
              </li>
              <li>
                Include Relations:{' '}
                <span className="text-blue-300 font-medium">{includeRelations ? 'Yes' : 'No'}</span>
              </li>
            </ul>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Starting Export...' : 'Start Export'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
