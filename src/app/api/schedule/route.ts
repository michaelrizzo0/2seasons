import { NextRequest, NextResponse } from "next/server";
import { bookings } from "@/lib/db-helpers";
import { getSession } from "@/lib/auth";
import { logger } from '@/lib/logger';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();

    // Validate required fields
    if (!body.client_id || !body.start_at || !body.end_at) {
      return NextResponse.json(
        { ok: false, error: "Missing required fields: client_id, start_at, end_at" },
        { status: 400 }
      );
    }

    // Map old field names to new schema
    const booking = await bookings.create({
      customer_id: body.client_id,
      service_category: (body.service_category || 'other') as 'heating' | 'cooling' | 'mini_split' | 'humidifier' | 'maintenance' | 'installation' | 'emergency' | 'other',
      subservices: body.service_tags || [],
      customer_notes: body.notes || null,
      scheduled_start: body.start_at,
      scheduled_end: body.end_at,
      tech_ids: body.technicians || [],
    });

    return NextResponse.json({ ok: true, appt: booking });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Schedule creation error');
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Failed to create booking' },
      { status: 400 }
    );
  }
}
