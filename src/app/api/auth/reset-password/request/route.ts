import { NextRequest, NextResponse } from 'next/server';
import { createPasswordResetToken } from '@/lib/auth';
import { logger } from '@/lib/logger';

// TODO: Integrate with email service (SendGrid, Resend, etc.)
async function sendPasswordResetEmail(email: string, token: string, name: string) {
  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL}/employee/reset-password?token=${token}`;

  if (process.env.NODE_ENV === 'development') { logger.debug(`
    ========================================
    PASSWORD RESET EMAIL
    ========================================
    To: ${email}
    Name: ${name}
    Reset URL: ${resetUrl}
    ========================================
  `); };

  // TODO: Replace with actual email service
  // Example with Resend:
  // await resend.emails.send({
  //   from: 'noreply@2seasonshvac.com',
  //   to: email,
  //   subject: 'Reset Your Password - 2 Seasons HVAC',
  //   html: `
  //     <p>Hello ${name},</p>
  //     <p>You requested to reset your password. Click the link below to set a new password:</p>
  //     <p><a href="${resetUrl}">Reset Password</a></p>
  //     <p>This link will expire in 1 hour.</p>
  //     <p>If you didn't request this, please ignore this email.</p>
  //   `
  // });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    try {
      const token = await createPasswordResetToken(email);

      // Get employee name for email (this is safe, not exposing sensitive data)
      const { getSupabaseAdmin } = await import('@/lib/supabase-admin');
      const supabase = getSupabaseAdmin();
      const { data: employee } = await supabase
        .from('employees')
        .select('first_name, last_name')
        .eq('email', email.toLowerCase())
        .single();

      if (employee && 'first_name' in employee && 'last_name' in employee) {
        await sendPasswordResetEmail(
          email,
          token,
          `${employee.first_name} ${employee.last_name}`
        );
      }
    } catch (error) {
      // Don't reveal if email exists or not (security best practice)
      logger.error({ error: error.message || error, stack: error.stack }, 'Password reset error');
    }

    // Always return success to prevent email enumeration
    return NextResponse.json({
      message: 'If an account exists with that email, a password reset link has been sent.'
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Password reset request error');
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}
