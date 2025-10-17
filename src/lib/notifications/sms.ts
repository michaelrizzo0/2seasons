/**
 * SMS Notification System
 * Powered by Twilio for customer notifications
 */

import { logger } from '@/lib/logger';

export interface SMSMessage {
  to: string; // Phone number in E.164 format (+1234567890)
  body: string;
  from?: string; // Optional: override default sender
}

export interface SMSResult {
  success: boolean;
  messageId?: string;
  error?: string;
  timestamp: Date;
}

/**
 * Send SMS notification via Twilio
 */
export async function sendSMS(message: SMSMessage): Promise<SMSResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = message.from || process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    logger.error('Twilio credentials not configured');
    return {
      success: false,
      error: 'SMS service not configured',
      timestamp: new Date(),
    };
  }

  try {
    // Validate phone number format
    if (!message.to.match(/^\+1\d{10}$/)) {
      return {
        success: false,
        error: 'Invalid phone number format. Use E.164 format: +1234567890',
        timestamp: new Date(),
      };
    }

    // Call Twilio API
    const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          To: message.to,
          From: fromNumber,
          Body: message.body,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      logger.error(`Twilio API error: ${data.message || 'Unknown error'}`);
      return {
        success: false,
        error: data.message || 'Failed to send SMS',
        timestamp: new Date(),
      };
    }

    logger.info(`SMS sent successfully to ${message.to}`);
    return {
      success: true,
      messageId: data.sid,
      timestamp: new Date(),
    };
  } catch (error) {
    logger.error(`Failed to send SMS: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date(),
    };
  }
}

/**
 * Send appointment confirmation SMS
 */
export async function sendAppointmentConfirmationSMS(
  phoneNumber: string,
  customerName: string,
  appointmentDate: Date,
  serviceType: string
): Promise<SMSResult> {
  const formattedDate = appointmentDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  return sendSMS({
    to: phoneNumber,
    body: `Hi ${customerName}! Your ${serviceType} appointment is confirmed for ${formattedDate}. Reply CANCEL to cancel. - 2Seasons Heating & Cooling`,
  });
}

/**
 * Send appointment reminder SMS
 */
export async function sendAppointmentReminderSMS(
  phoneNumber: string,
  customerName: string,
  appointmentDate: Date,
  technicianName: string
): Promise<SMSResult> {
  const hoursUntil = Math.round(
    (appointmentDate.getTime() - Date.now()) / (1000 * 60 * 60)
  );

  return sendSMS({
    to: phoneNumber,
    body: `Reminder: Your HVAC appointment is in ${hoursUntil} hours. Your technician ${technicianName} will arrive soon. - 2Seasons`,
  });
}

/**
 * Send technician en route SMS
 */
export async function sendTechnicianEnRouteSMS(
  phoneNumber: string,
  technicianName: string,
  estimatedArrival: number // minutes
): Promise<SMSResult> {
  return sendSMS({
    to: phoneNumber,
    body: `${technicianName} is on the way! Estimated arrival: ${estimatedArrival} minutes. - 2Seasons`,
  });
}

/**
 * Send service completion SMS
 */
export async function sendServiceCompletionSMS(
  phoneNumber: string,
  customerName: string,
  invoiceUrl: string
): Promise<SMSResult> {
  return sendSMS({
    to: phoneNumber,
    body: `Hi ${customerName}, your service is complete! View your invoice: ${invoiceUrl} - 2Seasons`,
  });
}

/**
 * Send review request SMS
 */
export async function sendReviewRequestSMS(
  phoneNumber: string,
  customerName: string,
  reviewUrl: string
): Promise<SMSResult> {
  return sendSMS({
    to: phoneNumber,
    body: `Hi ${customerName}! How was your service? Leave a review: ${reviewUrl} - 2Seasons`,
  });
}

/**
 * Send two-factor authentication code
 */
export async function send2FACodeSMS(
  phoneNumber: string,
  code: string
): Promise<SMSResult> {
  return sendSMS({
    to: phoneNumber,
    body: `Your 2Seasons verification code is: ${code}. Valid for 10 minutes. Do not share this code.`,
  });
}

/**
 * Send password reset code
 */
export async function sendPasswordResetSMS(
  phoneNumber: string,
  code: string
): Promise<SMSResult> {
  return sendSMS({
    to: phoneNumber,
    body: `Your 2Seasons password reset code is: ${code}. Valid for 15 minutes.`,
  });
}

/**
 * Send emergency service alert
 */
export async function sendEmergencyServiceSMS(
  phoneNumber: string,
  customerName: string,
  estimatedArrival: string
): Promise<SMSResult> {
  return sendSMS({
    to: phoneNumber,
    body: `EMERGENCY SERVICE: Hi ${customerName}, we've received your emergency request. Technician ETA: ${estimatedArrival}. Stay safe! - 2Seasons`,
  });
}

/**
 * Batch send SMS (with rate limiting)
 */
export async function batchSendSMS(
  messages: SMSMessage[],
  delayMs: number = 1000
): Promise<SMSResult[]> {
  const results: SMSResult[] = [];

  for (const message of messages) {
    const result = await sendSMS(message);
    results.push(result);

    // Rate limiting delay
    if (delayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  logger.info(`Batch SMS sent: ${results.filter(r => r.success).length}/${results.length} successful`);
  return results;
}

export default {
  sendSMS,
  sendAppointmentConfirmationSMS,
  sendAppointmentReminderSMS,
  sendTechnicianEnRouteSMS,
  sendServiceCompletionSMS,
  sendReviewRequestSMS,
  send2FACodeSMS,
  sendPasswordResetSMS,
  sendEmergencyServiceSMS,
  batchSendSMS,
};
