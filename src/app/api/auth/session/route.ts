import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { logger } from '@/lib/logger';

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Return employee data (without sensitive info)
    const { password_hash, password_reset_token, bank_account_number_encrypted, bank_routing_number_encrypted, ...safeEmployee } = session.employee;

    return NextResponse.json({
      employee: safeEmployee,
      permissions: session.permissions
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Session error');
    return NextResponse.json(
      { error: 'Session retrieval failed' },
      { status: 500 }
    );
  }
}
