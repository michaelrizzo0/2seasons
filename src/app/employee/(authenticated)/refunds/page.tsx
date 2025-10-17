'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { logger } from '@/lib/logger';
import {
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline';

interface RefundRequest {
  id: string;
  customer_name: string;
  customer_email: string;
  refund_amount: number;
  original_amount: number;
  refund_type: string;
  reason: string;
  status: string;
  approval_level: number;
  required_approval_level: number;
  requested_by_name: string;
  requested_at: string;
  approved_by_name: string | null;
  approved_at: string | null;
  rejected_by_name: string | null;
  rejected_at: string | null;
  service_category: string | null;
  invoice_number: string | null;
}

interface RefundStats {
  pending: number;
  approved: number;
  processed: number;
  rejected: number;
  totalAmount: number;
}

export default function RefundsPage() {
  const router = useRouter();
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [stats, setStats] = useState<RefundStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'processed' | 'rejected'>('all');

  useEffect(() => {
    loadRefunds();
  }, [filter]);

  async function loadRefunds() {
    try {
      setLoading(true);
      const filterParam = filter !== 'all' ? `?status=${filter}` : '';
      const response = await fetch(`/api/employee/refunds${filterParam}`);
      if (!response.ok) throw new Error('Failed to load refunds');

      const data = await response.json();

      // Apply client-side filter if needed
      let filteredRefunds = data.refunds || [];
      if (filter !== 'all') {
        filteredRefunds = filteredRefunds.filter((r: RefundRequest) => r.status === filter);
      }

      setRefunds(filteredRefunds);
      setStats(data.stats);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load refunds');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(refundId: string) {
    const notes = prompt('Enter approval notes (optional):');
    if (notes === null) return; // User cancelled

    try {
      const response = await fetch(`/api/employee/refunds/${refundId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to approve');
      }

      await loadRefunds();
      alert('Refund approved successfully');
    } catch (error: any) {
      alert(`Failed to approve refund: ${error.message}`);
    }
  }

  async function handleReject(refundId: string) {
    const reason = prompt('Enter rejection reason (required):');
    if (!reason || !reason.trim()) {
      alert('Rejection reason is required');
      return;
    }

    try {
      const response = await fetch(`/api/employee/refunds/${refundId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to reject');
      }

      await loadRefunds();
      alert('Refund rejected');
    } catch (error: any) {
      alert(`Failed to reject refund: ${error.message}`);
    }
  }

  async function handleProcess(refundId: string) {
    if (!confirm('Process this refund via Stripe? This action will charge the refund to your Stripe account.')) {
      return;
    }

    try {
      const response = await fetch(`/api/employee/refunds/${refundId}/process`, {
        method: 'POST',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to process');
      }

      const data = await response.json();

      if (data.processingError) {
        alert(`Refund marked as failed: ${data.processingError}`);
      } else {
        alert('Refund processed successfully!');
      }

      await loadRefunds();
    } catch (error: any) {
      alert(`Failed to process refund: ${error.message}`);
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <ClockIcon className="h-4 w-4" />
            Pending Approval
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircleIcon className="h-4 w-4" />
            Approved
          </span>
        );
      case 'processed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            <CurrencyDollarIcon className="h-4 w-4" />
            Processed
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircleIcon className="h-4 w-4" />
            Rejected
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircleIcon className="h-4 w-4" />
            Failed
          </span>
        );
      default:
        return <span className="text-gray-500 text-xs">{status}</span>;
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Refund Requests</h1>
        <p className="text-gray-600 mt-2">Manage customer refund approvals and processing</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Pending</dt>
            <dd className="mt-1 text-3xl font-semibold text-yellow-600">{stats.pending}</dd>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Approved</dt>
            <dd className="mt-1 text-3xl font-semibold text-green-600">{stats.approved}</dd>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Processed</dt>
            <dd className="mt-1 text-3xl font-semibold text-blue-600">{stats.processed}</dd>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Rejected</dt>
            <dd className="mt-1 text-3xl font-semibold text-red-600">{stats.rejected}</dd>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <dt className="text-sm font-medium text-gray-500">Total Amount</dt>
            <dd className="mt-1 text-3xl font-semibold text-gray-900">
              ${stats.totalAmount.toFixed(0)}
            </dd>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 flex gap-2">
        {[
          { value: 'all', label: 'All' },
          { value: 'pending', label: 'Pending' },
          { value: 'approved', label: 'Approved' },
          { value: 'processed', label: 'Processed' },
          { value: 'rejected', label: 'Rejected' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value as any)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === f.value
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Refunds Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Customer
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Requested
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {refunds.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                  No refund requests found
                </td>
              </tr>
            ) : (
              refunds.map((refund) => (
                <tr key={refund.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {refund.customer_name}
                    </div>
                    <div className="text-sm text-gray-500">{refund.customer_email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      ${refund.refund_amount.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500">
                      of ${refund.original_amount.toFixed(2)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{refund.refund_type}</div>
                    {refund.service_category && (
                      <div className="text-xs text-gray-500">{refund.service_category}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(refund.status)}
                    <div className="text-xs text-gray-500 mt-1">
                      Level {refund.approval_level}/{refund.required_approval_level}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {new Date(refund.requested_at).toLocaleDateString()}
                    <div className="text-xs text-gray-500">
                      by {refund.requested_by_name}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    {refund.status === 'pending' && (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleApprove(refund.id)}
                          className="text-green-600 hover:text-green-800 font-medium"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReject(refund.id)}
                          className="text-red-600 hover:text-red-800 font-medium"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    {refund.status === 'approved' && (
                      <button
                        onClick={() => handleProcess(refund.id)}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Process Refund
                      </button>
                    )}
                    {refund.status !== 'pending' && refund.status !== 'approved' && (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Info Footer */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-2">Approval Levels</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• <strong>Level 1:</strong> Refunds under $100</li>
          <li>• <strong>Level 2:</strong> Refunds $100-$500 (Manager approval)</li>
          <li>• <strong>Level 3:</strong> Refunds $500-$1000 (Senior Manager approval)</li>
          <li>• <strong>Level 4:</strong> Refunds over $1000 (Owner/Director approval)</li>
        </ul>
      </div>
    </div>
  );
}
