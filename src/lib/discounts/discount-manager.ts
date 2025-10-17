/**
 * Discount Code Management System
 * Handles creation, validation, and application of discount codes
 */

import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export interface DiscountCode {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  max_uses: number | null;
  uses_count: number;
  max_uses_per_customer: number | null;
  valid_from: string;
  valid_until: string | null;
  is_active: boolean;
  min_purchase_amount: number | null;
  applies_to_service_types: string[] | null;
  auto_assign_on_cancellation: boolean;
  auto_assign_on_reschedule: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DiscountValidation {
  valid: boolean;
  discount_code_id: string | null;
  discount_type: string | null;
  discount_value: number | null;
  discount_amount: number | null;
  message: string;
}

export interface CreateDiscountCodeInput {
  code: string;
  description?: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  max_uses?: number;
  max_uses_per_customer?: number;
  valid_until?: Date;
  min_purchase_amount?: number;
  applies_to_service_types?: string[];
  auto_assign_on_cancellation?: boolean;
  auto_assign_on_reschedule?: boolean;
  is_active?: boolean;
  created_by: string;
}

/**
 * Create a new discount code
 */
export async function createDiscountCode(input: CreateDiscountCodeInput): Promise<DiscountCode> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('discount_codes')
    .insert({
      code: input.code.toUpperCase(),
      description: input.description || null,
      discount_type: input.discount_type,
      discount_value: input.discount_value,
      max_uses: input.max_uses || null,
      max_uses_per_customer: input.max_uses_per_customer || 1,
      valid_until: input.valid_until?.toISOString() || null,
      min_purchase_amount: input.min_purchase_amount || null,
      applies_to_service_types: input.applies_to_service_types || null,
      auto_assign_on_cancellation: input.auto_assign_on_cancellation || false,
      auto_assign_on_reschedule: input.auto_assign_on_reschedule || false,
      is_active: input.is_active !== undefined ? input.is_active : true,
      created_by: input.created_by,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update an existing discount code
 */
export async function updateDiscountCode(
  codeId: string,
  updates: Partial<CreateDiscountCodeInput>
): Promise<DiscountCode> {
  const supabase = getSupabaseAdmin();

  const updateData: any = {};
  if (updates.description !== undefined) updateData.description = updates.description;
  if (updates.discount_value !== undefined) updateData.discount_value = updates.discount_value;
  if (updates.max_uses !== undefined) updateData.max_uses = updates.max_uses;
  if (updates.max_uses_per_customer !== undefined) updateData.max_uses_per_customer = updates.max_uses_per_customer;
  if (updates.valid_until !== undefined) updateData.valid_until = updates.valid_until?.toISOString() || null;
  if (updates.min_purchase_amount !== undefined) updateData.min_purchase_amount = updates.min_purchase_amount;
  if (updates.auto_assign_on_cancellation !== undefined) updateData.auto_assign_on_cancellation = updates.auto_assign_on_cancellation;
  if (updates.auto_assign_on_reschedule !== undefined) updateData.auto_assign_on_reschedule = updates.auto_assign_on_reschedule;
  if (updates.is_active !== undefined) updateData.is_active = updates.is_active;

  const { data, error } = await supabase
    .from('discount_codes')
    .update(updateData)
    .eq('id', codeId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get all discount codes
 */
export async function getAllDiscountCodes(): Promise<DiscountCode[]> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('discount_codes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

/**
 * Get active discount codes
 */
export async function getActiveDiscountCodes(): Promise<DiscountCode[]> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('discount_codes')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false});

  if (error) throw error;
  return data;
}

/**
 * Get auto-assign codes for cancellations
 */
export async function getAutoAssignCodesForCancellation(): Promise<DiscountCode[]> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('discount_codes')
    .select('*')
    .eq('is_active', true)
    .eq('auto_assign_on_cancellation', true)
    .limit(1);

  if (error) throw error;
  return data;
}

/**
 * Get auto-assign codes for reschedules
 */
export async function getAutoAssignCodesForReschedule(): Promise<DiscountCode[]> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('discount_codes')
    .select('*')
    .eq('is_active', true)
    .eq('auto_assign_on_reschedule', true)
    .limit(1);

  if (error) throw error;
  return data;
}

/**
 * Validate a discount code for a customer
 */
export async function validateDiscountCode(
  code: string,
  customerId: string,
  subtotal: number
): Promise<DiscountValidation> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase.rpc('validate_discount_code', {
    p_code: code.toUpperCase(),
    p_customer_id: customerId,
    p_subtotal: subtotal,
  });

  if (error) {
    return {
      valid: false,
      discount_code_id: null,
      discount_type: null,
      discount_value: null,
      discount_amount: null,
      message: 'Error validating discount code',
    };
  }

  return data[0];
}

/**
 * Apply a discount code to a booking/invoice
 */
export async function applyDiscountCode(
  code: string,
  customerId: string,
  bookingId: string | null,
  invoiceId: string | null,
  discountAmount: number
): Promise<boolean> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase.rpc('apply_discount_code', {
    p_code: code.toUpperCase(),
    p_customer_id: customerId,
    p_booking_id: bookingId,
    p_invoice_id: invoiceId,
    p_discount_amount: discountAmount,
  });

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error applying discount code');
    return false;
  }

  return data;
}

/**
 * Assign a discount code to a customer
 */
export async function assignDiscountToCustomer(
  customerId: string,
  discountCodeId: string,
  reason: 'cancellation' | 'reschedule' | 'manual',
  originalBookingId: string | null,
  assignedBy: string,
  expiresInDays: number = 30
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiresInDays);

  const { error } = await supabase
    .from('customer_discount_assignments')
    .insert({
      customer_id: customerId,
      discount_code_id: discountCodeId,
      reason,
      original_booking_id: originalBookingId,
      assigned_by: assignedBy,
      expires_at: expiresAt.toISOString(),
    });

  if (error && error.code !== '23505') { // Ignore duplicate key errors
    throw error;
  }
}

/**
 * Get customer's active discount assignments
 */
export async function getCustomerDiscountAssignments(customerId: string): Promise<any[]> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('customer_discount_assignments')
    .select(`
      *,
      discount_code:discount_codes(*)
    `)
    .eq('customer_id', customerId)
    .eq('used', false)
    .gte('expires_at', new Date().toISOString())
    .order('assigned_at', { ascending: false });

  if (error) throw error;
  return data;
}

/**
 * Generate a unique discount code
 */
export function generateDiscountCode(prefix: string = 'DISC'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Removed confusing chars
  const length = 8;
  let code = prefix;

  for (let i = 0; i < length; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return code;
}

/**
 * Calculate discount amount
 */
export function calculateDiscountAmount(
  subtotal: number,
  discountType: 'percentage' | 'fixed',
  discountValue: number
): number {
  if (discountType === 'percentage') {
    return Math.round((subtotal * discountValue / 100) * 100) / 100;
  } else {
    return Math.min(discountValue, subtotal);
  }
}
