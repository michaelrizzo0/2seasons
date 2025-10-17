// GET /api/bookings
// Fetch bookings for calendar display with joins to customer and technician data

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getSession } from "@/lib/auth";
import { logger } from '@/lib/logger';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const searchParams = req.nextUrl.searchParams;
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const technicianId = searchParams.get("technicianId");
    const customerId = searchParams.get("customerId");
    const status = searchParams.get("status");

    const supabase = getSupabaseAdmin();

    let query = supabase
      .from("bookings")
      .select(
        `
        *,
        customer:customers!customer_id(
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        address:addresses!address_id(
          line1,
          line2,
          city,
          state,
          zip
        ),
        primary_tech:technicians!primary_tech_id(
          id,
          first_name,
          last_name
        )
      `
      )
      .is("cancelled_at", null);

    // Apply filters
    if (startDate) {
      query = query.gte("scheduled_start", startDate);
    }

    if (endDate) {
      query = query.lte("scheduled_end", endDate);
    }

    if (technicianId) {
      // Use safe filter methods to prevent SQL injection
      query = query.or(`tech_ids.cs.{"${technicianId}"},primary_tech_id.eq."${technicianId}"`);
    }

    if (customerId) {
      query = query.eq("customer_id", customerId);
    }

    if (status) {
      query = query.eq("status", status);
    }

    // Order by scheduled start time
    query = query.order("scheduled_start", { ascending: true });

    const { data: bookings, error } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch bookings');
      return NextResponse.json(
        { error: "Failed to fetch bookings" },
        { status: 500 }
      );
    }

    // Transform data for frontend
    const transformedBookings = (bookings || []).map((booking: any) => ({
      id: booking.id,
      customerId: booking.customer_id,
      customerName: booking.customer
        ? `${booking.customer.first_name} ${booking.customer.last_name}`
        : "Unknown",
      customerEmail: booking.customer?.email,
      customerPhone: booking.customer?.phone,
      addressId: booking.address_id,
      addressLine1: booking.address?.line1,
      addressLine2: booking.address?.line2,
      addressCity: booking.address?.city,
      addressState: booking.address?.state,
      addressZip: booking.address?.zip,
      serviceCategory: booking.service_category,
      subservices: booking.subservices,
      description: booking.description,
      scheduledStart: booking.scheduled_start,
      scheduledEnd: booking.scheduled_end,
      actualStart: booking.actual_start,
      actualEnd: booking.actual_end,
      durationMinutes: booking.duration_minutes,
      techIds: booking.tech_ids,
      primaryTechId: booking.primary_tech_id,
      primaryTechName: booking.primary_tech
        ? `${booking.primary_tech.first_name} ${booking.primary_tech.last_name}`
        : null,
      status: booking.status,
      isEmergency: booking.is_emergency,
      priority: booking.priority,
      estimatedCost: booking.estimated_cost,
      actualCost: booking.actual_cost,
      travelFee: booking.travel_fee,
      internalNotes: booking.internal_notes,
      customerNotes: booking.customer_notes,
      completionNotes: booking.completion_notes,
      confirmationSentAt: booking.confirmation_sent_at,
      reminderSentAt: booking.reminder_sent_at,
      followUpSentAt: booking.follow_up_sent_at,
      createdAt: booking.created_at,
      updatedAt: booking.updated_at,
    }));

    return NextResponse.json({
      success: true,
      bookings: transformedBookings,
      count: transformedBookings.length,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Bookings API error');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
