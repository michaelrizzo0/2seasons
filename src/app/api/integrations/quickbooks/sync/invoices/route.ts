/**
 * QuickBooks Invoice Sync
 * POST /api/integrations/quickbooks/sync/invoices
 *
 * Synchronizes invoices from local database to QuickBooks
 */

import { NextRequest, NextResponse } from 'next/server';
import { syncInvoicesToQuickBooks } from '@/lib/quickbooks';
import { createClient } from '@/lib/supabase-client';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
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

    // Perform sync
    const result = await syncInvoicesToQuickBooks();

    return NextResponse.json({
      success: result.success,
      message: `Synced ${result.synced_count} invoices to QuickBooks`,
      synced_count: result.synced_count,
      failed_count: result.failed_count,
      errors: result.errors,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Invoice sync error');
    return NextResponse.json(
      {
        error: 'Failed to sync invoices',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
