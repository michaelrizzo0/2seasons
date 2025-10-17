// POST /api/book
// Idempotent booking creation - blocks time slot and creates booking record

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import crypto from "crypto";
import { logger } from '@/lib/logger';

const bookingSchema = z.object({
  // Customer info
  customerId: z.string().uuid(),
  addressId: z.string().uuid().optional(),

  // Service details
  serviceCategory: z.enum([
    "heating",
    "cooling",
    "mini_split",
    "humidifier",
    "maintenance",
    "installation",
    "emergency",
    "other",
  ]),
  subservices: z.array(z.string()).optional(),
  description: z.string().optional(),

  // Scheduling
  scheduledStart: z.string().datetime(),
  scheduledEnd: z.string().datetime(),
  technicianId: z.string().uuid(),

  // Metadata
  isEmergency: z.boolean().default(false),
  customerNotes: z.string().optional(),

  // Idempotency key
  idempotencyKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = bookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid booking data", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const {
      customerId,
      addressId,
      serviceCategory,
      subservices,
      description,
      scheduledStart,
      scheduledEnd,
      technicianId,
      isEmergency,
      customerNotes,
      idempotencyKey,
    } = parsed.data;

    const supabase = getSupabaseAdmin();

    // Generate idempotency key if not provided
    const idemKey =
      idempotencyKey ||
      crypto
        .createHash("sha256")
        .update(
          `${customerId}-${scheduledStart}-${scheduledEnd}-${technicianId}`
        )
        .digest("hex");

    // Check for existing booking with this idempotency key (last 24 hours)
    const { data: existingBookings } = await supabase
      .from("bookings")
      .select("*")
      .eq("customer_id", customerId)
      .eq("scheduled_start", scheduledStart)
      .eq("scheduled_end", scheduledEnd)
      .contains("tech_ids", [technicianId])
      .gte(
        "created_at",
        new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      );

    if (existingBookings && existingBookings.length > 0) {
      // Return existing booking (idempotent)
      return NextResponse.json(
        {
          success: true,
          booking: existingBookings[0],
          message: "Booking already exists (idempotent)",
        },
        { status: 200 }
      );
    }

    // Verify customer exists
    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .select("*")
      .eq("id", customerId)
      .is("deleted_at", null)
      .single();

    if (customerError || !customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // Verify technician exists and is active
    const { data: technician, error: techError } = await supabase
      .from("technicians")
      .select("*")
      .eq("id", technicianId)
      .eq("active", true)
      .is("deleted_at", null)
      .single();

    if (techError || !technician) {
      return NextResponse.json(
        { error: "Technician not found or inactive" },
        { status: 404 }
      );
    }

    // Check for scheduling conflicts
    const { data: conflicts } = await supabase
      .from("bookings")
      .select("*")
      .contains("tech_ids", [technicianId])
      .in("status", ["pending", "confirmed", "in_progress"])
      .or(
        `and(scheduled_start.lte.${scheduledEnd},scheduled_end.gte.${scheduledStart})`
      );

    if (conflicts && conflicts.length > 0) {
      return NextResponse.json(
        {
          error: "Time slot no longer available",
          message:
            "This technician already has a booking during this time. Please select a different slot.",
        },
        { status: 409 }
      );
    }

    // Verify address if provided
    if (addressId) {
      const { data: address } = await supabase
        .from("addresses")
        .select("*")
        .eq("id", addressId)
        .eq("customer_id", customerId)
        .single();

      if (!address) {
        return NextResponse.json(
          { error: "Address not found or does not belong to customer" },
          { status: 404 }
        );
      }

      // Check if address is in service area
      const addressZip = (address as any).zip as string | null;
      if (addressZip) {
        const { data: zipCheck } = await supabase
          .from("approved_zips")
          .select("zip, requires_travel_fee, travel_fee_amount")
          .eq("zip", addressZip)
          .eq("active", true)
          .single();

        if (!zipCheck) {
          return NextResponse.json(
            { error: "Service not available at this address" },
            { status: 400 }
          );
        }
      }
    }

    // Calculate duration
    const start = new Date(scheduledStart);
    const end = new Date(scheduledEnd);
    const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);

    // Create booking
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .insert({
        customer_id: customerId,
        address_id: addressId || null,
        service_category: serviceCategory,
        subservices: subservices || [],
        description: description || null,
        scheduled_start: scheduledStart,
        scheduled_end: scheduledEnd,
        duration_minutes: durationMinutes,
        tech_ids: [technicianId],
        primary_tech_id: technicianId,
        status: "pending" as const,
        is_emergency: isEmergency,
        priority: isEmergency ? 1 : 5,
        customer_notes: customerNotes || null,
      } as any)
      .select()
      .single();

    if (bookingError || !booking) {
      logger.error({ data: bookingError }, 'Failed to create booking');
      return NextResponse.json(
        { error: "Failed to create booking" },
        { status: 500 }
      );
    }

    // TODO: Send confirmation email/SMS (implement in background job)

    const bookingData = booking as any;
    return NextResponse.json(
      {
        success: true,
        booking: {
          id: bookingData.id,
          customerId: bookingData.customer_id,
          serviceCategory: bookingData.service_category,
          scheduledStart: bookingData.scheduled_start,
          scheduledEnd: bookingData.scheduled_end,
          technicianId: technicianId,
          status: bookingData.status,
          isEmergency: bookingData.is_emergency,
          createdAt: bookingData.created_at,
        },
        message: "Booking created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Booking API error');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
