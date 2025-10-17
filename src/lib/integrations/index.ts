// =====================================================
// INTEGRATIONS - CENTRAL EXPORTS
// Main entry point for all integration functionality
// =====================================================

// Types
export * from './types';
export * from './config';
export * from './utils';

// QuickBooks
export * from './quickbooks/auth';
export * from './quickbooks/sync';
export * from './quickbooks/webhooks';

// Google Calendar
export * from './google-calendar/auth';
export * from './google-calendar/sync';
export * from './google-calendar/webhooks';

// Zapier
export * from './zapier/webhooks';
export * from './zapier/triggers';

// Slack
export * from './slack/auth';
export * from './slack/client';
export * from './slack/notifications';

// Weather
export * from './weather/client';
export * from './weather/alerts';
export * from './weather/scheduling';

// Integration Manager - Unified interface
export class IntegrationManager {
  static async getActiveIntegrations(companyId: string) {
    const { createClient } = await import('@/lib/supabase/server');
    const supabase = await createClient();

    const { data } = await supabase
      .from('integration_connections')
      .select('*')
      .eq('company_id', companyId)
      .eq('status', 'active');

    return data || [];
  }

  static async getIntegrationStatus(companyId: string, provider: string) {
    const { createClient } = await import('@/lib/supabase/server');
    const supabase = await createClient();

    const { data } = await supabase
      .from('integration_connections')
      .select('*')
      .eq('company_id', companyId)
      .eq('provider', provider)
      .single();

    return data;
  }

  static async disconnectIntegration(companyId: string, provider: string) {
    const { createClient } = await import('@/lib/supabase/server');
    const supabase = await createClient();

    await supabase
      .from('integration_connections')
      .update({
        status: 'disconnected',
        disconnected_at: new Date().toISOString(),
      })
      .eq('company_id', companyId)
      .eq('provider', provider);
  }
}
