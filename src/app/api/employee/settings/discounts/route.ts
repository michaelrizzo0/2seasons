/**
 * Discount Codes Management API
 * Admin/CEO only
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { logger } from '@/lib/logger';
import {
  getAllDiscountCodes,
  createDiscountCode,
  generateDiscountCode,
} from '@/lib/discounts/discount-manager';

// GET - Get all discount codes
export async function GET(request: NextRequest) {
  try {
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

    // Get all codes
    const codes = await getAllDiscountCodes();

    return NextResponse.json({ codes });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching discount codes');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST - Create new discount code
export async function POST(request: NextRequest) {
  try {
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

    // Generate code if not provided
    const code = body.code || generateDiscountCode('DISC');

    // Create discount code
    const newCode = await createDiscountCode({
      code,
      description: body.description,
      discount_type: body.discount_type,
      discount_value: parseFloat(body.discount_value),
      max_uses: body.max_uses ? parseInt(body.max_uses) : null,
      max_uses_per_customer: body.max_uses_per_customer ? parseInt(body.max_uses_per_customer) : 1,
      valid_until: body.valid_until ? new Date(body.valid_until) : undefined,
      min_purchase_amount: body.min_purchase_amount ? parseFloat(body.min_purchase_amount) : undefined,
      applies_to_service_types: body.applies_to_service_types || undefined,
      auto_assign_on_cancellation: body.auto_assign_on_cancellation || false,
      auto_assign_on_reschedule: body.auto_assign_on_reschedule || false,
      is_active: body.is_active !== undefined ? body.is_active : true,
      created_by: user.id,
    });

    return NextResponse.json({ code: newCode }, { status: 201 });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error creating discount code');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
