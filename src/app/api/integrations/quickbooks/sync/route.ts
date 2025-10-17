// =====================================================
// QUICKBOOKS MANUAL SYNC TRIGGER
// API endpoint to trigger manual synchronization
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  syncCustomersToQuickBooks,
  syncCustomersFromQuickBooks,
  syncInvoiceToQuickBooks,
  performBidirectionalSync,
} from '@/lib/integrations/quickbooks/sync';
import { handleIntegrationError } from '@/lib/integrations/utils';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's company
    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id, role')
      .eq('id', user.id)
      .single();

    if (!profile || !profile.company_id) {
      return NextResponse.json({ error: 'No company found' }, { status: 400 });
    }

    // Check permissions
    if (!['admin', 'owner'].includes(profile.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();
    const { syncType, entityType, entityId } = body;

    let result;

    switch (syncType) {
      case 'customers_to_qb':
        result = await syncCustomersToQuickBooks(profile.company_id);
        break;

      case 'customers_from_qb':
        result = await syncCustomersFromQuickBooks(profile.company_id);
        break;

      case 'invoice':
        if (!entityId) {
          return NextResponse.json(
            { error: 'Entity ID required for invoice sync' },
            { status: 400 }
          );
        }
        await syncInvoiceToQuickBooks(entityId, profile.company_id);
        result = { success: true };
        break;

      case 'full':
        result = await performBidirectionalSync(profile.company_id);
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid sync type' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Sync error');

    const errorDetails = handleIntegrationError(error);

    return NextResponse.json(
      {
        error: errorDetails.error_message,
        type: errorDetails.error_type,
      },
      { status: 500 }
    );
  }
}

// Get sync history
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();

    if (!profile || !profile.company_id) {
      return NextResponse.json({ error: 'No company found' }, { status: 400 });
    }

    // Get connection
    const { data: connection } = await supabase
      .from('integration_connections')
      .select('id')
      .eq('provider', 'quickbooks')
      .eq('company_id', profile.company_id)
      .single();

    if (!connection) {
      return NextResponse.json(
        { error: 'QuickBooks not connected' },
        { status: 404 }
      );
    }

    // Get sync logs
    const { data: logs } = await supabase
      .from('integration_sync_log')
      .select('*')
      .eq('connection_id', connection.id)
      .order('created_at', { ascending: false })
      .limit(50);

    return NextResponse.json({ logs });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching sync logs');

    return NextResponse.json(
      { error: 'Failed to fetch sync logs' },
      { status: 500 }
    );
  }
}
