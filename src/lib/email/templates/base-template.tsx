/**
 * Base Email Template
 * Provides consistent branding across all emails
 */

import { COMPANY_INFO } from '@/lib/company-info';

interface BaseEmailTemplateProps {
  children: React.ReactNode;
  title?: string;
  preheader?: string;
}

export function BaseEmailTemplate({ children, title, preheader }: BaseEmailTemplateProps) {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta name="x-apple-disable-message-reformatting">
      <title>${title || COMPANY_INFO.name}</title>
      ${preheader ? `<div style="display:none;max-height:0px;overflow:hidden;">${preheader}</div>` : ''}
      <!--[if mso]>
      <noscript>
        <xml>
          <o:OfficeDocumentSettings>
            <o:PixelsPerInch>96</o:PixelsPerInch>
          </o:OfficeDocumentSettings>
        </xml>
      </noscript>
      <![endif]-->
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #F3F4F6;">
      <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #F3F4F6;">
        <tr>
          <td align="center" style="padding: 40px 20px;">
            <table role="presentation" style="width: 100%; max-width: 600px; border-collapse: collapse; background-color: #FFFFFF; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">

              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, ${COMPANY_INFO.primaryColor} 0%, #1D4ED8 100%); padding: 40px 30px; text-align: center;">
                  <img src="${process.env.NEXT_PUBLIC_APP_URL}${COMPANY_INFO.logo}"
                       alt="${COMPANY_INFO.name}"
                       style="height: 60px; width: auto; margin-bottom: 15px; display: block; margin-left: auto; margin-right: auto;"
                       onerror="this.style.display='none'">
                  <h1 style="margin: 0; color: #FFFFFF; font-size: 28px; font-weight: bold; letter-spacing: -0.5px;">
                    ${COMPANY_INFO.name}
                  </h1>
                  <p style="margin: 8px 0 0 0; color: #E0E7FF; font-size: 14px; font-weight: 500;">
                    ${COMPANY_INFO.tagline}
                  </p>
                </td>
              </tr>

              <!-- Content -->
              <tr>
                <td style="padding: 40px 30px;">
                  ${children}
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background-color: #111827; padding: 30px; color: #9CA3AF; font-size: 12px; line-height: 1.6;">
                  <table role="presentation" style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td style="padding-bottom: 20px; text-align: center;">
                        <h3 style="margin: 0 0 12px 0; color: #FFFFFF; font-size: 16px; font-weight: 600;">
                          ${COMPANY_INFO.name}
                        </h3>
                        <p style="margin: 0; line-height: 1.8;">
                          ${COMPANY_INFO.address.full}<br>
                          <strong style="color: #FFFFFF;">Phone:</strong> <a href="tel:${COMPANY_INFO.phoneFormatted}" style="color: ${COMPANY_INFO.primaryColor}; text-decoration: none;">${COMPANY_INFO.phone}</a><br>
                          <strong style="color: #FFFFFF;">Email:</strong> <a href="mailto:${COMPANY_INFO.email}" style="color: ${COMPANY_INFO.primaryColor}; text-decoration: none;">${COMPANY_INFO.email}</a><br>
                          <strong style="color: #FFFFFF;">Website:</strong> <a href="https://${COMPANY_INFO.website}" style="color: ${COMPANY_INFO.primaryColor}; text-decoration: none;">${COMPANY_INFO.website}</a>
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 20px 0; border-top: 1px solid #374151; border-bottom: 1px solid #374151; text-align: center;">
                        <p style="margin: 0; font-weight: 600; color: #FFFFFF; font-size: 13px;">
                          📞 ${COMPANY_INFO.hours.emergency}
                        </p>
                        <p style="margin: 5px 0 0 0; color: #10B981; font-size: 12px;">
                          ${COMPANY_INFO.hours.emergencyNote}
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding-top: 20px; text-align: center;">
                        <p style="margin: 0 0 8px 0;">
                          <strong style="color: #FFFFFF;">Business Hours:</strong><br>
                          ${COMPANY_INFO.hours.regular}<br>
                          ${COMPANY_INFO.hours.days}
                        </p>
                        <p style="margin: 12px 0 0 0; font-size: 11px; color: #6B7280;">
                          License #${COMPANY_INFO.licenseNumber} | Insurance #${COMPANY_INFO.insuranceNumber}
                        </p>
                        <p style="margin: 8px 0 0 0; font-size: 11px; color: #6B7280;">
                          © ${new Date().getFullYear()} ${COMPANY_INFO.legalName}. All rights reserved.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

/**
 * Generate a branded email with content
 */
export function generateBrandedEmail(content: string, options?: {
  title?: string;
  preheader?: string;
}): string {
  return BaseEmailTemplate({
    children: content,
    title: options?.title,
    preheader: options?.preheader,
  });
}

/**
 * Helper to create call-to-action button
 */
export function createCTAButton(text: string, url: string, color = COMPANY_INFO.primaryColor): string {
  return `
    <table role="presentation" style="margin: 30px auto; border-collapse: collapse;">
      <tr>
        <td style="border-radius: 8px; background-color: ${color}; text-align: center;">
          <a href="${url}"
             style="display: inline-block; padding: 14px 32px; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 16px; letter-spacing: 0.5px;">
            ${text}
          </a>
        </td>
      </tr>
    </table>
  `;
}

/**
 * Helper to create info box
 */
export function createInfoBox(title: string, content: string, type: 'info' | 'success' | 'warning' | 'error' = 'info'): string {
  const colors = {
    info: { bg: '#EFF6FF', border: '#3B82F6', text: '#1E40AF' },
    success: { bg: '#F0FDF4', border: '#10B981', text: '#065F46' },
    warning: { bg: '#FFFBEB', border: '#F59E0B', text: '#92400E' },
    error: { bg: '#FEF2F2', border: '#EF4444', text: '#991B1B' },
  };

  const color = colors[type];

  return `
    <div style="background-color: ${color.bg}; border-left: 4px solid ${color.border}; padding: 16px; margin: 20px 0; border-radius: 6px;">
      ${title ? `<p style="margin: 0 0 8px 0; color: ${color.text}; font-weight: 600; font-size: 14px;">${title}</p>` : ''}
      <p style="margin: 0; color: ${color.text}; font-size: 14px; line-height: 1.6;">
        ${content}
      </p>
    </div>
  `;
}

/**
 * Helper to create appointment details box
 */
export function createAppointmentBox(details: {
  date: string;
  time: string;
  service: string;
  technician?: string;
  address?: string;
}): string {
  return `
    <div style="background-color: #F9FAFB; border: 2px solid ${COMPANY_INFO.primaryColor}; border-radius: 12px; padding: 24px; margin: 24px 0;">
      <h3 style="margin: 0 0 16px 0; color: #111827; font-size: 18px; font-weight: 600;">
        📅 Appointment Details
      </h3>
      <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; color: #6B7280; font-size: 13px; font-weight: 500;">DATE & TIME</td>
        </tr>
        <tr>
          <td style="padding: 4px 0 12px 0; color: #111827; font-size: 16px; font-weight: 600;">
            ${details.date}<br>${details.time}
          </td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6B7280; font-size: 13px; font-weight: 500;">SERVICE</td>
        </tr>
        <tr>
          <td style="padding: 4px 0 12px 0; color: #111827; font-size: 15px;">
            ${details.service}
          </td>
        </tr>
        ${details.technician ? `
        <tr>
          <td style="padding: 8px 0; color: #6B7280; font-size: 13px; font-weight: 500;">TECHNICIAN</td>
        </tr>
        <tr>
          <td style="padding: 4px 0 12px 0; color: #111827; font-size: 15px;">
            ${details.technician}
          </td>
        </tr>
        ` : ''}
        ${details.address ? `
        <tr>
          <td style="padding: 8px 0; color: #6B7280; font-size: 13px; font-weight: 500;">LOCATION</td>
        </tr>
        <tr>
          <td style="padding: 4px 0; color: #111827; font-size: 15px;">
            ${details.address}
          </td>
        </tr>
        ` : ''}
      </table>
    </div>
  `;
}

/**
 * Helper to add "Call Us" section
 */
export function createCallUsSection(): string {
  return `
    <div style="background-color: #F0F9FF; border: 2px dashed ${COMPANY_INFO.primaryColor}; border-radius: 12px; padding: 24px; margin: 30px 0; text-align: center;">
      <h3 style="margin: 0 0 12px 0; color: #111827; font-size: 18px; font-weight: 600;">
        📞 Prefer to Call?
      </h3>
      <p style="margin: 0 0 16px 0; color: #374151; font-size: 14px;">
        Our friendly team is ready to help you schedule your appointment
      </p>
      <a href="tel:${COMPANY_INFO.phoneFormatted}"
         style="display: inline-block; padding: 12px 28px; background-color: ${COMPANY_INFO.secondaryColor}; color: #FFFFFF; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
        Call ${COMPANY_INFO.phone}
      </a>
      <p style="margin: 12px 0 0 0; color: #6B7280; font-size: 12px;">
        ${COMPANY_INFO.hours.regular} • ${COMPANY_INFO.hours.days}
      </p>
    </div>
  `;
}
