/**
 * API Configuration Management Page
 * Allows admins/CEOs to manage all API integrations
 */

'use client';

import { useState, useEffect } from 'react';
import { Settings, Check, X, Eye, EyeOff, RefreshCcw, AlertCircle, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { logger } from '@/lib/logger';

interface APIConfig {
  id: string;
  service_name: string;
  display_name: string;
  description: string | null;
  required: boolean;
  enabled: boolean;
  config: any;
  credentials: any;
  test_mode: boolean;
  last_test_at: string | null;
  last_test_result: any;
  expires_at: string | null;
}

export default function APISettingsPage() {
  const [configs, setConfigs] = useState<APIConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingService, setEditingService] = useState<string | null>(null);
  const [testingService, setTestingService] = useState<string | null>(null);
  const [showCredentials, setShowCredentials] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadConfigurations();
  }, []);

  const loadConfigurations = async () => {
    try {
      const response = await fetch('/api/employee/settings/api');
      if (response.ok) {
        const data = await response.json();
        setConfigs(data.configurations);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load configurations');
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async (serviceName: string) => {
    setTestingService(serviceName);
    try {
      const response = await fetch(`/api/employee/settings/api/${serviceName}/test`, {
        method: 'POST',
      });
      const data = await response.json();

      // Reload to show updated test results
      await loadConfigurations();

      if (data.success) {
        alert(`✅ ${serviceName.toUpperCase()} connection successful!`);
      } else {
        alert(`❌ ${serviceName.toUpperCase()} connection failed: ${data.result?.error || 'Unknown error'}`);
      }
    } catch (error) {
      alert('Failed to test connection');
    } finally {
      setTestingService(null);
    }
  };

  const toggleEnabled = async (serviceName: string, currentEnabled: boolean) => {
    try {
      const response = await fetch(`/api/employee/settings/api/${serviceName}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !currentEnabled }),
      });

      if (response.ok) {
        await loadConfigurations();
      }
    } catch (error) {
      alert('Failed to update configuration');
    }
  };

  const getStatusColor = (config: APIConfig) => {
    if (!config.enabled) return 'bg-gray-500';
    if (config.last_test_result?.success) return 'bg-green-500';
    if (config.last_test_result?.success === false) return 'bg-red-500';
    return 'bg-yellow-500';
  };

  const getStatusText = (config: APIConfig) => {
    if (!config.enabled) return 'Disabled';
    if (config.last_test_result?.success) return 'Connected';
    if (config.last_test_result?.success === false) return 'Error';
    return 'Not Tested';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/employee/settings"
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Settings className="w-6 h-6" />
              API Configuration
            </h1>
            <p className="text-white/70 text-sm mt-1">
              Manage API credentials and integrations
            </p>
          </div>
        </div>
      </div>

      {/* Configuration Cards */}
      <div className="grid gap-4">
        {configs.map((config) => (
          <div
            key={config.id}
            className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-white">
                    {config.display_name}
                  </h3>
                  {config.required && (
                    <span className="px-2 py-1 bg-blue-500/20 text-blue-300 text-xs rounded-full">
                      Required
                    </span>
                  )}
                  <span
                    className={`px-2 py-1 ${getStatusColor(config)} text-white text-xs rounded-full flex items-center gap-1`}
                  >
                    {config.last_test_result?.success ? (
                      <CheckCircle className="w-3 h-3" />
                    ) : config.last_test_result?.success === false ? (
                      <AlertCircle className="w-3 h-3" />
                    ) : null}
                    {getStatusText(config)}
                  </span>
                  {config.test_mode && (
                    <span className="px-2 py-1 bg-yellow-500/20 text-yellow-300 text-xs rounded-full">
                      Test Mode
                    </span>
                  )}
                </div>
                {config.description && (
                  <p className="text-white/60 text-sm mt-1">{config.description}</p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => testConnection(config.service_name)}
                  disabled={testingService === config.service_name || !config.enabled}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg text-sm flex items-center gap-2 transition-colors"
                >
                  <RefreshCcw
                    className={`w-4 h-4 ${testingService === config.service_name ? 'animate-spin' : ''}`}
                  />
                  Test
                </button>

                <button
                  onClick={() => toggleEnabled(config.service_name, config.enabled)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    config.enabled
                      ? 'bg-green-600 hover:bg-green-700 text-white'
                      : 'bg-gray-600 hover:bg-gray-700 text-white'
                  }`}
                >
                  {config.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>

            {/* Last Test Result */}
            {config.last_test_at && (
              <div className="mt-4 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white/60">Last tested:</span>
                  <span className="text-white">
                    {new Date(config.last_test_at).toLocaleString()}
                  </span>
                </div>
                {config.last_test_result?.error && (
                  <div className="mt-2 p-3 bg-red-500/20 border border-red-500/30 rounded-lg">
                    <p className="text-red-300 text-sm">
                      <strong>Error:</strong> {config.last_test_result.error}
                    </p>
                  </div>
                )}
                {config.last_test_result?.details && (
                  <div className="mt-2 p-3 bg-green-500/20 border border-green-500/30 rounded-lg">
                    <p className="text-green-300 text-sm">
                      {config.last_test_result.details.message}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Expiration Warning */}
            {config.expires_at && new Date(config.expires_at) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && (
              <div className="mt-4 p-3 bg-yellow-500/20 border border-yellow-500/30 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-yellow-300 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-yellow-300 text-sm font-medium">Expiring Soon</p>
                  <p className="text-yellow-200 text-xs mt-1">
                    Credentials expire on {new Date(config.expires_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            )}

            {/* Configuration Details */}
            <div className="mt-4 pt-4 border-t border-white/10">
              <button
                onClick={() => setEditingService(
                  editingService === config.service_name ? null : config.service_name
                )}
                className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
              >
                {editingService === config.service_name ? 'Hide' : 'Show'} Configuration Details
              </button>

              {editingService === config.service_name && (
                <div className="mt-4 space-y-4">
                  {/* Service Name */}
                  <div>
                    <label className="block text-sm font-medium text-white/70 mb-1">
                      Service Name
                    </label>
                    <input
                      type="text"
                      value={config.service_name}
                      disabled
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white/50 cursor-not-allowed"
                    />
                  </div>

                  {/* Credentials (masked) */}
                  {config.credentials && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-sm font-medium text-white/70">
                          Credentials
                        </label>
                        <button
                          onClick={() =>
                            setShowCredentials({
                              ...showCredentials,
                              [config.service_name]: !showCredentials[config.service_name],
                            })
                          }
                          className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"
                        >
                          {showCredentials[config.service_name] ? (
                            <><EyeOff className="w-4 h-4" /> Hide</>
                          ) : (
                            <><Eye className="w-4 h-4" /> Show</>
                          )}
                        </button>
                      </div>
                      <div className="space-y-2">
                        {Object.entries(config.credentials).map(([key, value]) => (
                          <div key={key}>
                            <label className="block text-xs text-white/50 mb-1">
                              {key.replace(/_/g, ' ').toUpperCase()}
                            </label>
                            <input
                              type={showCredentials[config.service_name] ? 'text' : 'password'}
                              value={String(value)}
                              readOnly
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white font-mono text-sm"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Environment Variables Info */}
                  <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                    <p className="text-blue-300 text-sm">
                      <strong>Note:</strong> To update credentials, modify your environment variables and restart the application.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Help Section */}
      <div className="bg-white/5 backdrop-blur-md rounded-xl border border-white/20 p-6">
        <h3 className="text-lg font-semibold text-white mb-3">Need Help?</h3>
        <ul className="space-y-2 text-sm text-white/70">
          <li>• USPS credentials can be obtained from <a href="https://developer.usps.com/" target="_blank" className="text-blue-400 hover:text-blue-300">developer.usps.com</a></li>
          <li>• Stripe keys are in your <a href="https://dashboard.stripe.com/apikeys" target="_blank" className="text-blue-400 hover:text-blue-300">Stripe Dashboard</a></li>
          <li>• Plaid credentials are in your <a href="https://dashboard.plaid.com/team/keys" target="_blank" className="text-blue-400 hover:text-blue-300">Plaid Dashboard</a></li>
          <li>• Test connections before enabling in production</li>
          <li>• All required services must be enabled for full functionality</li>
        </ul>
      </div>
    </div>
  );
}
