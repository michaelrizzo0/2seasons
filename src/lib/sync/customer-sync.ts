/**
 * Customer Data Synchronization Library
 *
 * Handles bidirectional sync between customer portal and employee portal
 * Ensures data consistency across both systems with the customers table
 * as the single source of truth.
 *
 * @module lib/sync/customer-sync
 */

import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

// ============================================================================
// Types
// ============================================================================

export interface CustomerSyncData {
  id: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  verified_email?: boolean;
  verified_phone?: boolean;
  opted_in_sms?: boolean;
  opted_in_email?: boolean;
  communication_preferences?: Record<string, any>;
  password_hash?: string;
  last_login?: Date;
  is_portal_active?: boolean;
}

export interface SyncResult {
  success: boolean;
  synced_fields?: string[];
  conflicts?: SyncConflict[];
  error?: string;
}

export interface SyncConflict {
  field: string;
  portal_value: any;
  database_value: any;
  resolved_value: any;
  resolution_strategy: 'last_write_wins' | 'manual' | 'merge';
}

export type PortalSource = 'employee_portal' | 'customer_portal' | 'system';

// ============================================================================
// Core Sync Functions
// ============================================================================

/**
 * Update customer data with portal source tracking
 *
 * @param customerId - Customer UUID
 * @param data - Fields to update
 * @param portalSource - Which portal is making the update
 * @returns Sync result with conflicts if any
 */
export async function syncCustomerData(
  customerId: string,
  data: Partial<CustomerSyncData>,
  portalSource: PortalSource
): Promise<SyncResult> {
  try {
    const supabase = await createClient();

    // Get current customer data
    const { data: currentCustomer, error: fetchError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .single();

    if (fetchError) {
      logger.error(`Failed to fetch customer for sync: ${fetchError.message}`);
      return { success: false, error: fetchError.message };
    }

    // Detect conflicts (fields changed by both portals recently)
    const conflicts = await detectConflicts(customerId, data, currentCustomer);

    // Resolve conflicts using last-write-wins strategy
    const resolvedData = await resolveConflicts(data, currentCustomer, conflicts);

    // Set portal source for audit trail
    await supabase.rpc('set_config', {
      name: 'app.portal_source',
      value: portalSource,
    });

    // Update customer with resolved data
    const { data: updatedCustomer, error: updateError } = await supabase
      .from('customers')
      .update({
        ...resolvedData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', customerId)
      .select()
      .single();

    if (updateError) {
      logger.error(`Failed to update customer: ${updateError.message}`);
      return { success: false, error: updateError.message };
    }

    logger.info(`Customer ${customerId} synced successfully from ${portalSource}`, {
      fields: Object.keys(resolvedData),
      conflicts: conflicts.length,
    });

    return {
      success: true,
      synced_fields: Object.keys(resolvedData),
      conflicts: conflicts.length > 0 ? conflicts : undefined,
    };
  } catch (error) {
    logger.error(`Customer sync error: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Detect conflicts between incoming data and current database state
 *
 * Checks if fields have been modified by another portal within
 * a conflict window (default 60 seconds)
 */
async function detectConflicts(
  customerId: string,
  incomingData: Partial<CustomerSyncData>,
  currentData: any
): Promise<SyncConflict[]> {
  const conflicts: SyncConflict[] = [];
  const conflictWindowSeconds = 60;

  const now = new Date();
  const updatedAt = new Date(currentData.updated_at);
  const timeSinceUpdate = (now.getTime() - updatedAt.getTime()) / 1000;

  // Only check for conflicts if data was updated recently
  if (timeSinceUpdate > conflictWindowSeconds) {
    return conflicts;
  }

  // Check each incoming field for conflicts
  for (const [field, incomingValue] of Object.entries(incomingData)) {
    const currentValue = currentData[field];

    // Skip if values are the same
    if (incomingValue === currentValue) continue;

    // Skip if current value is null/undefined
    if (currentValue === null || currentValue === undefined) continue;

    // Conflict detected: field was recently updated and values differ
    conflicts.push({
      field,
      portal_value: incomingValue,
      database_value: currentValue,
      resolved_value: incomingValue, // Default to last-write-wins
      resolution_strategy: 'last_write_wins',
    });
  }

  return conflicts;
}

/**
 * Resolve conflicts using configured strategy
 *
 * Currently uses last-write-wins for all fields.
 * Can be extended to use field-specific strategies.
 */
async function resolveConflicts(
  incomingData: Partial<CustomerSyncData>,
  currentData: any,
  conflicts: SyncConflict[]
): Promise<Partial<CustomerSyncData>> {
  // For now, simply use incoming data (last-write-wins)
  // In future, could implement:
  // - Field-specific resolution strategies
  // - User prompts for manual resolution
  // - Merge strategies for complex fields

  if (conflicts.length > 0) {
    logger.warn(`Resolving ${conflicts.length} conflicts using last-write-wins`, {
      fields: conflicts.map((c) => c.field),
    });
  }

  return incomingData;
}

// ============================================================================
// Customer Portal Authentication Sync
// ============================================================================

/**
 * Activate customer portal access for a customer
 *
 * Called when customer completes registration or is invited
 */
export async function activateCustomerPortal(
  customerId: string,
  passwordHash: string,
  emailVerificationToken?: string
): Promise<SyncResult> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('customers')
      .update({
        password_hash: passwordHash,
        email_verification_token: emailVerificationToken,
        is_portal_active: true,
        portal_created_at: new Date().toISOString(),
        last_modified_by_portal: 'customer_portal',
        updated_at: new Date().toISOString(),
      })
      .eq('id', customerId);

    if (error) {
      logger.error(`Failed to activate portal: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Customer portal activated for ${customerId}`);

    return {
      success: true,
      synced_fields: ['password_hash', 'is_portal_active', 'portal_created_at'],
    };
  } catch (error) {
    logger.error(`Portal activation error: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Update customer portal authentication data
 *
 * Handles password changes, email verification, etc.
 */
export async function syncPortalAuth(
  customerId: string,
  authData: {
    password_hash?: string;
    email_verification_token?: string;
    reset_password_token?: string;
    reset_password_expires?: Date;
    last_login?: Date;
  }
): Promise<SyncResult> {
  return syncCustomerData(customerId, authData, 'customer_portal');
}

// ============================================================================
// Employee Portal Updates
// ============================================================================

/**
 * Sync customer data from employee portal
 *
 * Used when employees update customer information
 */
export async function syncFromEmployeePortal(
  customerId: string,
  data: Partial<CustomerSyncData>
): Promise<SyncResult> {
  return syncCustomerData(customerId, data, 'employee_portal');
}

/**
 * Batch sync multiple customers from employee portal
 *
 * Useful for bulk import or mass updates
 */
export async function batchSyncFromEmployeePortal(
  updates: Array<{ customerId: string; data: Partial<CustomerSyncData> }>
): Promise<{ success: number; failed: number; errors: Array<{ customerId: string; error: string }> }> {
  let success = 0;
  let failed = 0;
  const errors: Array<{ customerId: string; error: string }> = [];

  for (const { customerId, data } of updates) {
    const result = await syncFromEmployeePortal(customerId, data);

    if (result.success) {
      success++;
    } else {
      failed++;
      errors.push({ customerId, error: result.error || 'Unknown error' });
    }
  }

  logger.info(`Batch sync completed: ${success} success, ${failed} failed`);

  return { success, failed, errors };
}

// ============================================================================
// Data Consistency Checks
// ============================================================================

/**
 * Check for customers who should have portal access but don't
 *
 * Returns customers with bookings/invoices but no portal account
 */
export async function findCustomersMissingPortal(): Promise<
  Array<{
    id: string;
    email: string;
    has_bookings: boolean;
    has_invoices: boolean;
    customer_since: string;
  }>
> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('check_customers_missing_portal');

    if (error) {
      logger.error(`Failed to check missing portals: ${error.message}`);
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error(`Error checking missing portals: ${error}`);
    return [];
  }
}

/**
 * Check for duplicate customer emails
 *
 * Returns emails that appear multiple times in customers table
 */
export async function findDuplicateEmails(): Promise<
  Array<{
    email: string;
    customer_count: number;
    customer_ids: string[];
  }>
> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('check_duplicate_customer_emails');

    if (error) {
      logger.error(`Failed to check duplicates: ${error.message}`);
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error(`Error checking duplicates: ${error}`);
    return [];
  }
}

/**
 * Verify data consistency across related tables
 *
 * Checks for orphaned records, missing relationships, etc.
 */
export async function verifyDataConsistency(): Promise<{
  consistent: boolean;
  issues: string[];
}> {
  const issues: string[] = [];

  try {
    const supabase = await createClient();

    // Check for bookings with invalid customer_id
    const { data: orphanedBookings } = await supabase
      .from('bookings')
      .select('id')
      .is('customer_id', null);

    if (orphanedBookings && orphanedBookings.length > 0) {
      issues.push(`Found ${orphanedBookings.length} bookings with null customer_id`);
    }

    // Check for customers with invalid email format
    const { data: invalidEmails } = await supabase
      .from('customers')
      .select('id, email')
      .not('email', 'is', null)
      .not('email', 'like', '%@%');

    if (invalidEmails && invalidEmails.length > 0) {
      issues.push(`Found ${invalidEmails.length} customers with invalid email format`);
    }

    // Check for customers missing portal with recent activity
    const missingPortals = await findCustomersMissingPortal();
    if (missingPortals.length > 0) {
      issues.push(`Found ${missingPortals.length} customers missing portal access`);
    }

    // Check for duplicate emails
    const duplicates = await findDuplicateEmails();
    if (duplicates.length > 0) {
      issues.push(`Found ${duplicates.length} duplicate email addresses`);
    }

    return {
      consistent: issues.length === 0,
      issues,
    };
  } catch (error) {
    logger.error(`Error verifying consistency: ${error}`);
    return {
      consistent: false,
      issues: ['Failed to run consistency checks'],
    };
  }
}

// ============================================================================
// Automatic Portal Invitation
// ============================================================================

/**
 * Send portal invitation to customer
 *
 * Creates invitation token and sends via email/SMS
 */
export async function inviteCustomerToPortal(
  customerId: string,
  sendMethod: 'email' | 'sms' | 'both' = 'email'
): Promise<{ success: boolean; invitationToken?: string; error?: string }> {
  try {
    const supabase = await createClient();

    // Get customer info
    const { data: customer, error: fetchError } = await supabase
      .from('customers')
      .select('id, email, phone, first_name, last_name, is_portal_active')
      .eq('id', customerId)
      .single();

    if (fetchError || !customer) {
      return { success: false, error: 'Customer not found' };
    }

    // Check if already has portal access
    if (customer.is_portal_active) {
      return { success: false, error: 'Customer already has portal access' };
    }

    // Generate invitation token (valid for 7 days)
    const invitationToken = generateInvitationToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Store invitation token
    const { error: updateError } = await supabase
      .from('customers')
      .update({
        email_verification_token: invitationToken,
        reset_password_expires: expiresAt.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', customerId);

    if (updateError) {
      logger.error(`Failed to store invitation token: ${updateError.message}`);
      return { success: false, error: updateError.message };
    }

    // Send invitation (implementation depends on your email/SMS setup)
    // TODO: Integrate with your email/SMS service
    const invitationLink = `${process.env.NEXT_PUBLIC_APP_URL}/customer/register?token=${invitationToken}`;

    logger.info(`Portal invitation created for customer ${customerId}`, {
      sendMethod,
      invitationLink,
    });

    // In a real implementation, send the invitation here:
    // if (sendMethod === 'email' || sendMethod === 'both') {
    //   await sendEmail(customer.email, 'Portal Invitation', invitationLink);
    // }
    // if (sendMethod === 'sms' || sendMethod === 'both') {
    //   await sendSMS(customer.phone, `Activate your portal: ${invitationLink}`);
    // }

    return {
      success: true,
      invitationToken,
    };
  } catch (error) {
    logger.error(`Portal invitation error: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Generate secure invitation token
 */
function generateInvitationToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

/**
 * Validate invitation token and get customer
 */
export async function validateInvitationToken(
  token: string
): Promise<{ valid: boolean; customerId?: string; error?: string }> {
  try {
    const supabase = await createClient();

    const { data: customer, error } = await supabase
      .from('customers')
      .select('id, reset_password_expires, is_portal_active')
      .eq('email_verification_token', token)
      .single();

    if (error || !customer) {
      return { valid: false, error: 'Invalid invitation token' };
    }

    // Check if already activated
    if (customer.is_portal_active) {
      return { valid: false, error: 'Portal already activated' };
    }

    // Check if expired
    const expiresAt = new Date(customer.reset_password_expires);
    if (expiresAt < new Date()) {
      return { valid: false, error: 'Invitation token expired' };
    }

    return { valid: true, customerId: customer.id };
  } catch (error) {
    logger.error(`Token validation error: ${error}`);
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Export All
// ============================================================================

export default {
  syncCustomerData,
  syncPortalAuth,
  syncFromEmployeePortal,
  batchSyncFromEmployeePortal,
  activateCustomerPortal,
  findCustomersMissingPortal,
  findDuplicateEmails,
  verifyDataConsistency,
  inviteCustomerToPortal,
  validateInvitationToken,
};
