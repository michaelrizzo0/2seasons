/**
 * 2SEASONS HVAC - BOOKING NOTIFICATION LIBRARY
 *
 * Handles email and SMS notifications for booking events:
 * - Booking confirmation
 * - Booking rescheduled
 * - Booking cancelled
 * - Refund processed
 * - Reminder notifications
 */

import { createClient } from '@/lib/supabase-client';
import { generateBrandedEmail, createCTAButton, createInfoBox } from '@/lib/email/templates/base-template';
import { COMPANY_INFO } from '@/lib/company-info';
import { logger } from '@/lib/logger';

// Email service configuration (using Resend as example)
// Replace with your actual email service
const EMAIL_SERVICE_URL = process.env.EMAIL_SERVICE_URL || 'https://api.resend.com/emails';
const EMAIL_API_KEY = process.env.RESEND_API_KEY || '';
const FROM_EMAIL = process.env.FROM_EMAIL || COMPANY_INFO.email;

// SMS service configuration (using Twilio as example)
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || '';
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || '';
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER || '';

interface BookingNotificationBase {
  bookingId: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  serviceCategory: string;
}

interface RescheduleNotification extends BookingNotificationBase {
  oldStart: Date;
  oldEnd: Date;
  newStart: Date;
  newEnd: Date;
  technicianName?: string | null;
}

interface CancellationNotification extends BookingNotificationBase {
  scheduledStart: Date;
  scheduledEnd: Date;
  refundAmount: number;
  cancellationFee: number;
  policyApplied: string;
  reason?: string | null;
}

interface RefundNotification {
  customerId: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  refundAmount: number;
  refundMethod: string;
  bookingId: string;
  estimatedDays: number;
}

/**
 * Send booking rescheduled notification
 */
export async function sendBookingRescheduledNotification(
  data: RescheduleNotification
): Promise<boolean> {
  try {
    const supabase = createClient();

    // Format dates
    const oldDateTime = formatDateTime(data.oldStart);
    const newDateTime = formatDateTime(data.newStart);

    // Create in-app notification
    await supabase.from('customer_notifications').insert({
      customer_id: data.customerId,
      type: 'appointment',
      title: 'Booking Rescheduled',
      message: `Your ${data.serviceCategory} service has been rescheduled from ${oldDateTime} to ${newDateTime}`,
      action_url: `/customer/bookings/${data.bookingId}`,
      is_read: false
    });

    // Send email notification
    await sendEmail({
      to: data.customerEmail,
      subject: `Booking Rescheduled - ${COMPANY_INFO.name}`,
      html: generateRescheduleEmailHTML(data, oldDateTime, newDateTime),
      text: generateRescheduleEmailText(data, oldDateTime, newDateTime)
    });

    // Send SMS notification if phone available
    if (data.customerPhone) {
      await sendSMS({
        to: data.customerPhone,
        message: `${COMPANY_INFO.name}: Your ${data.serviceCategory} appointment has been rescheduled to ${newDateTime}. View details: ${process.env.NEXT_PUBLIC_APP_URL}/customer/bookings/${data.bookingId}`
      });
    }

    return true;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to send reschedule notification');
    return false;
  }
}

/**
 * Send booking cancelled notification
 */
export async function sendBookingCancelledNotification(
  data: CancellationNotification
): Promise<boolean> {
  try {
    const supabase = createClient();

    const dateTime = formatDateTime(data.scheduledStart);
    const hasRefund = data.refundAmount > 0;

    // Create in-app notification
    await supabase.from('customer_notifications').insert({
      customer_id: data.customerId,
      type: 'appointment',
      title: 'Booking Cancelled',
      message: hasRefund
        ? `Your ${data.serviceCategory} service on ${dateTime} has been cancelled. Refund of $${data.refundAmount.toFixed(2)} is being processed.`
        : `Your ${data.serviceCategory} service on ${dateTime} has been cancelled.`,
      action_url: `/customer/bookings/${data.bookingId}`,
      is_read: false
    });

    // Send email notification
    await sendEmail({
      to: data.customerEmail,
      subject: `Booking Cancelled - ${COMPANY_INFO.name}`,
      html: generateCancellationEmailHTML(data, dateTime),
      text: generateCancellationEmailText(data, dateTime)
    });

    // Send SMS notification if phone available
    if (data.customerPhone) {
      const smsMessage = hasRefund
        ? `${COMPANY_INFO.name}: Your booking on ${dateTime} has been cancelled. Refund of $${data.refundAmount.toFixed(2)} will be processed within 5-7 business days.`
        : `${COMPANY_INFO.name}: Your booking on ${dateTime} has been cancelled.`;

      await sendSMS({
        to: data.customerPhone,
        message: smsMessage
      });
    }

    return true;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to send cancellation notification');
    return false;
  }
}

/**
 * Send refund processed notification
 */
export async function sendRefundProcessedNotification(
  data: RefundNotification
): Promise<boolean> {
  try {
    const supabase = createClient();

    // Create in-app notification
    await supabase.from('customer_notifications').insert({
      customer_id: data.customerId,
      type: 'payment',
      title: 'Refund Processed',
      message: `Your refund of $${data.refundAmount.toFixed(2)} has been processed. It should appear in your account within ${data.estimatedDays} business days.`,
      action_url: `/customer/bookings/${data.bookingId}`,
      is_read: false
    });

    // Send email notification
    await sendEmail({
      to: data.customerEmail,
      subject: `Refund Processed - ${COMPANY_INFO.name}`,
      html: generateRefundEmailHTML(data),
      text: generateRefundEmailText(data)
    });

    // Send SMS notification if phone available
    if (data.customerPhone) {
      await sendSMS({
        to: data.customerPhone,
        message: `${COMPANY_INFO.name}: Your refund of $${data.refundAmount.toFixed(2)} has been processed and will appear in ${data.estimatedDays} business days.`
      });
    }

    return true;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to send refund notification');
    return false;
  }
}

/**
 * Send email using email service
 */
async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<void> {
  // Skip if no email service configured
  if (!EMAIL_API_KEY) {
    if (process.env.NODE_ENV === 'development') { logger.debug('Email service not configured, skipping email send'); };
    return;
  }

  try {
    const response = await fetch(EMAIL_SERVICE_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${EMAIL_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text
      })
    });

    if (!response.ok) {
      throw new Error(`Email service error: ${response.statusText}`);
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Email send error');
    throw error;
  }
}

/**
 * Send SMS using Twilio
 */
async function sendSMS(params: {
  to: string;
  message: string;
}): Promise<void> {
  // Skip if no SMS service configured
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
    if (process.env.NODE_ENV === 'development') { logger.debug('SMS service not configured, skipping SMS send'); };
    return;
  }

  try {
    const auth = Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64');

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          To: params.to,
          From: TWILIO_PHONE_NUMBER,
          Body: params.message
        })
      }
    );

    if (!response.ok) {
      throw new Error(`SMS service error: ${response.statusText}`);
    }
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'SMS send error');
    throw error;
  }
}

/**
 * Format date and time for display
 */
function formatDateTime(date: Date): string {
  return date.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

/**
 * Generate reschedule email HTML
 */
function generateRescheduleEmailHTML(
  data: RescheduleNotification,
  oldDateTime: string,
  newDateTime: string
): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Booking Rescheduled</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h1 style="color: #2563eb; margin: 0 0 10px 0;">Booking Rescheduled</h1>
    <p style="margin: 0; color: #666;">Your appointment has been updated</p>
  </div>

  <p>Hi ${data.customerName},</p>

  <p>Your <strong>${data.serviceCategory}</strong> service appointment has been successfully rescheduled.</p>

  <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
    <p style="margin: 0 0 10px 0;"><strong>Previous appointment:</strong></p>
    <p style="margin: 0; text-decoration: line-through; color: #666;">${oldDateTime}</p>
  </div>

  <div style="background-color: #d1fae5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
    <p style="margin: 0 0 10px 0;"><strong>New appointment:</strong></p>
    <p style="margin: 0; font-size: 18px; font-weight: bold; color: #065f46;">${newDateTime}</p>
  </div>

  ${data.technicianName ? `<p><strong>Technician:</strong> ${data.technicianName}</p>` : ''}

  <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 0 0 10px 0; font-weight: bold;">Important Reminders:</p>
    <ul style="margin: 0; padding-left: 20px;">
      <li>Someone 18+ must be present during the appointment</li>
      <li>Please ensure access to the work area</li>
      <li>If you need to reschedule again, please provide 24 hours notice</li>
    </ul>
  </div>

  <div style="text-align: center; margin: 30px 0;">
    <a href="${process.env.NEXT_PUBLIC_APP_URL}/customer/bookings/${data.bookingId}"
       style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
      View Booking Details
    </a>
  </div>

  <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">

  <p style="font-size: 14px; color: #666;">
    Need to make changes? Contact us at <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> or call ${SUPPORT_PHONE}
  </p>

  <p style="font-size: 12px; color: #999; margin-top: 20px;">
    This is an automated message from ${COMPANY_NAME}. Please do not reply to this email.
  </p>
</body>
</html>
  `;
}

/**
 * Generate reschedule email plain text
 */
function generateRescheduleEmailText(
  data: RescheduleNotification,
  oldDateTime: string,
  newDateTime: string
): string {
  return `
BOOKING RESCHEDULED

Hi ${data.customerName},

Your ${data.serviceCategory} service appointment has been successfully rescheduled.

Previous appointment: ${oldDateTime}
New appointment: ${newDateTime}

${data.technicianName ? `Technician: ${data.technicianName}` : ''}

Important Reminders:
- Someone 18+ must be present during the appointment
- Please ensure access to the work area
- If you need to reschedule again, please provide 24 hours notice

View booking details: ${process.env.NEXT_PUBLIC_APP_URL}/customer/bookings/${data.bookingId}

Need to make changes? Contact us at ${SUPPORT_EMAIL} or call ${SUPPORT_PHONE}

---
This is an automated message from ${COMPANY_NAME}.
  `;
}

/**
 * Generate cancellation email HTML
 */
function generateCancellationEmailHTML(
  data: CancellationNotification,
  dateTime: string
): string {
  const hasRefund = data.refundAmount > 0;
  const hasFee = data.cancellationFee > 0;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Booking Cancelled</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background-color: #fef2f2; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h1 style="color: #dc2626; margin: 0 0 10px 0;">Booking Cancelled</h1>
    <p style="margin: 0; color: #666;">Your appointment has been cancelled</p>
  </div>

  <p>Hi ${data.customerName},</p>

  <p>Your <strong>${data.serviceCategory}</strong> service appointment has been cancelled as requested.</p>

  <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 0 0 10px 0;"><strong>Cancelled appointment:</strong></p>
    <p style="margin: 0;">${dateTime}</p>
    ${data.reason ? `<p style="margin: 10px 0 0 0;"><strong>Reason:</strong> ${data.reason}</p>` : ''}
  </div>

  ${hasRefund ? `
    <div style="background-color: #d1fae5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
      <p style="margin: 0 0 10px 0; font-weight: bold;">Refund Information:</p>
      <p style="margin: 0; font-size: 24px; color: #065f46;">$${data.refundAmount.toFixed(2)}</p>
      ${hasFee ? `<p style="margin: 10px 0 0 0; font-size: 14px; color: #666;">(After $${data.cancellationFee.toFixed(2)} cancellation fee)</p>` : ''}
      <p style="margin: 10px 0 0 0; font-size: 14px;">Your refund will be processed to your original payment method within 5-7 business days.</p>
    </div>
  ` : ''}

  ${!hasRefund && data.policyApplied === 'no_refund' ? `
    <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
      <p style="margin: 0; font-weight: bold;">Cancellation Policy</p>
      <p style="margin: 10px 0 0 0;">Due to cancellation less than 2 hours before your appointment, no refund is available per our cancellation policy.</p>
    </div>
  ` : ''}

  <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 0 0 10px 0; font-weight: bold;">Our Cancellation Policy:</p>
    <ul style="margin: 0; padding-left: 20px; font-size: 14px;">
      <li>Cancellations 24+ hours in advance: Full refund</li>
      <li>Cancellations 2-24 hours in advance: $50 cancellation fee</li>
      <li>Cancellations less than 2 hours: No refund</li>
    </ul>
  </div>

  <p>We're sorry to see you go! If you need to reschedule or book a new appointment in the future, we're here to help.</p>

  <div style="text-align: center; margin: 30px 0;">
    <a href="${process.env.NEXT_PUBLIC_APP_URL}/customer/book-service"
       style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">
      Book New Service
    </a>
  </div>

  <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">

  <p style="font-size: 14px; color: #666;">
    Questions? Contact us at <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> or call ${SUPPORT_PHONE}
  </p>

  <p style="font-size: 12px; color: #999; margin-top: 20px;">
    This is an automated message from ${COMPANY_NAME}. Please do not reply to this email.
  </p>
</body>
</html>
  `;
}

/**
 * Generate cancellation email plain text
 */
function generateCancellationEmailText(
  data: CancellationNotification,
  dateTime: string
): string {
  const hasRefund = data.refundAmount > 0;
  const hasFee = data.cancellationFee > 0;

  return `
BOOKING CANCELLED

Hi ${data.customerName},

Your ${data.serviceCategory} service appointment has been cancelled as requested.

Cancelled appointment: ${dateTime}
${data.reason ? `Reason: ${data.reason}` : ''}

${hasRefund ? `
REFUND INFORMATION
Amount: $${data.refundAmount.toFixed(2)}
${hasFee ? `(After $${data.cancellationFee.toFixed(2)} cancellation fee)` : ''}
Your refund will be processed to your original payment method within 5-7 business days.
` : ''}

${!hasRefund && data.policyApplied === 'no_refund' ? `
CANCELLATION POLICY
Due to cancellation less than 2 hours before your appointment, no refund is available per our cancellation policy.
` : ''}

OUR CANCELLATION POLICY:
- Cancellations 24+ hours in advance: Full refund
- Cancellations 2-24 hours in advance: $50 cancellation fee
- Cancellations less than 2 hours: No refund

We're sorry to see you go! If you need to reschedule or book a new appointment in the future, we're here to help.

Book new service: ${process.env.NEXT_PUBLIC_APP_URL}/customer/book-service

Questions? Contact us at ${SUPPORT_EMAIL} or call ${SUPPORT_PHONE}

---
This is an automated message from ${COMPANY_NAME}.
  `;
}

/**
 * Generate refund email HTML
 */
function generateRefundEmailHTML(data: RefundNotification): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Refund Processed</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background-color: #d1fae5; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h1 style="color: #065f46; margin: 0 0 10px 0;">Refund Processed</h1>
    <p style="margin: 0; color: #666;">Your refund is on the way</p>
  </div>

  <p>Hi ${data.customerName},</p>

  <p>Good news! Your refund has been processed successfully.</p>

  <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
    <p style="margin: 0 0 10px 0; font-size: 14px; color: #666;">Refund Amount</p>
    <p style="margin: 0; font-size: 36px; font-weight: bold; color: #065f46;">$${data.refundAmount.toFixed(2)}</p>
  </div>

  <div style="background-color: #eff6ff; border-left: 4px solid #2563eb; padding: 15px; margin: 20px 0;">
    <p style="margin: 0 0 10px 0;"><strong>Refund Details:</strong></p>
    <ul style="margin: 0; padding-left: 20px;">
      <li>Method: ${data.refundMethod}</li>
      <li>Processing time: ${data.estimatedDays} business days</li>
      <li>Booking ID: ${data.bookingId}</li>
    </ul>
  </div>

  <p style="font-size: 14px; color: #666;">
    Depending on your bank or card issuer, it may take ${data.estimatedDays} business days for the refund to appear in your account.
  </p>

  <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">

  <p style="font-size: 14px; color: #666;">
    Questions about your refund? Contact us at <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> or call ${SUPPORT_PHONE}
  </p>

  <p style="font-size: 12px; color: #999; margin-top: 20px;">
    This is an automated message from ${COMPANY_NAME}. Please do not reply to this email.
  </p>
</body>
</html>
  `;
}

/**
 * Generate refund email plain text
 */
function generateRefundEmailText(data: RefundNotification): string {
  return `
REFUND PROCESSED

Hi ${data.customerName},

Good news! Your refund has been processed successfully.

REFUND AMOUNT: $${data.refundAmount.toFixed(2)}

Refund Details:
- Method: ${data.refundMethod}
- Processing time: ${data.estimatedDays} business days
- Booking ID: ${data.bookingId}

Depending on your bank or card issuer, it may take ${data.estimatedDays} business days for the refund to appear in your account.

Questions about your refund? Contact us at ${SUPPORT_EMAIL} or call ${SUPPORT_PHONE}

---
This is an automated message from ${COMPANY_NAME}.
  `;
}
