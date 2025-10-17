/**
 * Dunning Email Template: Final Notice
 * Sent 168 hours (7 days) after initial failure (before 3rd/final retry)
 * Tone: Critical and urgent
 */

import { generateBrandedEmail, createCTAButton, createInfoBox, createCallUsSection } from '../base-template';

interface PaymentFinalNoticeEmailProps {
  customerName: string;
  invoiceNumber: string;
  amount: number;
  finalRetryDate: string;
  updatePaymentUrl: string;
  accountNumber?: string;
}

export function generatePaymentFinalNoticeEmail(props: PaymentFinalNoticeEmailProps): string {
  const { customerName, invoiceNumber, amount, finalRetryDate, updatePaymentUrl, accountNumber } = props;

  const content = `
    <div style="background-color: #7F1D1D; color: #FFFFFF; padding: 24px; text-align: center; border-radius: 12px; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; font-size: 26px; font-weight: bold;">🚨 FINAL PAYMENT NOTICE</h2>
      <p style="margin: 0; font-size: 16px;">Immediate Action Required</p>
    </div>

    <h3 style="color: #991B1B; margin: 0 0 20px 0; font-size: 22px;">Account Suspension Warning</h3>

    <p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      Hi ${customerName},
    </p>

    <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px; line-height: 1.6; font-weight: bold;">
      This is your final notice regarding unpaid invoice
      <span style="color: #DC2626;">#${invoiceNumber}</span> in the amount of
      <span style="color: #DC2626;">$${amount.toFixed(2)}</span>.
    </p>

    <div style="background-color: #7F1D1D; color: #FFFFFF; padding: 20px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 0 0 10px 0; font-weight: bold; font-size: 18px;">
        Final Payment Attempt: ${finalRetryDate}
      </p>
      <p style="margin: 0; font-size: 15px;">
        If payment is not successful, your account will be suspended immediately.
      </p>
    </div>

    <h3 style="color: #991B1B; margin: 24px 0 16px 0; font-size: 20px;">Account Suspension Will Result In:</h3>

    <div style="background-color: #FEE2E2; padding: 20px; border-radius: 8px; border-left: 4px solid #DC2626; margin: 20px 0;">
      <ul style="margin: 0; padding-left: 20px; color: #991B1B; line-height: 1.8;">
        <li style="margin-bottom: 8px;"><strong>Immediate cancellation</strong> of all scheduled maintenance</li>
        <li style="margin-bottom: 8px;"><strong>Loss of warranty coverage</strong> and priority service benefits</li>
        <li style="margin-bottom: 8px;"><strong>Cancellation of emergency service</strong> availability</li>
        <li style="margin-bottom: 8px;"><strong>Additional late fees</strong> and collection procedures</li>
        <li><strong>Potential equipment damage</strong> from missed maintenance</li>
      </ul>
    </div>

    <h3 style="color: #111827; margin: 24px 0 16px 0; font-size: 20px;">Avoid Suspension - Act Now</h3>

    <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      <strong>Update your payment method within the next 24 hours</strong> to prevent account
      suspension and maintain your HVAC service.
    </p>

    ${createCTAButton('UPDATE PAYMENT NOW', updatePaymentUrl, '#991B1B')}

    <p style="margin: 24px 0 0 0; color: #6B7280; font-size: 14px; text-align: center;">
      Or copy and paste this link:<br>
      <a href="${updatePaymentUrl}" style="color: #3B82F6; text-decoration: none; word-break: break-all;">
        ${updatePaymentUrl}
      </a>
    </p>

    ${createCallUsSection()}

    ${createInfoBox(
      'Having Financial Difficulties?',
      'We understand that circumstances change. Please call us to discuss payment arrangement options. We\'re here to help find a solution that works for you.',
      'warning'
    )}

    ${accountNumber ? `
      <div style="background-color: #F3F4F6; padding: 16px; border-radius: 8px; margin: 20px 0; text-align: center;">
        <p style="margin: 0; color: #6B7280; font-size: 14px;">
          Account Number: <strong style="color: #111827;">${accountNumber}</strong>
        </p>
      </div>
    ` : ''}

    <div style="background-color: #FEF2F2; padding: 20px; border-radius: 8px; border: 2px solid #DC2626; margin: 24px 0; text-align: center;">
      <p style="margin: 0; color: #991B1B; font-weight: bold; font-size: 16px;">
        ⚠️ This is a final notice. Please take action immediately.
      </p>
    </div>
  `;

  return generateBrandedEmail(content, {
    title: 'URGENT: Final Payment Notice',
    preheader: `Final payment attempt scheduled for invoice #${invoiceNumber} - Account suspension pending`,
  });
}

export default generatePaymentFinalNoticeEmail;
