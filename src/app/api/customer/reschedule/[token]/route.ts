/**
 * Customer Rescheduling API (Token-based, no auth required)
 * GET /api/customer/reschedule/[token] - Get rescheduling options
 * POST /api/customer/reschedule/[token] - Confirm new booking
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { sendEmail } from '@/lib/email/send';
import { sendSMS } from '@/lib/notifications/sms';
import { format } from 'date-fns';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{
    token: string;
  }>;
}

/**
 * GET - Retrieve rescheduling options for token
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { token } = await params;
    const supabase = getSupabaseAdmin();

    // Get rescheduling token
    const { data: tokenData, error: tokenError } = await supabase
      .from('rescheduling_tokens')
      .select(`
        *,
        booking:bookings(
          id,
          scheduled_start,
          scheduled_end,
          customer:customers(
            id,
            first_name,
            last_name,
            email,
            phone
          ),
          service:services(
            id,
            name,
            description,
            duration
          )
        )
      `)
      .eq('token', token)
      .single();

    if (tokenError || !tokenData) {
      return NextResponse.json(
        { error: 'Invalid or expired rescheduling link' },
        { status: 404 }
      );
    }

    // Check if token is expired
    if (new Date(tokenData.expires_at) < new Date()) {
      return NextResponse.json(
        { error: 'This rescheduling link has expired. Please contact us to reschedule.' },
        { status: 410 }
      );
    }

    // Check if token was already used
    if (tokenData.used) {
      return NextResponse.json(
        {
          error: 'This rescheduling link has already been used',
          rescheduled: true,
          newBookingId: tokenData.new_booking_id
        },
        { status: 410 }
      );
    }

    // Parse options from JSON
    const options = typeof tokenData.options === 'string'
      ? JSON.parse(tokenData.options)
      : tokenData.options;

    return NextResponse.json({
      success: true,
      originalBooking: tokenData.booking,
      options,
      expiresAt: tokenData.expires_at,
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[Reschedule GET] Error');

    return NextResponse.json(
      {
        error: 'Failed to load rescheduling options',
        details: error.message
      },
      { status: 500 }
    );
  }
}

/**
 * POST - Confirm rescheduling
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { token } = await params;
    const body = await request.json();
    const { date, time, technicianId } = body;

    if (!date || !time) {
      return NextResponse.json(
        { error: 'Missing required fields: date, time' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Get and validate token
    const { data: tokenData, error: tokenError } = await supabase
      .from('rescheduling_tokens')
      .select(`
        *,
        booking:bookings(
          *,
          customer:customers(*),
          service:services(*)
        )
      `)
      .eq('token', token)
      .single();

    if (tokenError || !tokenData) {
      return NextResponse.json(
        { error: 'Invalid rescheduling link' },
        { status: 404 }
      );
    }

    if (tokenData.used) {
      return NextResponse.json(
        { error: 'This link has already been used' },
        { status: 410 }
      );
    }

    if (new Date(tokenData.expires_at) < new Date()) {
      return NextResponse.json(
        { error: 'This link has expired' },
        { status: 410 }
      );
    }

    const originalBooking = tokenData.booking;

    // Parse selected date and time
    const scheduledStart = new Date(`${date}T${time}:00`);
    const duration = originalBooking.service?.duration || 120; // Default 2 hours
    const scheduledEnd = new Date(scheduledStart.getTime() + duration * 60 * 1000);

    // Check if technician is available (if specified)
    if (technicianId) {
      const { data: conflicts } = await supabase
        .from('bookings')
        .select('id')
        .eq('assigned_technician_id', technicianId)
        .eq('status', 'scheduled')
        .or(`scheduled_start.lte.${scheduledEnd.toISOString()},scheduled_end.gte.${scheduledStart.toISOString()}`)
        .limit(1);

      if (conflicts && conflicts.length > 0) {
        return NextResponse.json(
          { error: 'This time slot is no longer available. Please select another time.' },
          { status: 409 }
        );
      }
    }

    // Create new booking
    const { data: newBooking, error: bookingError } = await supabase
      .from('bookings')
      .insert({
        customer_id: originalBooking.customer_id,
        service_id: originalBooking.service_id,
        assigned_technician_id: technicianId || originalBooking.assigned_technician_id,
        scheduled_start: scheduledStart.toISOString(),
        scheduled_end: scheduledEnd.toISOString(),
        scheduled_date: date,
        status: 'scheduled',
        notes: `Rescheduled from ${format(new Date(originalBooking.scheduled_start), 'MMM d, yyyy h:mm a')}`,
        booking_type: originalBooking.booking_type,
        service_address: originalBooking.service_address,
        service_city: originalBooking.service_city,
        service_state: originalBooking.service_state,
        service_zip: originalBooking.service_zip,
      })
      .select()
      .single();

    if (bookingError) {
      logger.error({ data: bookingError }, '[Reschedule] Booking creation error');
      throw bookingError;
    }

    // Mark token as used
    await supabase
      .from('rescheduling_tokens')
      .update({
        used: true,
        used_at: new Date().toISOString(),
        new_booking_id: newBooking.id,
      })
      .eq('id', tokenData.id);

    // Log in audit trail
    await supabase.from('booking_audit_log').insert({
      booking_id: newBooking.id,
      action: 'rescheduled_by_customer',
      performed_by: originalBooking.customer_id,
      changes: {
        original_booking_id: originalBooking.id,
        original_date: originalBooking.scheduled_start,
        new_date: scheduledStart.toISOString(),
        via_token: true,
      },
      timestamp: new Date().toISOString(),
    });

    // Send confirmation emails and SMS
    const customer = originalBooking.customer;
    const service = originalBooking.service;

    await sendEmail({
      to: customer.email,
      subject: 'Appointment Rescheduled - Confirmation',
      html: generateConfirmationEmail(customer, service, scheduledStart, newBooking),
    });

    if (customer.phone) {
      await sendSMS({
        to: customer.phone,
        message: `Your 2Seasons HVAC appointment has been rescheduled to ${format(scheduledStart, 'EEEE, MMM d')} at ${format(scheduledStart, 'h:mm a')}. Confirmation #${newBooking.id?.slice(0, 8)}`,
      });
    }

    return NextResponse.json({
      success: true,
      booking: newBooking,
      confirmationNumber: newBooking.id?.slice(0, 8).toUpperCase(),
      message: 'Your appointment has been successfully rescheduled!',
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[Reschedule POST] Error');

    return NextResponse.json(
      {
        error: 'Failed to reschedule appointment',
        details: error.message
      },
      { status: 500 }
    );
  }
}

/**
 * Generate confirmation email HTML
 */
function generateConfirmationEmail(
  customer: any,
  service: any,
  scheduledStart: Date,
  booking: any
): string {
  const dateStr = format(scheduledStart, 'EEEE, MMMM d, yyyy');
  const timeStr = format(scheduledStart, 'h:mm a');

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%); color: white; padding: 30px; text-align: center;">
        <h1 style="margin: 0; font-size: 28px;">✓ Appointment Confirmed</h1>
      </div>

      <div style="padding: 30px; background-color: #F9FAFB;">
        <p style="font-size: 18px; color: #111827;">Dear ${customer.first_name},</p>

        <p style="color: #374151; line-height: 1.6;">
          Your HVAC appointment has been successfully rescheduled! Here are your new appointment details:
        </p>

        <div style="background-color: white; border-radius: 12px; padding: 24px; margin: 24px 0; border: 2px solid #3B82F6;">
          <h2 style="margin: 0 0 16px 0; color: #1F2937; font-size: 20px;">Appointment Details</h2>

          <div style="margin-bottom: 12px;">
            <span style="color: #6B7280; font-size: 14px;">DATE & TIME</span>
            <div style="color: #111827; font-size: 18px; font-weight: bold;">${dateStr}</div>
            <div style="color: #111827; font-size: 18px; font-weight: bold;">${timeStr}</div>
          </div>

          <div style="margin-bottom: 12px;">
            <span style="color: #6B7280; font-size: 14px;">SERVICE</span>
            <div style="color: #111827; font-size: 16px;">${service?.name || 'HVAC Service'}</div>
          </div>

          <div style="margin-bottom: 12px;">
            <span style="color: #6B7280; font-size: 14px;">CONFIRMATION NUMBER</span>
            <div style="color: #111827; font-size: 16px; font-family: monospace;">${booking.id?.slice(0, 8).toUpperCase()}</div>
          </div>
        </div>

        <div style="background-color: #EFF6FF; border-left: 4px solid #3B82F6; padding: 16px; margin: 24px 0; border-radius: 4px;">
          <p style="margin: 0; color: #1E40AF; font-size: 14px;">
            <strong>What to expect:</strong> Our technician will arrive during your scheduled time window. Please ensure someone 18+ is home and that the work area is accessible.
          </p>
        </div>

        <div style="text-align: center; margin: 32px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL}/customer/bookings/${booking.id}"
             style="display: inline-block; background-color: #3B82F6; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
            View Appointment Details
          </a>
        </div>

        <p style="color: #6B7280; font-size: 14px; line-height: 1.6;">
          Need to make changes? Contact us at <strong>(262) 203-6971</strong> or reply to this email.
        </p>

        <p style="color: #374151; margin-top: 24px;">
          Thank you for choosing 2Seasons HVAC!<br>
          <strong>The 2Seasons Team</strong>
        </p>
      </div>

      <div style="background-color: #111827; color: #9CA3AF; padding: 24px; text-align: center; font-size: 12px;">
        <p style="margin: 0;">2Seasons HVAC | Lake Geneva, WI</p>
        <p style="margin: 8px 0 0 0;">(262) 203-6971 | info@2seasonsheating.com</p>
      </div>
    </div>
  `;
}
