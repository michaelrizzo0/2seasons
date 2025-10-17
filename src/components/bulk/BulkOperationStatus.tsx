"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface BulkOperation {
  id: string;
  type: 'email' | 'tag' | 'export' | 'update';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  employee_name: string;
  target_entity_type: string;
  total_items: number;
  items_processed: number;
  items_succeeded: number;
  items_failed: number;
  items_skipped: number;
  progress_percentage: number;
  result_file_url?: string;
  result_summary?: any;
  error_message?: string;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  estimated_completion_at?: string;
}

interface BulkOperationStatusProps {
  operationId: string;
  onClose: () => void;
  autoRefresh?: boolean;
}

const STATUS_COLORS = {
  pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  processing: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  completed: 'bg-green-500/20 text-green-300 border-green-500/30',
  failed: 'bg-red-500/20 text-red-300 border-red-500/30',
  cancelled: 'bg-gray-500/20 text-gray-300 border-gray-500/30'
};

const TYPE_LABELS = {
  email: 'Email',
  tag: 'Tag',
  export: 'Export',
  update: 'Update'
};

export default function BulkOperationStatus({
  operationId,
  onClose,
  autoRefresh = true
}: BulkOperationStatusProps) {
  const { showToast } = useToast();
  const [operation, setOperation] = useState<BulkOperation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchOperation = async () => {
    try {
      const response = await fetch(`/api/bulk/operations/${operationId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch operation status');
      }

      setOperation(data.operation);
    } catch (error: any) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching operation');
      showToast(error.message || "Failed to fetch operation status", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOperation();

    // Auto-refresh if enabled and operation is in progress
    let interval: NodeJS.Timeout | null = null;
    if (autoRefresh) {
      interval = setInterval(() => {
        if (operation?.status === 'processing' || operation?.status === 'pending') {
          fetchOperation();
        }
      }, 2000); // Refresh every 2 seconds
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [operationId, autoRefresh, operation?.status]);

  const handleRetry = async () => {
    if (!operation || operation.items_failed === 0) return;

    setIsRetrying(true);
    try {
      const response = await fetch(`/api/bulk/operations/${operationId}`, {
        method: 'POST'
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to retry operation');
      }

      showToast(`Retrying ${data.itemsRetried} failed items`, "success");
      fetchOperation();
    } catch (error: any) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error retrying operation');
      showToast(error.message || "Failed to retry operation", "error");
    } finally {
      setIsRetrying(false);
    }
  };

  const handleCancel = async () => {
    if (!operation || !['pending', 'processing'].includes(operation.status)) return;

    setIsCancelling(true);
    try {
      const response = await fetch(`/api/bulk/operations?id=${operationId}`, {
        method: 'DELETE'
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel operation');
      }

      showToast("Operation cancelled", "success");
      fetchOperation();
    } catch (error: any) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error cancelling operation');
      showToast(error.message || "Failed to cancel operation", "error");
    } finally {
      setIsCancelling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="glass rounded-xl2 p-8 w-full max-w-2xl text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Loading operation status...</p>
        </div>
      </div>
    );
  }

  if (!operation) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="glass rounded-xl2 p-8 w-full max-w-2xl text-center">
          <p className="text-red-400">Operation not found</p>
          <button
            onClick={onClose}
            className="mt-4 px-6 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const isInProgress = operation.status === 'processing' || operation.status === 'pending';

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="glass rounded-xl2 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-semibold">
                {TYPE_LABELS[operation.type]} Operation
              </h2>
              <p className="text-white/60 mt-1">
                {operation.target_entity_type} - {operation.employee_name}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-lg text-sm border ${STATUS_COLORS[operation.status]}`}>
              {operation.status.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Progress Bar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Progress</span>
              <span className="text-sm text-white/60">
                {operation.progress_percentage}% ({operation.items_processed} / {operation.total_items})
              </span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  operation.status === 'failed' ? 'bg-red-500' :
                  operation.status === 'completed' ? 'bg-green-500' :
                  'bg-blue-500'
                }`}
                style={{ width: `${operation.progress_percentage}%` }}
              ></div>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass rounded-lg p-4">
              <p className="text-xs text-white/50 mb-1">Total</p>
              <p className="text-2xl font-semibold">{operation.total_items}</p>
            </div>
            <div className="glass rounded-lg p-4">
              <p className="text-xs text-green-400/70 mb-1">Succeeded</p>
              <p className="text-2xl font-semibold text-green-400">{operation.items_succeeded}</p>
            </div>
            <div className="glass rounded-lg p-4">
              <p className="text-xs text-red-400/70 mb-1">Failed</p>
              <p className="text-2xl font-semibold text-red-400">{operation.items_failed}</p>
            </div>
            <div className="glass rounded-lg p-4">
              <p className="text-xs text-yellow-400/70 mb-1">Skipped</p>
              <p className="text-2xl font-semibold text-yellow-400">{operation.items_skipped}</p>
            </div>
          </div>

          {/* Result Summary */}
          {operation.result_summary && Object.keys(operation.result_summary).length > 0 && (
            <div className="glass rounded-lg p-4">
              <p className="text-sm font-medium mb-3">Result Summary</p>
              <div className="space-y-2 text-sm">
                {Object.entries(operation.result_summary).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between">
                    <span className="text-white/60">
                      {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}:
                    </span>
                    <span className="text-white/90 font-medium">
                      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Download Export File */}
          {operation.type === 'export' && operation.result_file_url && (
            <div className="glass rounded-lg p-4">
              <p className="text-sm font-medium mb-2">Export File Ready</p>
              <a
                href={operation.result_file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download Export File
              </a>
            </div>
          )}

          {/* Error Message */}
          {operation.error_message && (
            <div className="glass rounded-lg p-4 border border-red-500/30 bg-red-500/10">
              <p className="text-sm font-medium text-red-400 mb-2">Error</p>
              <p className="text-sm text-white/80">{operation.error_message}</p>
            </div>
          )}

          {/* Timing Information */}
          <div className="glass rounded-lg p-4">
            <p className="text-sm font-medium mb-3">Timeline</p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-white/60">Created:</span>
                <span className="text-white/90">
                  {new Date(operation.created_at).toLocaleString()}
                </span>
              </div>
              {operation.started_at && (
                <div className="flex items-center justify-between">
                  <span className="text-white/60">Started:</span>
                  <span className="text-white/90">
                    {new Date(operation.started_at).toLocaleString()}
                  </span>
                </div>
              )}
              {operation.completed_at && (
                <div className="flex items-center justify-between">
                  <span className="text-white/60">Completed:</span>
                  <span className="text-white/90">
                    {new Date(operation.completed_at).toLocaleString()}
                  </span>
                </div>
              )}
              {operation.estimated_completion_at && isInProgress && (
                <div className="flex items-center justify-between">
                  <span className="text-white/60">Estimated Completion:</span>
                  <span className="text-blue-400">
                    {new Date(operation.estimated_completion_at).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4">
            {operation.items_failed > 0 && operation.status !== 'processing' && (
              <button
                onClick={handleRetry}
                className="px-6 py-2 bg-yellow-600 hover:bg-yellow-700 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isRetrying}
              >
                {isRetrying ? 'Retrying...' : 'Retry Failed Items'}
              </button>
            )}
            {isInProgress && (
              <button
                onClick={handleCancel}
                className="px-6 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isCancelling}
              >
                {isCancelling ? 'Cancelling...' : 'Cancel Operation'}
              </button>
            )}
            <button
              onClick={onClose}
              className="px-6 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
