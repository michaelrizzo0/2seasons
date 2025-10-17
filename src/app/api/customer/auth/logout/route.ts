import { NextRequest, NextResponse } from "next/server";
import { logger } from '@/lib/logger';
import { clearCustomerSession } from '@/lib/customer-auth';

/**
 * Customer Logout API Route
 * POST /api/customer/auth/logout
 *
 * Returns: { success: boolean }
 */
export async function POST(request: NextRequest) {
  try {
    await clearCustomerSession();

    return NextResponse.json({
      success: true,
      message: "Logged out successfully",
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Logout error');
    return NextResponse.json(
      { success: false, error: "An error occurred during logout" },
      { status: 500 }
    );
  }
}
