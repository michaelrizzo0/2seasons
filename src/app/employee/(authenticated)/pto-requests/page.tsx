"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface PTORequest {
  id: string;
  request_type: "vacation" | "sick" | "personal" | "unpaid";
  start_date: string;
  end_date: string;
  hours_requested: number;
  reason?: string;
  status: "pending" | "approved" | "rejected";
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
}

interface PTOBalance {
  id: string;
  year: number;
  vacation_hours: number;
  sick_hours: number;
  personal_hours: number;
  vacation_used: number;
  sick_used: number;
  personal_used: number;
}

export default function PTORequestsPage() {
  const { employee, permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [requests, setRequests] = useState<PTORequest[]>([]);
  const [balance, setBalance] = useState<PTOBalance | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showNewRequestForm, setShowNewRequestForm] = useState(false);

  // Form state
  const [requestType, setRequestType] = useState<"vacation" | "sick" | "personal" | "unpaid">("vacation");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [hoursRequested, setHoursRequested] = useState(8);
  const [reason, setReason] = useState("");

  useEffect(() => {
    loadPTOData();
  }, []);

  async function loadPTOData() {
    try {
      const [requestsRes, balanceRes] = await Promise.all([
        fetch("/api/employee/pto-requests"),
        fetch("/api/employee/pto-balance"),
      ]);

      if (requestsRes.ok) {
        const data = await requestsRes.json();
        setRequests(data.requests);
      }

      if (balanceRes.ok) {
        const data = await balanceRes.json();
        setBalance(data.balance);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load PTO data');
      showToast("Failed to load PTO data", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!startDate || !endDate || hoursRequested <= 0) {
      showToast("Please fill in all required fields", "error");
      return;
    }

    try {
      const response = await fetch("/api/employee/pto-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request_type: requestType,
          start_date: startDate,
          end_date: endDate,
          hours_requested: hoursRequested,
          reason,
        }),
      });

      if (response.ok) {
        showToast("PTO request submitted successfully", "success");
        setShowNewRequestForm(false);
        resetForm();
        loadPTOData();
      } else {
        throw new Error("Failed to submit PTO request");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to submit PTO request');
      showToast("Failed to submit PTO request", "error");
    }
  };

  const resetForm = () => {
    setRequestType("vacation");
    setStartDate("");
    setEndDate("");
    setHoursRequested(8);
    setReason("");
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: "bg-yellow-500/20 text-yellow-300",
      approved: "bg-green-500/20 text-green-300",
      rejected: "bg-red-500/20 text-red-300",
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${styles[status as keyof typeof styles]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getTypeBadge = (type: string) => {
    const styles = {
      vacation: "bg-blue-500/20 text-blue-300",
      sick: "bg-red-500/20 text-red-300",
      personal: "bg-purple-500/20 text-purple-300",
      unpaid: "bg-gray-500/20 text-gray-400",
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${styles[type as keyof typeof styles]}`}>
        {type.charAt(0).toUpperCase() + type.slice(1)}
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">PTO Requests</h1>
          <p className="text-white/60 mt-1">Manage your time off</p>
        </div>
        {!showNewRequestForm && (
          <button onClick={() => setShowNewRequestForm(true)} className="btn btn-primary">
            + New Request
          </button>
        )}
      </div>

      {/* PTO Balance */}
      {balance && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Vacation */}
          <div className="glass rounded-xl2 p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-white/60">Vacation Hours</h3>
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <div className="text-3xl font-bold text-blue-400">
              {(balance.vacation_hours - balance.vacation_used).toFixed(1)}
            </div>
            <div className="text-sm text-white/60 mt-1">
              of {balance.vacation_hours} hours available
            </div>
          </div>

          {/* Sick */}
          <div className="glass rounded-xl2 p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-white/60">Sick Hours</h3>
              <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <div className="text-3xl font-bold text-red-400">
              {(balance.sick_hours - balance.sick_used).toFixed(1)}
            </div>
            <div className="text-sm text-white/60 mt-1">
              of {balance.sick_hours} hours available
            </div>
          </div>

          {/* Personal */}
          <div className="glass rounded-xl2 p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-white/60">Personal Hours</h3>
              <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div className="text-3xl font-bold text-purple-400">
              {(balance.personal_hours - balance.personal_used).toFixed(1)}
            </div>
            <div className="text-sm text-white/60 mt-1">
              of {balance.personal_hours} hours available
            </div>
          </div>
        </div>
      )}

      {/* New Request Form */}
      {showNewRequestForm && (
        <form onSubmit={handleSubmit} className="glass rounded-xl2 p-6 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">New PTO Request</h2>
            <button
              type="button"
              onClick={() => {
                setShowNewRequestForm(false);
                resetForm();
              }}
              className="text-white/60 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Request Type */}
            <div>
              <label className="block text-sm font-medium mb-2">Type *</label>
              <select
                value={requestType}
                onChange={(e) => setRequestType(e.target.value as any)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              >
                <option value="vacation">Vacation</option>
                <option value="sick">Sick Leave</option>
                <option value="personal">Personal Day</option>
                <option value="unpaid">Unpaid Leave</option>
              </select>
            </div>

            {/* Hours Requested */}
            <div>
              <label className="block text-sm font-medium mb-2">Hours *</label>
              <input
                type="number"
                value={hoursRequested}
                onChange={(e) => setHoursRequested(parseFloat(e.target.value) || 8)}
                min="0.5"
                step="0.5"
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              />
            </div>

            {/* Start Date */}
            <div>
              <label className="block text-sm font-medium mb-2">Start Date *</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              />
            </div>

            {/* End Date */}
            <div>
              <label className="block text-sm font-medium mb-2">End Date *</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              />
            </div>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium mb-2">Reason (Optional)</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Optional reason for time off..."
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition resize-none"
            />
          </div>

          <button type="submit" className="btn btn-primary w-full">
            Submit Request
          </button>
        </form>
      )}

      {/* PTO Requests List */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-xl font-semibold mb-4">My Requests</h2>

        {requests.length === 0 ? (
          <div className="text-center py-12">
            <svg className="w-16 h-16 mx-auto text-white/20 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h3 className="text-xl font-semibold mb-2">No PTO Requests</h3>
            <p className="text-white/60">Create your first request to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-white/10">
                <tr className="text-left">
                  <th className="pb-3 font-semibold">Type</th>
                  <th className="pb-3 font-semibold">Start Date</th>
                  <th className="pb-3 font-semibold">End Date</th>
                  <th className="pb-3 font-semibold">Hours</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {requests.map((request) => (
                  <tr key={request.id}>
                    <td className="py-4">{getTypeBadge(request.request_type)}</td>
                    <td className="py-4 text-white/70">{formatDate(request.start_date)}</td>
                    <td className="py-4 text-white/70">{formatDate(request.end_date)}</td>
                    <td className="py-4 font-medium">{request.hours_requested}h</td>
                    <td className="py-4">{getStatusBadge(request.status)}</td>
                    <td className="py-4 text-white/70">{formatDate(request.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
