/**
 * Dunning Email Template: Second Retry Notice
 * Sent 72 hours after initial failure (before 2nd retry)
 * Tone: More urgent
 */

import { generateBrandedEmail, createCTAButton, createInfoBox, createCallUsSection } from '../base-template';

interface PaymentRetry2EmailProps {
  customerName: string;
  invoiceNumber: string;
  amount: number;
  retryDate: string;
  updatePaymentUrl: string;
}

export function generatePaymentRetry2Email(props: PaymentRetry2EmailProps): string {
  const { customerName, invoiceNumber, amount, retryDate, updatePaymentUrl } = props;

  const content = `
    <h2 style="color: #DC2626; margin: 0 0 20px 0; font-size: 24px;">⚠️ Important: Payment Retry Notice</h2>

    <p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      Hi ${customerName},
    </p>

    <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      We've attempted to process your payment for invoice <strong>#${invoiceNumber}</strong>
      (<strong>$${amount.toFixed(2)}</strong>) but haven't been successful yet.
    </p>

    ${createInfoBox(
      'Immediate Action Required',
      `We'll make one final attempt on <strong>${retryDate}</strong>. Please update your payment method to avoid account suspension.`,
      'error'
    )}

    <h3 style="color: #DC2626; margin: 24px 0 16px 0; font-size: 20px;">This Could Affect Your Service</h3>

    <p style="margin: 0 0 12px 0; color: #374151; font-size: 16px;">Without payment, we may need to:</p>

    <ul style="margin: 0 0 20px 0; padding-left: 20px; color: #374151; font-size: 15px; line-height: 1.8;">
      <li>Pause scheduled maintenance services</li>
      <li>Suspend warranty coverage</li>
      <li>Cancel future appointments</li>
      <li>Apply late payment fees</li>
    </ul>

    <h3 style="color: #111827; margin: 24px 0 16px 0; font-size: 20px;">Resolve This Now</h3>

    <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      Take just a moment to update your payment information and keep your service running smoothly.
    </p>

    ${createCTAButton('Update Payment Method Immediately', updatePaymentUrl, '#DC2626')}

    <p style="margin: 24px 0 0 0; color: #6B7280; font-size: 14px; text-align: center;">
      Or copy and paste this link:<br>
      <a href="${updatePaymentUrl}" style="color: #3B82F6; text-decoration: none; word-break: break-all;">
        ${updatePaymentUrl}
      </a>
    </p>

    ${createCallUsSection()}
  `;

  return generateBrandedEmail(content, {
    title: 'Important: Payment Retry Notice',
    preheader: `Final payment retry scheduled for invoice #${invoiceNumber}`,
  });
}

export default generatePaymentRetry2Email;
