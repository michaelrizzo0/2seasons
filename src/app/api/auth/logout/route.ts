import { NextRequest, NextResponse } from 'next/server';
import { destroySession, getSession, logAudit } from '@/lib/auth';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    // Get current session for audit log
    const session = await getSession();

    if (session) {
      // Log the logout
      await logAudit({
        employeeId: session.employee.id,
        employeeName: `${session.employee.first_name} ${session.employee.last_name}`,
        employeePosition: session.employee.position,
        action: 'logout',
        tableName: 'employees',
        recordId: session.employee.id,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
        requestUrl: request.url
      });
    }

    // Destroy session
    await destroySession();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Logout error');
    return NextResponse.json(
      { error: 'Logout failed' },
      { status: 500 }
    );
  }
}
