/**
 * Dunning Email Template: Payment Recovered
 * Sent when a retry succeeds
 * Tone: Positive and grateful
 */

import { generateBrandedEmail, createCTAButton, createInfoBox } from '../base-template';

interface PaymentRecoveredEmailProps {
  customerName: string;
  invoiceNumber: string;
  amount: number;
  paymentDate: string;
  receiptUrl?: string;
}

export function generatePaymentRecoveredEmail(props: PaymentRecoveredEmailProps): string {
  const { customerName, invoiceNumber, amount, paymentDate, receiptUrl } = props;

  const content = `
    <div style="background-color: #166534; color: #FFFFFF; padding: 30px; text-align: center; border-radius: 12px; margin-bottom: 24px;">
      <div style="font-size: 64px; margin-bottom: 12px;">✓</div>
      <h2 style="margin: 0 0 8px 0; font-size: 28px; font-weight: bold;">Payment Successful!</h2>
      <p style="margin: 0; font-size: 16px;">Thank you for your payment</p>
    </div>

    <p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      Hi ${customerName},
    </p>

    <p style="margin: 0 0 24px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      Great news! We've successfully processed your payment for invoice <strong>#${invoiceNumber}</strong>.
    </p>

    <div style="background-color: #FFFFFF; padding: 28px; border-radius: 12px; border: 3px solid #16A34A; margin: 24px 0;">
      <h3 style="margin: 0 0 20px 0; color: #166534; font-size: 20px;">Payment Details</h3>
      <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 12px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280;">
            <strong>Invoice Number:</strong>
          </td>
          <td style="padding: 12px 0; border-bottom: 1px solid #E5E7EB; text-align: right; color: #111827;">
            #${invoiceNumber}
          </td>
        </tr>
        <tr>
          <td style="padding: 12px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280;">
            <strong>Amount Paid:</strong>
          </td>
          <td style="padding: 12px 0; border-bottom: 1px solid #E5E7EB; text-align: right; color: #166534; font-weight: bold; font-size: 18px;">
            $${amount.toFixed(2)}
          </td>
        </tr>
        <tr>
          <td style="padding: 12px 0; color: #6B7280;">
            <strong>Payment Date:</strong>
          </td>
          <td style="padding: 12px 0; text-align: right; color: #111827;">
            ${paymentDate}
          </td>
        </tr>
      </table>

      ${receiptUrl ? `
        <div style="text-align: center; margin-top: 24px;">
          ${createCTAButton('Download Receipt', receiptUrl, '#16A34A')}
        </div>
      ` : ''}
    </div>

    <h3 style="color: #166534; margin: 28px 0 16px 0; font-size: 20px;">Your Account is Active</h3>

    <p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      All your services are now active and running smoothly. Here's what this means for you:
    </p>

    <div style="background-color: #DCFCE7; padding: 24px; border-radius: 8px; border-left: 4px solid #16A34A; margin: 20px 0;">
      <ul style="margin: 0; padding-left: 20px; color: #166534; line-height: 1.8;">
        <li style="margin-bottom: 10px;">Your scheduled maintenance appointments are confirmed</li>
        <li style="margin-bottom: 10px;">Warranty coverage is active and protected</li>
        <li style="margin-bottom: 10px;">24/7 emergency service is available</li>
        <li>Priority scheduling benefits are restored</li>
      </ul>
    </div>

    ${createInfoBox(
      '💡 Pro Tip: Avoid Future Payment Issues',
      'Consider setting up automatic payments to ensure uninterrupted service and avoid missing future payments. You can enable this in your account settings or by calling us.',
      'info'
    )}

    <div style="text-align: center; padding: 32px 20px; margin: 32px 0; border-top: 2px solid #E5E7EB; border-bottom: 2px solid #E5E7EB;">
      <p style="font-size: 20px; font-weight: bold; margin: 0 0 12px 0; color: #111827;">
        Thank You for Your Business!
      </p>
      <p style="margin: 0; color: #6B7280; font-size: 16px; line-height: 1.6;">
        We appreciate your prompt attention to this matter and value your continued trust.
      </p>
    </div>

    ${createInfoBox(
      '⭐ We Value Your Feedback',
      'Your satisfaction is our priority. If you have any feedback about our service or billing process, we would love to hear from you!',
      'success'
    )}
  `;

  return generateBrandedEmail(content, {
    title: 'Payment Successful - Thank You!',
    preheader: `Payment for invoice #${invoiceNumber} has been successfully processed`,
  });
}

export default generatePaymentRecoveredEmail;
