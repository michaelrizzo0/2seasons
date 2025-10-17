import { NextRequest, NextResponse } from "next/server";
import { logger } from '@/lib/logger';

/**
 * Dashboard Activity API Route
 * GET /api/customer/dashboard/activity
 *
 * Returns recent activity items (appointments, invoices, requests, etc.)
 */

export async function GET(request: NextRequest) {
  try {
    // TODO: Get customer ID from session/JWT
    const customerId = "customer-id"; // Replace with actual auth

    // TODO: Query database for recent activity
    // 1. Recent appointments
    // 2. Recent invoices
    // 3. Recent service requests
    // 4. Recent payments
    // Sort by timestamp, limit to 10

    const activities = []; // Replace with actual DB query

    return NextResponse.json({
      success: true,
      data: activities,
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Get dashboard activity error');
    return NextResponse.json(
      { success: false, error: "Failed to fetch dashboard activity" },
      { status: 500 }
    );
  }
}
