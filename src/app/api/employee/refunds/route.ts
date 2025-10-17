/**
 * Refund Requests API
 * List and create refund requests
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: employee } = await supabase
      .from('employees')
      .select('role, status')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const adminSupabase = getSupabaseAdmin();

    let query = adminSupabase
      .from('refund_requests_detail')
      .select('*')
      .order('requested_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data: refunds, error } = await query.limit(100);

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch refunds');
      return NextResponse.json({ error: 'Failed to fetch refunds' }, { status: 500 });
    }

    // Calculate statistics
    const stats = {
      pending: refunds?.filter(r => r.status === 'pending').length || 0,
      approved: refunds?.filter(r => r.status === 'approved').length || 0,
      processed: refunds?.filter(r => r.status === 'processed').length || 0,
      rejected: refunds?.filter(r => r.status === 'rejected').length || 0,
      totalAmount: refunds?.reduce((sum, r) => sum + Number(r.refund_amount), 0) || 0,
    };

    return NextResponse.json({
      success: true,
      refunds: refunds || [],
      stats,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Refunds API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: employee } = await supabase
      .from('employees')
      .select('id, status')
      .eq('id', user.id)
      .single();

    if (!employee || employee.status !== 'active') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const {
      customerId,
      bookingId,
      invoiceId,
      originalAmount,
      refundAmount,
      reason,
      refundType,
      metadata,
    } = body;

    if (!customerId || !originalAmount || !refundAmount || !reason || !refundType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (refundAmount <= 0 || refundAmount > originalAmount) {
      return NextResponse.json({ error: 'Invalid refund amount' }, { status: 400 });
    }

    const adminSupabase = getSupabaseAdmin();

    const { data: requestId, error } = await adminSupabase.rpc('submit_refund_request', {
      p_customer_id: customerId,
      p_booking_id: bookingId || null,
      p_invoice_id: invoiceId || null,
      p_original_amount: originalAmount,
      p_refund_amount: refundAmount,
      p_reason: reason,
      p_refund_type: refundType,
      p_requested_by: user.id,
      p_metadata: metadata || {},
    });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create refund request');
      return NextResponse.json({ error: 'Failed to create refund request' }, { status: 500 });
    }

    // Fetch the created request
    const { data: refund } = await adminSupabase
      .from('refund_requests_detail')
      .select('*')
      .eq('id', requestId)
      .single();

    return NextResponse.json({
      success: true,
      refund,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Create refund API error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
