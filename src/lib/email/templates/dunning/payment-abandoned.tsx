/**
 * Dunning Email Template: Payment Abandoned
 * Sent after all retry attempts have failed
 * Tone: Critical - account suspended
 */

import { generateBrandedEmail, createCTAButton, createInfoBox, createCallUsSection } from '../base-template';

interface PaymentAbandonedEmailProps {
  customerName: string;
  invoiceNumber: string;
  amount: number;
  updatePaymentUrl: string;
  accountNumber?: string;
}

export function generatePaymentAbandonedEmail(props: PaymentAbandonedEmailProps): string {
  const { customerName, invoiceNumber, amount, updatePaymentUrl, accountNumber } = props;

  const content = `
    <div style="background-color: #450A0A; color: #FFFFFF; padding: 30px; text-align: center; border-radius: 12px; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; font-size: 28px; font-weight: bold;">⛔ ACCOUNT SUSPENDED</h2>
      <p style="margin: 0; font-size: 16px;">Due to Payment Failure</p>
    </div>

    <p style="margin: 0 0 16px 0; color: #374151; font-size: 16px; line-height: 1.6;">
      Dear ${customerName},
    </p>

    <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px; line-height: 1.6; font-weight: bold;">
      Your account has been suspended due to unsuccessful payment attempts for invoice
      <span style="color: #7F1D1D;">#${invoiceNumber}</span>
      (<span style="color: #7F1D1D;">$${amount.toFixed(2)}</span>).
    </p>

    <div style="background-color: #450A0A; color: #FFFFFF; padding: 24px; border-radius: 8px; margin: 24px 0;">
      <p style="margin: 0 0 15px 0; font-weight: bold; font-size: 18px;">Effective Immediately:</p>
      <ul style="margin: 0; padding-left: 20px; line-height: 1.8;">
        <li style="margin-bottom: 8px;">All scheduled services have been cancelled</li>
        <li style="margin-bottom: 8px;">Warranty coverage is suspended</li>
        <li style="margin-bottom: 8px;">Emergency service is unavailable</li>
        <li style="margin-bottom: 8px;">Priority scheduling benefits are revoked</li>
        <li>Account may be sent to collections</li>
      </ul>
    </div>

    <h3 style="color: #7F1D1D; margin: 24px 0 16px 0; font-size: 20px;">Reinstate Your Account</h3>

    <p style="margin: 0 0 12px 0; color: #374151; font-size: 16px;">
      To restore your services and avoid additional fees or collection procedures, you must:
    </p>

    <ol style="margin: 0 0 20px 0; padding-left: 20px; color: #374151; line-height: 1.8;">
      <li style="margin-bottom: 8px;"><strong>Pay the outstanding balance</strong> of $${amount.toFixed(2)}</li>
      <li style="margin-bottom: 8px;"><strong>Update your payment method</strong> to prevent future issues</li>
      <li><strong>Contact us</strong> to schedule service restoration</li>
    </ol>

    ${createCTAButton('PAY NOW & REINSTATE ACCOUNT', updatePaymentUrl, '#7F1D1D')}

    <p style="margin: 24px 0 0 0; color: #6B7280; font-size: 14px; text-align: center;">
      Or copy and paste this link:<br>
      <a href="${updatePaymentUrl}" style="color: #3B82F6; text-decoration: none; word-break: break-all;">
        ${updatePaymentUrl}
      </a>
    </p>

    ${createCallUsSection()}

    ${accountNumber ? `
      <div style="background-color: #FFFFFF; padding: 20px; border-radius: 8px; border: 2px solid #E5E7EB; margin: 24px 0;">
        <p style="margin: 0 0 8px 0; color: #6B7280; font-size: 14px;">Reference Number: <strong style="color: #111827;">${accountNumber}</strong></p>
        <p style="margin: 0 0 8px 0; color: #6B7280; font-size: 14px;">Invoice: <strong style="color: #111827;">#${invoiceNumber}</strong></p>
        <p style="margin: 0; color: #6B7280; font-size: 14px;">Amount Due: <strong style="color: #7F1D1D;">$${amount.toFixed(2)}</strong></p>
      </div>
    ` : ''}

    ${createInfoBox(
      'Experiencing Financial Hardship?',
      'If you\'re unable to pay the full amount, please call us immediately to discuss payment plan options. We want to work with you to find a solution.',
      'warning'
    )}

    ${createInfoBox(
      'Important: Avoid Collections',
      'This account may be referred to a collection agency if payment is not received within 30 days. Additional fees and negative credit reporting may apply. Please act now to avoid these consequences.',
      'error'
    )}

    <div style="background-color: #FEF2F2; padding: 24px; border-radius: 8px; border: 2px solid #DC2626; margin: 24px 0; text-align: center;">
      <p style="margin: 0; color: #7F1D1D; font-weight: bold; font-size: 18px;">
        🚨 ACCOUNT SUSPENDED - IMMEDIATE PAYMENT REQUIRED
      </p>
    </div>
  `;

  return generateBrandedEmail(content, {
    title: 'Account Suspended - Immediate Action Required',
    preheader: `Your account has been suspended due to unpaid invoice #${invoiceNumber}`,
  });
}

export default generatePaymentAbandonedEmail;
