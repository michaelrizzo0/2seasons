import { COMPANY_INFO } from '@/lib/company-info';
import { sendEmail } from '@/lib/email/send';
import { sendSMS } from '@/lib/notifications/sms';
import { logger } from '@/lib/logger';

export interface EmployeeInviteContext {
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  position: string;
  temporaryPassword: string;
  inviteLink: string;
  invitedByName: string;
}

export interface EmployeeInviteResult {
  email?: {
    success: boolean;
    error?: string;
  };
  sms?: {
    success: boolean;
    error?: string;
  };
}

const smsTemplate = ({ firstName, inviteLink }: { firstName: string; inviteLink: string }) =>
  `Hi ${firstName}! 2 Seasons invited you to the employee portal. Create your account at ${inviteLink}. Reply HELP for support.`;

const buildEmailHtml = (context: EmployeeInviteContext) => {
  const { firstName, position, inviteLink, temporaryPassword, invitedByName } = context;
  const siteUrl = COMPANY_INFO.website.startsWith('http') ? COMPANY_INFO.website : `https://${COMPANY_INFO.website}`;
  const logoUrl = `${siteUrl.replace(/\/$/, '')}${COMPANY_INFO.logo.startsWith('/') ? COMPANY_INFO.logo : `/${COMPANY_INFO.logo}`}`;
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fbff;padding:32px 0;font-family:'Helvetica Neue', Arial, sans-serif;">
      <tr>
        <td align="center">
          <table role="presentation" width="520" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:28px;border:1px solid rgba(15,23,42,0.08);box-shadow:0 24px 70px rgba(15,23,42,0.12);padding:40px 48px;">
            <tr>
              <td align="center" style="padding-bottom:32px;">
                <img src="${logoUrl}" alt="${COMPANY_INFO.name}" width="220" height="72" style="display:block;object-fit:contain;" />
              </td>
            </tr>
            <tr>
              <td style="font-size:16px;color:#0f172a;line-height:1.6;">
                <p style="margin:0 0 16px 0;">Hi ${firstName},</p>
                <p style="margin:0 0 16px 0;">Welcome to <strong>${COMPANY_INFO.name}</strong>! ${invitedByName} invited you to join the team as our newest <strong>${position.replace(/_/g, ' ')}</strong>.</p>
                <p style="margin:0 0 16px 0;">We&apos;ve built the employee portal so you can manage your schedule, track work orders, review customer updates, and stay in sync with operations.</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
                  <tr>
                    <td style="background:#f1f5f9;border-radius:20px;padding:20px;">
                      <p style="margin:0 0 8px 0;color:#0f172a;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;">Your access details</p>
                      <p style="margin:0;color:#0f172a;font-size:15px;">
                        <strong>Portal link:</strong> <a href="${inviteLink}" style="color:#2563eb;text-decoration:none;">${inviteLink}</a><br/>
                        <strong>Temporary password:</strong> ${temporaryPassword}
                      </p>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 16px 0;">Use the button below to activate your account. You&apos;ll be asked to create a new password the first time you sign in.</p>
                <p style="text-align:center;margin:32px 0;">
                  <a href="${inviteLink}" style="display:inline-block;background:linear-gradient(135deg,#2563eb,#38bdf8);color:#fff;padding:14px 32px;border-radius:999px;font-weight:600;text-decoration:none;">Activate Your Account</a>
                </p>
                <p style="margin:0 0 16px 0;">Need help? Reply to this email and our team will get you set up.</p>
                <p style="margin:0;">See you inside,<br/>${invitedByName}<br/>${COMPANY_INFO.name}</p>
              </td>
            </tr>
          </table>
          <p style="color:#94a3b8;font-size:12px;line-height:1.4;margin-top:24px;max-width:420px;">
            This invitation was sent because someone added you as an employee at ${COMPANY_INFO.name}. If you weren&apos;t expecting this message, please ignore it or contact support.
          </p>
        </td>
      </tr>
    </table>
  `;
};

export async function sendEmployeeInvitation(context: EmployeeInviteContext): Promise<EmployeeInviteResult> {
  const result: EmployeeInviteResult = {};

  if (context.email) {
    const emailResult = await sendEmail({
      to: context.email,
      subject: `Welcome to ${COMPANY_INFO.name} — Activate Your Portal`,
      html: buildEmailHtml(context),
      text: `Hi ${context.firstName},\n\n${context.invitedByName} invited you to join ${COMPANY_INFO.name} as a ${context.position}.\n\nActivate your account: ${context.inviteLink}\nTemporary password: ${context.temporaryPassword}\n\nThanks for choosing 2 Seasons!`,
    });

    result.email = {
      success: emailResult.success,
      error: emailResult.error,
    };
  }

  if (context.phone) {
    const smsResult = await sendSMS({
      to: context.phone,
      body: smsTemplate({ firstName: context.firstName, inviteLink: context.inviteLink }),
    });

    result.sms = {
      success: smsResult.success,
      error: smsResult.error,
    };
  }

  logger.info({
    email: context.email,
    phone: context.phone,
    result,
  }, 'Employee invitation notification sent');

  return result;
}
