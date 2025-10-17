/**
 * Subscription Plans API
 * Public endpoint to list available subscription plans
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const adminSupabase = getSupabaseAdmin();

    // Get all active plans, sorted by sort_order
    const { data: plans, error } = await adminSupabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch plans');
      return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      plans: plans || [],
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Plans API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
