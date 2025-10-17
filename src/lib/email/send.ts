/**
 * Centralized Email Sending Module
 * Handles email delivery via Resend API
 */

import { COMPANY_INFO } from '@/lib/company-info';
import { logger } from '@/lib/logger';

// Email service configuration
const EMAIL_SERVICE_URL = process.env.EMAIL_SERVICE_URL || 'https://api.resend.com/emails';
const EMAIL_API_KEY = process.env.RESEND_API_KEY || '';
const FROM_EMAIL = process.env.FROM_EMAIL || COMPANY_INFO.email;
const FROM_NAME = process.env.FROM_NAME || COMPANY_INFO.name;

export interface EmailMessage {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
  cc?: string[];
  bcc?: string[];
  attachments?: EmailAttachment[];
}

export interface EmailAttachment {
  filename: string;
  content: string | Buffer;
  contentType?: string;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  timestamp: Date;
}

/**
 * Send email using configured email service
 */
export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  // Skip if no email service configured (dev environment)
  if (!EMAIL_API_KEY) {
    logger.warn({
      to: message.to,
      subject: message.subject
    }, 'Email service not configured, skipping email send');
    return {
      success: false,
      error: 'Email service not configured',
      timestamp: new Date(),
    };
  }

  try {
    // Validate email addresses
    const recipients = Array.isArray(message.to) ? message.to : [message.to];
    for (const email of recipients) {
      if (!isValidEmail(email)) {
        return {
          success: false,
          error: `Invalid email address: ${email}`,
          timestamp: new Date(),
        };
      }
    }

    // Prepare email payload
    const payload: any = {
      from: message.from || `${FROM_NAME} <${FROM_EMAIL}>`,
      to: message.to,
      subject: message.subject,
      html: message.html,
    };

    // Optional fields
    if (message.text) payload.text = message.text;
    if (message.replyTo) payload.reply_to = message.replyTo;
    if (message.cc) payload.cc = message.cc;
    if (message.bcc) payload.bcc = message.bcc;
    if (message.attachments) payload.attachments = message.attachments;

    // Send via Resend API
    const response = await fetch(EMAIL_SERVICE_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${EMAIL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      logger.error({
        status: response.status,
        error: data.message || data.error || 'Unknown error',
        to: message.to,
        subject: message.subject
      }, 'Email service error');

      return {
        success: false,
        error: data.message || data.error || `HTTP ${response.status}`,
        timestamp: new Date(),
      };
    }

    logger.info({
      messageId: data.id,
      to: message.to,
      subject: message.subject
    }, 'Email sent successfully');

    return {
      success: true,
      messageId: data.id,
      timestamp: new Date(),
    };
  } catch (error) {
    logger.error({
      error: error instanceof Error ? error.message : 'Unknown error',
      to: message.to,
      subject: message.subject
    }, 'Failed to send email');

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date(),
    };
  }
}

/**
 * Send bulk emails with rate limiting
 */
export async function sendBulkEmails(
  messages: EmailMessage[],
  delayMs: number = 100
): Promise<EmailResult[]> {
  const results: EmailResult[] = [];

  for (const message of messages) {
    const result = await sendEmail(message);
    results.push(result);

    // Rate limiting delay
    if (delayMs > 0 && results.length < messages.length) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  const successCount = results.filter(r => r.success).length;
  logger.info({
    total: messages.length,
    success: successCount,
    failed: messages.length - successCount
  }, 'Bulk email send complete');

  return results;
}

/**
 * Send email with retry logic
 */
export async function sendEmailWithRetry(
  message: EmailMessage,
  maxRetries: number = 3,
  retryDelayMs: number = 1000
): Promise<EmailResult> {
  let lastError: string | undefined;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const result = await sendEmail(message);

    if (result.success) {
      if (attempt > 1) {
        logger.info({
          attempt,
          to: message.to,
          subject: message.subject
        }, 'Email sent successfully after retry');
      }
      return result;
    }

    lastError = result.error;

    // Don't retry on validation errors
    if (result.error?.includes('Invalid email')) {
      return result;
    }

    // Wait before retrying
    if (attempt < maxRetries) {
      logger.warn({
        attempt,
        maxRetries,
        error: result.error,
        to: message.to
      }, 'Email send failed, retrying');
      await new Promise(resolve => setTimeout(resolve, retryDelayMs * attempt));
    }
  }

  logger.error({
    maxRetries,
    lastError,
    to: message.to,
    subject: message.subject
  }, 'Email send failed after all retries');

  return {
    success: false,
    error: lastError || 'Failed after all retries',
    timestamp: new Date(),
  };
}

/**
 * Validate email address format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Test email configuration
 */
export async function testEmailConfig(): Promise<{
  configured: boolean;
  canSend: boolean;
  error?: string;
}> {
  if (!EMAIL_API_KEY) {
    return {
      configured: false,
      canSend: false,
      error: 'Email API key not configured'
    };
  }

  try {
    // Try sending a test email to verify configuration
    const testResult = await sendEmail({
      to: FROM_EMAIL,
      subject: 'Email Configuration Test',
      html: '<p>This is a test email to verify email service configuration.</p>',
      text: 'This is a test email to verify email service configuration.'
    });

    return {
      configured: true,
      canSend: testResult.success,
      error: testResult.error
    };
  } catch (error) {
    return {
      configured: true,
      canSend: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export default {
  sendEmail,
  sendBulkEmails,
  sendEmailWithRetry,
  testEmailConfig,
};
