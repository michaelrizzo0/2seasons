/**
 * Mass Cancellation System
 * Handles cancellation of all bookings for a technician on a specific day
 * with automatic rescheduling options for customers
 */

import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { sendEmail } from '@/lib/email/send';
import { sendSMS } from '@/lib/notifications/sms';
import { format, addDays, startOfDay, endOfDay } from 'date-fns';
import { logger } from '@/lib/logger';
import {
  getAutoAssignCodesForCancellation,
  getAutoAssignCodesForReschedule,
  assignDiscountToCustomer,
  type DiscountCode,
} from '@/lib/discounts/discount-manager';

export interface MassCancellationReason {
  type: 'sick' | 'no_show' | 'emergency' | 'vacation' | 'other';
  description?: string;
}

export interface ReschedulingOption {
  date: Date;
  timeSlots: Array<{
    start: string; // HH:mm format
    end: string;
    available: boolean;
    technicianId?: string;
    technicianName?: string;
  }>;
}

export interface CancellationResult {
  success: boolean;
  totalBookings: number;
  cancelled: number;
  reschedulingOffered: number;
  errors: Array<{ bookingId: string; error: string }>;
  reschedulingLinks: Array<{
    customerId: string;
    bookingId: string;
    link: string;
  }>;
}

/**
 * Get all bookings for a technician on a specific date
 */
async function getBookingsForTechnicianDate(
  technicianId: string,
  date: Date
): Promise<any[]> {
  const supabase = getSupabaseAdmin();

  const start = startOfDay(date).toISOString();
  const end = endOfDay(date).toISOString();

  const { data, error } = await supabase
    .from('bookings')
    .select(`
      *,
      customer:customers(*),
      service:services(*)
    `)
    .eq('assigned_technician_id', technicianId)
    .gte('scheduled_start', start)
    .lte('scheduled_start', end)
    .in('status', ['scheduled', 'confirmed', 'en_route'])
    .order('scheduled_start');

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching bookings');
    throw error;
  }

  return data || [];
}

/**
 * Find alternative technicians for a specific time slot
 */
async function findAlternativeTechnicians(
  date: Date,
  startTime: string,
  endTime: string,
  originalTechnicianId: string,
  serviceType?: string
): Promise<any[]> {
  const supabase = getSupabaseAdmin();

  // Get all active technicians except the cancelled one
  const { data: technicians, error } = await supabase
    .from('employees')
    .select('*')
    .eq('role', 'technician')
    .eq('status', 'active')
    .neq('id', originalTechnicianId);

  if (error || !technicians) {
    return [];
  }

  const available = [];

  for (const tech of technicians) {
    // Check if technician is available in this time slot
    const { data: conflicts } = await supabase
      .from('bookings')
      .select('id')
      .eq('assigned_technician_id', tech.id)
      .eq('scheduled_date', format(date, 'yyyy-MM-dd'))
      .overlaps('scheduled_start', 'scheduled_end', [
        `${format(date, 'yyyy-MM-dd')} ${startTime}`,
        `${format(date, 'yyyy-MM-dd')} ${endTime}`,
      ])
      .single();

    if (!conflicts) {
      available.push(tech);
    }
  }

  return available;
}

/**
 * Generate rescheduling options for a cancelled booking
 */
async function generateReschedulingOptions(
  booking: any,
  numDays: number = 7
): Promise<ReschedulingOption[]> {
  const options: ReschedulingOption[] = [];
  const originalDate = new Date(booking.scheduled_start);

  // Try to find slots in the next N days
  for (let i = 1; i <= numDays; i++) {
    const checkDate = addDays(originalDate, i);
    const dateStr = format(checkDate, 'yyyy-MM-dd');

    // Find available technicians for similar time slots
    const timeSlots = [
      { start: '08:00', end: '10:00' },
      { start: '10:00', end: '12:00' },
      { start: '13:00', end: '15:00' },
      { start: '15:00', end: '17:00' },
    ];

    const availableSlots = [];

    for (const slot of timeSlots) {
      const techs = await findAlternativeTechnicians(
        checkDate,
        slot.start,
        slot.end,
        booking.assigned_technician_id,
        booking.service_type
      );

      if (techs.length > 0) {
        availableSlots.push({
          ...slot,
          available: true,
          technicianId: techs[0].id,
          technicianName: `${techs[0].first_name} ${techs[0].last_name}`,
        });
      } else {
        availableSlots.push({
          ...slot,
          available: false,
        });
      }
    }

    // Only include days with at least one available slot
    if (availableSlots.some(s => s.available)) {
      options.push({
        date: checkDate,
        timeSlots: availableSlots,
      });
    }
  }

  return options;
}

/**
 * Create a unique rescheduling token for a booking
 */
async function createReschedulingToken(
  bookingId: string,
  options: ReschedulingOption[]
): Promise<string> {
  const supabase = getSupabaseAdmin();

  const token = `reschedule_${bookingId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  await supabase.from('rescheduling_tokens').insert({
    token,
    booking_id: bookingId,
    options: JSON.stringify(options),
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
    used: false,
  });

  return token;
}

/**
 * Cancel all bookings for a technician on a specific day
 */
export async function massCancelTechnicianDay(
  technicianId: string,
  date: Date,
  reason: MassCancellationReason,
  cancelledBy: string
): Promise<CancellationResult> {
  const supabase = getSupabaseAdmin();

  const result: CancellationResult = {
    success: true,
    totalBookings: 0,
    cancelled: 0,
    reschedulingOffered: 0,
    errors: [],
    reschedulingLinks: [],
  };

  try {
    // Get all bookings for this technician on this date
    const bookings = await getBookingsForTechnicianDate(technicianId, date);
    result.totalBookings = bookings.length;

    if (bookings.length === 0) {
      return result;
    }

    // Get auto-assign discount code for cancellations
    const discountCodes = await getAutoAssignCodesForCancellation();
    const discountCode = discountCodes.length > 0 ? discountCodes[0] : null;

    // Process each booking
    for (const booking of bookings) {
      try {
        // Generate rescheduling options
        const options = await generateReschedulingOptions(booking);

        // Create rescheduling token
        const token = await createReschedulingToken(booking.id, options);
        const reschedulingLink = `${process.env.NEXT_PUBLIC_APP_URL}/customer/reschedule/${token}`;

        result.reschedulingLinks.push({
          customerId: booking.customer_id,
          bookingId: booking.id,
          link: reschedulingLink,
        });

        // Cancel the booking
        const { error: cancelError } = await supabase
          .from('bookings')
          .update({
            status: 'cancelled',
            cancellation_reason: `Mass cancellation: ${reason.type}${reason.description ? ' - ' + reason.description : ''}`,
            cancelled_at: new Date().toISOString(),
            cancelled_by: cancelledBy,
          })
          .eq('id', booking.id);

        if (cancelError) {
          throw cancelError;
        }

        // Log in audit trail
        await supabase.from('booking_audit_log').insert({
          booking_id: booking.id,
          action: 'mass_cancelled',
          performed_by: cancelledBy,
          changes: {
            reason: reason.type,
            description: reason.description,
            original_date: format(date, 'yyyy-MM-dd'),
            rescheduling_offered: options.length > 0,
          },
          timestamp: new Date().toISOString(),
        });

        result.cancelled++;

        // Assign discount code to customer if available
        if (discountCode) {
          try {
            await assignDiscountToCustomer(
              booking.customer_id,
              discountCode.id,
              'cancellation',
              booking.id,
              cancelledBy,
              30 // expires in 30 days
            );
          } catch (error) {
            logger.error({ error: error.message || error, stack: error.stack }, 'Error assigning discount code');
          }
        }

        // Send notifications to customer
        if (options.length > 0) {
          await sendCancellationWithReschedulingNotification(
            booking,
            reason,
            options,
            reschedulingLink,
            discountCode
          );
          result.reschedulingOffered++;
        } else {
          await sendCancellationNotification(booking, reason, discountCode);
        }
      } catch (error: any) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Error cancelling booking ${booking.id}');
        result.errors.push({
          bookingId: booking.id,
          error: error.message,
        });
        result.success = false;
      }
    }

    // Log the mass cancellation event
    await supabase.from('mass_cancellation_log').insert({
      technician_id: technicianId,
      date: format(date, 'yyyy-MM-dd'),
      reason: reason.type,
      reason_description: reason.description,
      total_bookings: result.totalBookings,
      cancelled_count: result.cancelled,
      rescheduling_offered_count: result.reschedulingOffered,
      performed_by: cancelledBy,
      performed_at: new Date().toISOString(),
    });

    return result;
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Mass cancellation error');
    throw error;
  }
}

/**
 * Send cancellation notification with rescheduling options
 */
async function sendCancellationWithReschedulingNotification(
  booking: any,
  reason: MassCancellationReason,
  options: ReschedulingOption[],
  reschedulingLink: string,
  discountCode: DiscountCode | null
): Promise<void> {
  const customer = booking.customer;
  const dateStr = format(new Date(booking.scheduled_start), 'EEEE, MMMM d, yyyy');
  const timeStr = format(new Date(booking.scheduled_start), 'h:mm a');

  // Email notification
  await sendEmail({
    to: customer.email,
    subject: `Important: Your HVAC Appointment on ${dateStr} Needs to be Rescheduled`,
    html: generateReschedulingEmailHTML(
      customer,
      booking,
      dateStr,
      timeStr,
      reason,
      options,
      reschedulingLink,
      discountCode
    ),
  });

  // SMS notification
  if (customer.phone) {
    const smsMessage = generateReschedulingSMS(
      customer.first_name,
      dateStr,
      timeStr,
      reschedulingLink,
      discountCode
    );

    await sendSMS({
      to: customer.phone,
      message: smsMessage,
    });
  }
}

/**
 * Send simple cancellation notification (no rescheduling options)
 */
async function sendCancellationNotification(
  booking: any,
  reason: MassCancellationReason,
  discountCode: DiscountCode | null
): Promise<void> {
  const customer = booking.customer;
  const dateStr = format(new Date(booking.scheduled_start), 'EEEE, MMMM d, yyyy');
  const timeStr = format(new Date(booking.scheduled_start), 'h:mm a');

  const discountHTML = discountCode
    ? `
      <div style="background-color: #D1FAE5; border-left: 4px solid #10B981; padding: 15px; margin: 20px 0;">
        <p style="margin: 0; font-weight: bold; color: #065F46;">🎁 Apology Discount Code</p>
        <p style="margin: 10px 0 0 0; color: #065F46;">
          As an apology for the inconvenience, please use code <strong style="font-size: 18px;">${discountCode.code}</strong>
          to receive ${discountCode.discount_type === 'percentage' ? `${discountCode.discount_value}% off` : `$${discountCode.discount_value} off`}
          your next service. Valid for 30 days.
        </p>
      </div>
    `
    : '';

  await sendEmail({
    to: customer.email,
    subject: `Important: Your HVAC Appointment on ${dateStr} Has Been Cancelled`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #DC2626;">Appointment Cancelled</h2>
        <p>Dear ${customer.first_name},</p>
        <p>We regret to inform you that your scheduled HVAC appointment has been cancelled due to an unexpected technician unavailability.</p>
        <div style="background-color: #FEF2F2; border-left: 4px solid #DC2626; padding: 15px; margin: 20px 0;">
          <p style="margin: 0;"><strong>Original Appointment:</strong></p>
          <p style="margin: 5px 0;">${dateStr} at ${timeStr}</p>
          <p style="margin: 5px 0;"><strong>Service:</strong> ${booking.service?.name || 'Service'}</p>
        </div>
        ${discountHTML}
        <p>Please contact us at <strong>(262) 275-5800</strong> to reschedule your appointment.</p>
        <p>We sincerely apologize for any inconvenience this may cause.</p>
        <p>Best regards,<br>2 Seasons Heating & Cooling Team</p>
      </div>
    `,
  });

  const discountSMS = discountCode
    ? ` Use code ${discountCode.code} for ${discountCode.discount_type === 'percentage' ? `${discountCode.discount_value}% off` : `$${discountCode.discount_value} off`} your next service.`
    : '';

  if (customer.phone) {
    await sendSMS({
      to: customer.phone,
      message: `2 Seasons Heating & Cooling: Your appointment on ${dateStr} at ${timeStr} has been cancelled. Please call (262) 275-5800 to reschedule.${discountSMS} We apologize for the inconvenience.`,
    });
  }
}

/**
 * Generate HTML for rescheduling email
 */
function generateReschedulingEmailHTML(
  customer: any,
  booking: any,
  dateStr: string,
  timeStr: string,
  reason: MassCancellationReason,
  options: ReschedulingOption[],
  reschedulingLink: string,
  discountCode: DiscountCode | null
): string {
  const optionsHTML = options.slice(0, 3).map(option => {
    const availableSlots = option.timeSlots.filter(s => s.available);
    return `
      <div style="background-color: #F0F9FF; border: 1px solid #0EA5E9; border-radius: 8px; padding: 15px; margin: 10px 0;">
        <h4 style="margin: 0 0 10px 0; color: #0369A1;">${format(option.date, 'EEEE, MMMM d')}</h4>
        ${availableSlots.map(slot => `
          <a href="${reschedulingLink}?date=${format(option.date, 'yyyy-MM-dd')}&time=${slot.start}"
             style="display: inline-block; background-color: #0EA5E9; color: white; padding: 8px 16px; margin: 5px; text-decoration: none; border-radius: 6px;">
            ${slot.start} - ${slot.end}
          </a>
        `).join('')}
      </div>
    `;
  }).join('');

  const discountHTML = discountCode
    ? `
      <div style="background-color: #D1FAE5; border: 2px solid #10B981; border-radius: 12px; padding: 20px; margin: 25px 0; text-align: center;">
        <h3 style="margin: 0 0 10px 0; color: #065F46; font-size: 20px;">🎁 Apology Discount Code</h3>
        <p style="margin: 0 0 15px 0; color: #065F46; font-size: 14px;">
          To make up for this inconvenience, we're offering you:
        </p>
        <div style="background-color: white; border-radius: 8px; padding: 15px; margin: 15px 0;">
          <p style="margin: 0 0 5px 0; color: #059669; font-size: 16px; font-weight: bold; letter-spacing: 2px;">
            ${discountCode.code}
          </p>
          <p style="margin: 0; color: #065F46; font-size: 24px; font-weight: bold;">
            ${discountCode.discount_type === 'percentage' ? `${discountCode.discount_value}% OFF` : `$${discountCode.discount_value} OFF`}
          </p>
        </div>
        <p style="margin: 10px 0 0 0; color: #047857; font-size: 13px;">
          Use this code when booking your next service. Valid for 30 days.
        </p>
      </div>
    `
    : '';

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #DC2626;">Appointment Rescheduling Required</h2>
      <p>Dear ${customer.first_name},</p>
      <p>We need to reschedule your upcoming HVAC appointment due to an unexpected technician unavailability.</p>

      <div style="background-color: #FEF2F2; border-left: 4px solid #DC2626; padding: 15px; margin: 20px 0;">
        <p style="margin: 0;"><strong>Original Appointment:</strong></p>
        <p style="margin: 5px 0;">${dateStr} at ${timeStr}</p>
        <p style="margin: 5px 0;"><strong>Service:</strong> ${booking.service?.name || 'Service'}</p>
      </div>

      ${discountHTML}

      <h3 style="color: #0369A1;">Available Alternative Times:</h3>
      <p>Click a time slot below to automatically reschedule:</p>

      ${optionsHTML}

      <p style="margin-top: 20px; text-align: center;">
        <a href="${reschedulingLink}"
           style="display: inline-block; background-color: #3B82F6; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
          View All Available Times
        </a>
      </p>

      <p style="color: #6B7280; font-size: 14px; margin-top: 30px;">
        If none of these times work for you, please call us at <strong>(262) 275-5800</strong> and we'll find a time that fits your schedule.
      </p>

      <p>We sincerely apologize for any inconvenience and appreciate your understanding.</p>

      <p>Best regards,<br>2 Seasons Heating & Cooling Team</p>
    </div>
  `;
}

/**
 * Generate SMS message for rescheduling
 */
function generateReschedulingSMS(
  firstName: string,
  dateStr: string,
  timeStr: string,
  link: string,
  discountCode: DiscountCode | null
): string {
  const discountText = discountCode
    ? ` Use code ${discountCode.code} for ${discountCode.discount_type === 'percentage' ? `${discountCode.discount_value}% off` : `$${discountCode.discount_value} off`}.`
    : '';
  return `Hi ${firstName}, your 2 Seasons Heating & Cooling appointment on ${dateStr} at ${timeStr} needs to be rescheduled.${discountText} View times & reschedule: ${link}`;
}
