/**
 * Dunning Email Template: Payment Failed (Initial)
 * Sent immediately when a payment fails
 * Tone: Gentle and helpful
 */

import { generateBrandedEmail, createCTAButton, createInfoBox } from '../base-template';

interface PaymentFailedEmailProps {
  customerName: string;
  invoiceNumber: string;
  amount: number;
  failureReason?: string;
  nextRetryDate: string;
  updatePaymentUrl: string;
}

export function generatePaymentFailedEmail(props: PaymentFailedEmailProps): string {
  const { customerName, invoiceNumber, amount, failureReason, nextRetryDate, updatePaymentUrl } = props;

  const content = `
    <h2 style="color: #DC2626; margin: 0 0 20px 0; font-size: 24px;">Payment Processing Issue</h2>

    <p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      Hi ${customerName},
    </p>

    <p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      We wanted to let you know that we were unable to process your payment for invoice
      <strong>#${invoiceNumber}</strong> in the amount of
      <strong>$${amount.toFixed(2)}</strong>.
    </p>

    ${failureReason ? createInfoBox('Reason for Failure', failureReason, 'error') : ''}

    <p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      <strong>Don't worry - this happens sometimes!</strong> Common reasons include:
    </p>

    <ul style="margin: 0 0 20px 0; padding-left: 20px; color: #374151; font-size: 15px; line-height: 1.8;">
      <li>Expired card</li>
      <li>Insufficient funds</li>
      <li>Card issuer declined the transaction</li>
      <li>Incorrect billing information</li>
    </ul>

    <h3 style="color: #111827; margin: 24px 0 16px 0; font-size: 20px;">What happens next?</h3>

    <p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      We'll automatically retry this payment on <strong>${nextRetryDate}</strong>. However,
      you can update your payment method now to avoid any delays in service.
    </p>

    ${createCTAButton('Update Payment Method', updatePaymentUrl)}

    <p style="margin: 24px 0 0 0; color: #6B7280; font-size: 14px; text-align: center;">
      Or copy and paste this link into your browser:<br>
      <a href="${updatePaymentUrl}" style="color: #3B82F6; text-decoration: none; word-break: break-all;">
        ${updatePaymentUrl}
      </a>
    </p>
  `;

  return generateBrandedEmail(content, {
    title: 'Payment Processing Issue',
    preheader: `Unable to process payment for invoice #${invoiceNumber}`,
  });
}

export default generatePaymentFailedEmail;
