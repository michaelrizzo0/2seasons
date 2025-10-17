import { NextRequest, NextResponse } from 'next/server';
import { resetPassword } from '@/lib/auth';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, password } = body;

    if (!token || !password) {
      return NextResponse.json(
        { error: 'Token and password are required' },
        { status: 400 }
      );
    }

    // Validate password strength
    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      );
    }

    await resetPassword(token, password);

    return NextResponse.json({
      message: 'Password reset successful. You can now log in with your new password.'
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Password reset confirm error');
    return NextResponse.json(
      { error: error.message || 'Failed to reset password' },
      { status: 400 }
    );
  }
}
