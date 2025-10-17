import { NextRequest, NextResponse } from 'next/server';
import { setupPassword } from '@/lib/auth';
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

    await setupPassword(token, password);

    return NextResponse.json({
      message: 'Account activated successfully. You can now log in.'
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Setup password error');
    return NextResponse.json(
      { error: error.message || 'Failed to set up password' },
      { status: 400 }
    );
  }
}
