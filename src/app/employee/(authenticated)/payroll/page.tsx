"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface PayrollIntegration {
  id: string;
  provider: "quickbooks" | "adp" | "gusto" | "paychex" | "manual";
  is_active: boolean;
  last_sync_at?: string;
  sync_frequency: "daily" | "weekly" | "biweekly" | "monthly";
}

interface PayrollBatch {
  id: string;
  pay_period_start: string;
  pay_period_end: string;
  export_format: "csv" | "json" | "xml" | "api";
  file_url?: string;
  exported_at: string;
  status: "draft" | "exported" | "imported" | "processed";
  notes?: string;
}

export default function PayrollPage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [integration, setIntegration] = useState<PayrollIntegration | null>(null);
  const [batches, setBatches] = useState<PayrollBatch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  // Form state
  const [provider, setProvider] = useState<"quickbooks" | "adp" | "gusto" | "paychex" | "manual">("manual");
  const [syncFrequency, setSyncFrequency] = useState<"daily" | "weekly" | "biweekly" | "monthly">("biweekly");
  const [payPeriodStart, setPayPeriodStart] = useState("");
  const [payPeriodEnd, setPayPeriodEnd] = useState("");

  useEffect(() => {
    loadPayrollData();
  }, []);

  async function loadPayrollData() {
    try {
      const [integrationRes, batchesRes] = await Promise.all([
        fetch("/api/employee/payroll/integration"),
        fetch("/api/employee/payroll/batches"),
      ]);

      if (integrationRes.ok) {
        const data = await integrationRes.json();
        setIntegration(data.integration);
        if (data.integration) {
          setProvider(data.integration.provider);
          setSyncFrequency(data.integration.sync_frequency);
        }
      }

      if (batchesRes.ok) {
        const data = await batchesRes.json();
        setBatches(data.batches);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load payroll data');
      showToast("Failed to load payroll data", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const handleSaveIntegration = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch("/api/employee/payroll/integration", {
        method: integration ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          sync_frequency: syncFrequency,
          is_active: true,
        }),
      });

      if (response.ok) {
        showToast("Integration settings saved", "success");
        setShowSettings(false);
        loadPayrollData();
      } else {
        throw new Error("Failed to save integration");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to save integration');
      showToast("Failed to save integration", "error");
    }
  };

  const handleGenerateBatch = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!payPeriodStart || !payPeriodEnd) {
      showToast("Please select pay period dates", "error");
      return;
    }

    try {
      const response = await fetch("/api/employee/payroll/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pay_period_start: payPeriodStart,
          pay_period_end: payPeriodEnd,
        }),
      });

      if (response.ok) {
        showToast("Payroll batch generated successfully", "success");
        setPayPeriodStart("");
        setPayPeriodEnd("");
        loadPayrollData();
      } else {
        throw new Error("Failed to generate batch");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to generate batch');
      showToast("Failed to generate batch", "error");
    }
  };

  const handleExportBatch = async (batchId: string) => {
    try {
      const response = await fetch(`/api/employee/payroll/batches/${batchId}/export`, {
        method: "POST",
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `payroll_${batchId}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        showToast("Payroll batch exported", "success");
        loadPayrollData();
      } else {
        throw new Error("Failed to export batch");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to export batch');
      showToast("Failed to export batch", "error");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      draft: "bg-gray-500/20 text-gray-400",
      exported: "bg-blue-500/20 text-blue-300",
      imported: "bg-yellow-500/20 text-yellow-300",
      processed: "bg-green-500/20 text-green-300",
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${styles[status as keyof typeof styles]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getProviderName = (provider: string) => {
    const names: Record<string, string> = {
      quickbooks: "QuickBooks",
      adp: "ADP",
      gusto: "Gusto",
      paychex: "Paychex",
      manual: "Manual (CSV Export)",
    };
    return names[provider] || provider;
  };

  if (!permissions?.employee_management_access || permissions.employee_management_access !== "admin") {
    return (
      <div className="glass rounded-xl2 p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
        <p className="text-white/60">
          Only administrators can access payroll settings.
        </p>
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
          <h1 className="text-3xl font-semibold">Payroll Integration</h1>
          <p className="text-white/60 mt-1">Manage payroll exports and integrations</p>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="btn btn-outline"
        >
          {showSettings ? "Hide Settings" : "Integration Settings"}
        </button>
      </div>

      {/* Integration Status */}
      {integration && !showSettings && (
        <div className="glass rounded-xl2 p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-white/60 mb-1">Active Integration</div>
              <div className="text-xl font-semibold">{getProviderName(integration.provider)}</div>
              <div className="text-sm text-white/70 mt-1">
                Sync Frequency: {integration.sync_frequency}
                {integration.last_sync_at && (
                  <span className="ml-2">| Last Sync: {formatDate(integration.last_sync_at)}</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-4 py-2 rounded-lg bg-green-500/20 text-green-300 text-sm font-medium">
                Active
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Integration Settings Form */}
      {showSettings && (
        <form onSubmit={handleSaveIntegration} className="glass rounded-xl2 p-6 space-y-4">
          <h2 className="text-xl font-semibold mb-4">Integration Settings</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Provider */}
            <div>
              <label className="block text-sm font-medium mb-2">Payroll Provider *</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as any)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              >
                <option value="manual">Manual (CSV Export)</option>
                <option value="quickbooks">QuickBooks</option>
                <option value="adp">ADP</option>
                <option value="gusto">Gusto</option>
                <option value="paychex">Paychex</option>
              </select>
            </div>

            {/* Sync Frequency */}
            <div>
              <label className="block text-sm font-medium mb-2">Sync Frequency *</label>
              <select
                value={syncFrequency}
                onChange={(e) => setSyncFrequency(e.target.value as any)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Bi-Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          {provider !== "manual" && (
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
              <div className="text-sm text-yellow-300">
                <strong>Note:</strong> API integration for {getProviderName(provider)} requires additional configuration.
                Contact support for setup assistance.
              </div>
            </div>
          )}

          <div className="flex gap-4">
            <button type="submit" className="btn btn-primary">
              Save Settings
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="btn btn-outline"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Generate New Batch */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-xl font-semibold mb-4">Generate Payroll Batch</h2>

        <form onSubmit={handleGenerateBatch} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Pay Period Start */}
            <div>
              <label className="block text-sm font-medium mb-2">Pay Period Start *</label>
              <input
                type="date"
                value={payPeriodStart}
                onChange={(e) => setPayPeriodStart(e.target.value)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              />
            </div>

            {/* Pay Period End */}
            <div>
              <label className="block text-sm font-medium mb-2">Pay Period End *</label>
              <input
                type="date"
                value={payPeriodEnd}
                onChange={(e) => setPayPeriodEnd(e.target.value)}
                min={payPeriodStart}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            Generate Batch
          </button>
        </form>
      </div>

      {/* Payroll Batches */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-xl font-semibold mb-4">Payroll Batches</h2>

        {batches.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">💰</div>
            <h3 className="text-xl font-semibold mb-2">No Payroll Batches</h3>
            <p className="text-white/60">Generate your first batch to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-white/10">
                <tr className="text-left">
                  <th className="pb-3 font-semibold">Pay Period</th>
                  <th className="pb-3 font-semibold">Format</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Exported</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {batches.map((batch) => (
                  <tr key={batch.id}>
                    <td className="py-4">
                      <div className="font-medium">
                        {formatDate(batch.pay_period_start)} - {formatDate(batch.pay_period_end)}
                      </div>
                    </td>
                    <td className="py-4 text-white/70 uppercase">{batch.export_format}</td>
                    <td className="py-4">{getStatusBadge(batch.status)}</td>
                    <td className="py-4 text-white/70">{formatDate(batch.exported_at)}</td>
                    <td className="py-4 text-right">
                      {batch.status === "draft" ? (
                        <button
                          onClick={() => handleExportBatch(batch.id)}
                          className="text-blue-400 hover:text-blue-300 text-sm"
                        >
                          Export →
                        </button>
                      ) : batch.file_url ? (
                        <a
                          href={batch.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:text-blue-300 text-sm"
                        >
                          Download
                        </a>
                      ) : (
                        <button
                          onClick={() => handleExportBatch(batch.id)}
                          className="text-blue-400 hover:text-blue-300 text-sm"
                        >
                          Re-Export
                        </button>
                      )}
                    </td>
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
