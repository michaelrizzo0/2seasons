/**
 * QuickBooks Integration Status
 * GET /api/integrations/quickbooks/status
 *
 * Returns the current status of the QuickBooks integration
 */

import { NextRequest, NextResponse } from 'next/server';
import { getQuickBooksConfig } from '@/lib/quickbooks';
import { createClient } from '@/lib/supabase-client';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify user is admin
    const { data: employee } = await supabase
      .from('employees')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (!employee || !['admin', 'owner'].includes(employee.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      );
    }

    // Get QuickBooks configuration
    const config = await getQuickBooksConfig();

    if (!config) {
      return NextResponse.json({
        connected: false,
        status: 'not_connected',
      });
    }

    // Get sync statistics
    const { data: syncLogs } = await supabase
      .from('quickbooks_sync_log')
      .select('*')
      .eq('config_id', config.id)
      .order('created_at', { ascending: false })
      .limit(10);

    const { data: mappings } = await supabase
      .from('quickbooks_mappings')
      .select('entity_type')
      .eq('config_id', config.id);

    // Count mappings by entity type
    const mappingCounts = mappings?.reduce(
      (acc, m) => {
        acc[m.entity_type] = (acc[m.entity_type] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    ) || {};

    return NextResponse.json({
      connected: true,
      status: config.status,
      environment: config.environment,
      realm_id: config.realm_id,
      connected_at: config.connected_at,
      last_sync_at: config.last_sync_at,
      next_sync_at: config.next_sync_at,
      auto_sync_enabled: config.auto_sync_enabled,
      sync_settings: {
        sync_customers: config.sync_customers,
        sync_invoices: config.sync_invoices,
        sync_payments: config.sync_payments,
      },
      mappings: {
        customers: mappingCounts.customer || 0,
        invoices: mappingCounts.invoice || 0,
        payments: mappingCounts.payment || 0,
      },
      recent_syncs: syncLogs || [],
      last_error: config.last_error,
      last_error_at: config.last_error_at,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'QuickBooks status error');
    return NextResponse.json(
      {
        error: 'Failed to get QuickBooks status',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
