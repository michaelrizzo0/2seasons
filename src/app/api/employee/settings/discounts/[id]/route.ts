/**
 * Individual Discount Code API
 * Admin/CEO only
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { updateDiscountCode } from '@/lib/discounts/discount-manager';
import { logger } from '@/lib/logger';

// PUT - Update discount code
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createClient();

    // Check auth and role
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin or CEO
    const { data: employee } = await supabase
      .from('employees')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!employee || !['admin', 'ceo'].includes(employee.role)) {
      return NextResponse.json({ error: 'Forbidden - Admin/CEO only' }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();

    // Update discount code
    const updates: any = {};
    if (body.description !== undefined) updates.description = body.description;
    if (body.discount_value !== undefined) updates.discount_value = parseFloat(body.discount_value);
    if (body.max_uses !== undefined) updates.max_uses = body.max_uses ? parseInt(body.max_uses) : null;
    if (body.max_uses_per_customer !== undefined) updates.max_uses_per_customer = parseInt(body.max_uses_per_customer);
    if (body.valid_until !== undefined) updates.valid_until = body.valid_until ? new Date(body.valid_until) : undefined;
    if (body.min_purchase_amount !== undefined) updates.min_purchase_amount = body.min_purchase_amount ? parseFloat(body.min_purchase_amount) : undefined;
    if (body.auto_assign_on_cancellation !== undefined) updates.auto_assign_on_cancellation = body.auto_assign_on_cancellation;
    if (body.auto_assign_on_reschedule !== undefined) updates.auto_assign_on_reschedule = body.auto_assign_on_reschedule;
    if (body.is_active !== undefined) updates.is_active = body.is_active;

    const updatedCode = await updateDiscountCode(id, updates);

    return NextResponse.json({ code: updatedCode });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error updating discount code');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE - Deactivate discount code
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createClient();

    // Check auth and role
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin or CEO
    const { data: employee } = await supabase
      .from('employees')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!employee || !['admin', 'ceo'].includes(employee.role)) {
      return NextResponse.json({ error: 'Forbidden - Admin/CEO only' }, { status: 403 });
    }

    // Deactivate instead of delete
    const updatedCode = await updateDiscountCode(id, { is_active: false });

    return NextResponse.json({ code: updatedCode });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error deleting discount code');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
