import { NextRequest, NextResponse } from "next/server";
import { logger } from '@/lib/logger';
import { getCustomerSession, clearCustomerSession } from '@/lib/customer-auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

/**
 * Customer Session Verification API Route
 * GET /api/customer/auth/me
 *
 * Returns: { success: boolean, user?: object, error?: string }
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getCustomerSession();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Not authenticated" },
        { status: 401 }
      );
    }
    const supabase = getSupabaseAdmin();
    const { data: customer, error } = await supabase
      .from('customers')
      .select('id, email, first_name, last_name, email_verified_at, verified_email, client_id')
      .eq('id', session.customerId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error || !customer) {
      await clearCustomerSession();
      logger.error({ error: error?.message || error }, 'Customer session validation failed');
      return NextResponse.json(
        { success: false, error: "Session invalid or expired" },
        { status: 401 }
      );
    }

    let contactId = session.contactId;
    let contactRole = session.contactRole;
    let contactRelationship: string | null = null;
    let contactFirstName: string | null = null;
    let contactLastName: string | null = null;

    if (contactId) {
      const { data: contact, error: contactError } = await supabase
        .from('customer_contacts')
        .select('id, first_name, last_name, role, relationship')
        .eq('id', contactId)
        .eq('customer_id', session.customerId)
        .maybeSingle();

      if (contactError) {
        logger.error(
          { error: contactError.message, contactId, customerId: session.customerId },
          'Failed to verify household contact for session'
        );
      }

      if (!contact) {
        // Contact removed – clear session to prevent stale access
        await clearCustomerSession();
        return NextResponse.json(
          { success: false, error: "Session invalid or expired" },
          { status: 401 }
        );
      }

      contactId = contact.id;
      contactRole = contact.role === 'primary' ? 'primary' : 'secondary';
      contactRelationship = contact.relationship ?? null;
      contactFirstName = contact.first_name ?? null;
      contactLastName = contact.last_name ?? null;
    } else {
      contactRole = 'primary';
    }

    const responseUser = {
      id: customer.id,
      email: customer.email,
      first_name: contactFirstName ?? customer.first_name,
      last_name: contactLastName ?? customer.last_name,
      contact_id: contactId,
      contact_role: contactRole,
      relationship: contactRelationship,
      client_id: (customer as Record<string, unknown>).client_id ?? null,
      email_verified: Boolean(customer.email_verified_at ?? customer.verified_email),
    };

    return NextResponse.json({
      success: true,
      user: responseUser,
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Session verification error');
    return NextResponse.json(
      { success: false, error: "Failed to verify session" },
      { status: 500 }
    );
  }
}
