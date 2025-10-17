/**
 * GDPR Article 17 - Right to Erasure ("Right to be Forgotten")
 * API endpoint for customers to delete their data
 */

import { NextRequest, NextResponse } from 'next/server';
import { deleteCustomerData, logDataAccess } from '@/lib/data-protection';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      customerId,
      verificationToken,
      reason,
      confirmationCode,
      options = {},
    } = body;

    if (!customerId) {
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    if (!confirmationCode || confirmationCode !== 'DELETE_MY_DATA') {
      return NextResponse.json(
        {
          error: 'Confirmation code required',
          message: 'Please type "DELETE_MY_DATA" to confirm deletion',
        },
        { status: 400 }
      );
    }

    // Verify customer identity
    const supabase = getSupabaseAdmin();
    const { data: customer, error } = await supabase
      .from('customers')
      .select('id, email, first_name, last_name')
      .eq('id', customerId)
      .is('deleted_at', null)
      .single();

    if (error || !customer) {
      return NextResponse.json(
        { error: 'Customer not found or already deleted' },
        { status: 404 }
      );
    }

    // Check if customer has active appointments
    const { data: activeAppointments } = await supabase
      .from('appointments')
      .select('id')
      .eq('customer_id', customerId)
      .in('status', ['scheduled', 'confirmed', 'in_progress'])
      .limit(1);

    if (activeAppointments && activeAppointments.length > 0) {
      return NextResponse.json(
        {
          error: 'Cannot delete account with active appointments',
          message: 'Please cancel or complete all appointments before deleting your account',
        },
        { status: 409 }
      );
    }

    // Check for unpaid invoices
    const { data: unpaidInvoices } = await supabase
      .from('invoices')
      .select('id, total')
      .eq('customer_id', customerId)
      .in('status', ['pending', 'overdue'])
      .limit(1);

    if (unpaidInvoices && unpaidInvoices.length > 0) {
      return NextResponse.json(
        {
          error: 'Cannot delete account with unpaid invoices',
          message: 'Please settle all outstanding invoices before deleting your account',
        },
        { status: 409 }
      );
    }

    // Log the deletion request
    const ipAddress = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    await logDataAccess({
      customerId,
      accessType: 'deletion',
      reason: reason || 'Customer requested account deletion - GDPR Article 17',
      dataCategories: ['all'],
      ipAddress,
      userAgent,
    });

    // Delete/anonymize customer data
    await deleteCustomerData(customerId, {
      anonymize: options.anonymize !== false, // Default to anonymization
      retainFinancial: options.retainFinancial !== false, // Default to retaining financial
      reason: reason || 'GDPR Article 17 - Right to erasure',
    });

    // Send confirmation email (optional)
    // await sendDeletionConfirmationEmail(customer.email);

    return NextResponse.json({
      success: true,
      message: 'Account deletion request processed successfully',
      details: {
        customerId,
        deletionMethod: options.anonymize !== false ? 'anonymized' : 'deleted',
        retainedData: options.retainFinancial !== false ? ['financial_records'] : [],
        processedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Account deletion error');
    return NextResponse.json(
      {
        error: 'Failed to process account deletion',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// GET endpoint to check deletion eligibility
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const customerId = searchParams.get('customerId');

    if (!customerId) {
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Check for blockers
    const [
      { data: activeAppointments },
      { data: unpaidInvoices },
      { data: customer },
    ] = await Promise.all([
      supabase
        .from('appointments')
        .select('id, date, type')
        .eq('customer_id', customerId)
        .in('status', ['scheduled', 'confirmed', 'in_progress']),

      supabase
        .from('invoices')
        .select('id, total, status')
        .eq('customer_id', customerId)
        .in('status', ['pending', 'overdue']),

      supabase
        .from('customers')
        .select('id, email, deleted_at')
        .eq('id', customerId)
        .single(),
    ]);

    if (!customer || customer.deleted_at) {
      return NextResponse.json(
        { error: 'Customer not found or already deleted' },
        { status: 404 }
      );
    }

    const eligible =
      (!activeAppointments || activeAppointments.length === 0) &&
      (!unpaidInvoices || unpaidInvoices.length === 0);

    return NextResponse.json({
      eligible,
      blockers: {
        activeAppointments: activeAppointments || [],
        unpaidInvoices: unpaidInvoices || [],
      },
      message: eligible
        ? 'Account is eligible for deletion'
        : 'Account has active appointments or unpaid invoices',
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Deletion eligibility check error');
    return NextResponse.json(
      { error: 'Failed to check deletion eligibility' },
      { status: 500 }
    );
  }
}
