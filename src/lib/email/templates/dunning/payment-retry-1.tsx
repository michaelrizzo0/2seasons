/**
 * Dunning Email Template: First Retry Notice
 * Sent 24 hours after initial failure (before 1st retry)
 * Tone: Friendly reminder
 */

import { generateBrandedEmail, createCTAButton, createInfoBox } from '../base-template';
import { COMPANY_INFO } from '@/lib/company-info';

interface PaymentRetry1EmailProps {
  customerName: string;
  invoiceNumber: string;
  amount: number;
  retryDate: string;
  updatePaymentUrl: string;
}

export function generatePaymentRetry1Email(props: PaymentRetry1EmailProps): string {
  const { customerName, invoiceNumber, amount, retryDate, updatePaymentUrl } = props;

  const content = `
    <h2 style="color: #EA580C; margin: 0 0 20px 0; font-size: 24px;">Payment Reminder</h2>

    <p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      Hi ${customerName},
    </p>

    <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      This is a friendly reminder that we'll be retrying your payment for invoice
      <strong>#${invoiceNumber}</strong> (<strong>$${amount.toFixed(2)}</strong>) on <strong>${retryDate}</strong>.
    </p>

    ${createInfoBox(
      'Action Required',
      'To ensure successful payment, please verify your payment method is current and has sufficient funds.',
      'warning'
    )}

    <h3 style="color: #111827; margin: 24px 0 16px 0; font-size: 20px;">Update Now to Avoid Service Interruption</h3>

    <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      Updating your payment method now will help us process your payment smoothly and keep
      your HVAC service and maintenance schedule on track.
    </p>

    ${createCTAButton('Update Payment Method Now', updatePaymentUrl, COMPANY_INFO.secondaryColor)}

    <p style="margin: 24px 0 0 0; color: #6B7280; font-size: 14px; text-align: center;">
      Or copy and paste this link:<br>
      <a href="${updatePaymentUrl}" style="color: #3B82F6; text-decoration: none; word-break: break-all;">
        ${updatePaymentUrl}
      </a>
    </p>

    ${createInfoBox(
      'Quick Tip',
      'Setting up automatic payments prevents future payment issues and ensures uninterrupted service.',
      'info'
    )}
  `;

  return generateBrandedEmail(content, {
    title: 'Payment Retry Notice',
    preheader: `Payment retry scheduled for invoice #${invoiceNumber}`,
  });
}

export default generatePaymentRetry1Email;
