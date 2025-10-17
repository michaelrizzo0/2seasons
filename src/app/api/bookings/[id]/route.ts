// DELETE /api/bookings/[id]
// Soft delete a booking by marking it as cancelled

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';
import { getSession } from "@/lib/auth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Booking ID is required" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Check if booking exists
    const { data: booking, error: fetchError } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", id)
      .is("cancelled_at", null)
      .single();

    if (fetchError || !booking) {
      return NextResponse.json(
        { error: "Booking not found" },
        { status: 404 }
      );
    }

    // Soft delete by marking as cancelled
    const updateData = {
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
      cancelled_by: "system",
      cancellation_reason: "Cancelled via calendar",
      updated_at: new Date().toISOString(),
    };

    const { error: updateError } = await (supabase as any)
      .from("bookings")
      .update(updateData)
      .eq("id", id);

    if (updateError) {
      logger.error({ data: updateError }, 'Failed to cancel booking');
      return NextResponse.json(
        { error: "Failed to cancel booking" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Booking cancelled successfully",
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Delete booking API error');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
