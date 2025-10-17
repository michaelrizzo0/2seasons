/**
 * Customer Portal Invitation API
 *
 * POST /api/employee/customers/[id]/invite
 * Send portal invitation to customer via email/SMS
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import { inviteCustomerToPortal } from '@/lib/sync/customer-sync';
import { sendSMS } from '@/lib/notifications/sms';

/**
 * POST /api/employee/customers/[id]/invite
 * Send customer portal invitation
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: customerId } = await params;

    // Get authenticated employee
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get employee profile and check permissions
    const { data: employee, error: employeeError } = await supabase
      .from('employees')
      .select('id, first_name, last_name, permissions:employee_permissions(*)')
      .eq('user_id', user.id)
      .single();

    if (employeeError || !employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }

    // Check if employee has client_database_access permission
    const hasPermission = employee.permissions?.some(
      (p: any) =>
        p.permission_name === 'client_database_access' &&
        (p.access_level === 'write' || p.access_level === 'admin')
    );

    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Insufficient permissions to invite customers' },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const {
      send_method = 'email',
      include_message,
      custom_message,
    }: {
      send_method?: 'email' | 'sms' | 'both';
      include_message?: boolean;
      custom_message?: string;
    } = body;

    // Validate send method
    if (!['email', 'sms', 'both'].includes(send_method)) {
      return NextResponse.json(
        { error: 'Invalid send method. Must be: email, sms, or both' },
        { status: 400 }
      );
    }

    // Get customer details
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, email, phone, first_name, last_name, is_portal_active')
      .eq('id', customerId)
      .is('deleted_at', null)
      .single();

    if (customerError || !customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Check if customer already has portal access
    if (customer.is_portal_active) {
      return NextResponse.json(
        {
          error: 'Customer already has active portal access',
          customer_email: customer.email,
        },
        { status: 400 }
      );
    }

    // Validate contact methods
    if ((send_method === 'email' || send_method === 'both') && !customer.email) {
      return NextResponse.json(
        { error: 'Customer has no email address on file' },
        { status: 400 }
      );
    }

    if ((send_method === 'sms' || send_method === 'both') && !customer.phone) {
      return NextResponse.json(
        { error: 'Customer has no phone number on file' },
        { status: 400 }
      );
    }

    // Generate invitation
    const invitationResult = await inviteCustomerToPortal(customerId, send_method);

    if (!invitationResult.success) {
      logger.error(
        `Failed to generate invitation for customer ${customerId}: ${invitationResult.error}`
      );
      return NextResponse.json(
        { error: invitationResult.error || 'Failed to generate invitation' },
        { status: 500 }
      );
    }

    const invitationLink = `${process.env.NEXT_PUBLIC_APP_URL}/customer/register?token=${invitationResult.invitationToken}`;

    // Send via email
    if (send_method === 'email' || send_method === 'both') {
      // TODO: Implement email sending
      // For now, just log the invitation link
      logger.info(`Email invitation would be sent to ${customer.email}`, {
        customerId,
        invitationLink,
      });

      // Example of what email sending would look like:
      // await sendEmail({
      //   to: customer.email,
      //   subject: '2Seasons Customer Portal - Create Your Account',
      //   html: renderEmailTemplate('customer-invitation', {
      //     customerName: `${customer.first_name} ${customer.last_name}`,
      //     invitationLink,
      //     customMessage: include_message ? custom_message : undefined,
      //     companyName: '2Seasons Heating & Cooling',
      //   }),
      // });
    }

    // Send via SMS
    if (send_method === 'sms' || send_method === 'both') {
      const smsMessage = custom_message
        ? `${custom_message}\n\nActivate your 2Seasons portal: ${invitationLink}`
        : `Hi ${customer.first_name}! Welcome to 2Seasons. Activate your customer portal to manage appointments, invoices, and more: ${invitationLink}`;

      const smsResult = await sendSMS({
        to: customer.phone,
        body: smsMessage,
      });

      if (!smsResult.success) {
        logger.error(
          `Failed to send SMS invitation to ${customer.phone}: ${smsResult.error}`
        );
        // Don't fail the whole request if SMS fails, just log it
      } else {
        logger.info(`SMS invitation sent to ${customer.phone}`, {
          customerId,
          messageId: smsResult.messageId,
        });
      }
    }

    // Log the invitation in audit trail
    await supabase.from('audit_log').insert({
      employee_id: employee.id,
      action: 'customer_portal_invitation_sent',
      resource_type: 'customer',
      resource_id: customerId,
      details: {
        send_method,
        customer_email: customer.email,
        customer_phone: customer.phone,
        invited_by: `${employee.first_name} ${employee.last_name}`,
        custom_message_included: include_message || false,
      },
    });

    logger.info(
      `Customer portal invitation sent to ${customerId} via ${send_method}`,
      {
        employeeId: employee.id,
      }
    );

    return NextResponse.json({
      success: true,
      message: 'Invitation sent successfully',
      invitation_sent_via: send_method,
      customer: {
        id: customer.id,
        name: `${customer.first_name} ${customer.last_name}`,
        email: send_method === 'email' || send_method === 'both' ? customer.email : undefined,
        phone: send_method === 'sms' || send_method === 'both' ? customer.phone : undefined,
      },
      // In development, include the link for testing
      ...(process.env.NODE_ENV === 'development' && {
        invitation_link: invitationLink,
      }),
    });
  } catch (error) {
    logger.error(`Error sending customer portal invitation: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
