// POST /api/otp/verify
// Verify OTP code, mark channel as verified, upsert customer

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';

const verifySchema = z.object({
  channel: z.enum(["sms", "email"]),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  code: z.string().length(6),
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  optInSms: z.boolean().default(false),
  optInEmail: z.boolean().default(false),
  optInMarketing: z.boolean().default(false),
}).refine(
  (data) => {
    if (data.channel === "sms" && !data.phone) return false;
    if (data.channel === "email" && !data.email) return false;
    return true;
  },
  { message: "Phone required for SMS, email required for email" }
);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const {
      channel,
      phone,
      email,
      code,
      firstName,
      lastName,
      optInSms,
      optInEmail,
      optInMarketing,
    } = parsed.data;

    const customerLookup = channel === "sms" ? phone! : email!;
    const supabase = getSupabaseAdmin();

    // Find the most recent, unconsumed, non-expired OTP for this lookup + channel
    const { data: otpRecords, error: fetchError } = await supabase
      .from("otp_codes")
      .select("*")
      .eq("customer_lookup", customerLookup)
      .eq("channel", channel)
      .is("consumed_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1);

    if (fetchError || !otpRecords || otpRecords.length === 0) {
      return NextResponse.json(
        { error: "No valid verification code found" },
        { status: 404 }
      );
    }

    const otpRecord = otpRecords[0] as any;

    // Check if max attempts exceeded
    if (otpRecord.attempts >= otpRecord.max_attempts) {
      return NextResponse.json(
        { error: "Too many failed attempts. Please request a new code." },
        { status: 403 }
      );
    }

    // Verify the code
    const isValid = await bcrypt.compare(code, otpRecord.code_hash);

    if (!isValid) {
      // Increment attempts
      await (supabase as any)
        .from("otp_codes")
        .update({ attempts: otpRecord.attempts + 1 })
        .eq("id", otpRecord.id);

      return NextResponse.json(
        {
          error: "Invalid verification code",
          attemptsRemaining: otpRecord.max_attempts - otpRecord.attempts - 1,
        },
        { status: 401 }
      );
    }

    // Mark OTP as consumed
    await (supabase as any)
      .from("otp_codes")
      .update({ consumed_at: new Date().toISOString() })
      .eq("id", otpRecord.id);

    // Upsert customer record
    const now = new Date().toISOString();

    // First, try to find existing customer by phone or email
    let existingCustomer = null;

    if (channel === "sms" && phone) {
      const { data } = await supabase
        .from("customers")
        .select("*")
        .eq("phone", phone)
        .is("deleted_at", null)
        .single();
      existingCustomer = data;
    } else if (channel === "email" && email) {
      const { data } = await supabase
        .from("customers")
        .select("*")
        .eq("email", email)
        .is("deleted_at", null)
        .single();
      existingCustomer = data;
    }

    let customer;

    if (existingCustomer) {
      // Update existing customer
      const existingCust = existingCustomer as any;
      const updateData: any = {
        updated_at: now,
        opted_in_sms: optInSms || existingCust.opted_in_sms,
        opted_in_email: optInEmail || existingCust.opted_in_email,
        opted_in_marketing: optInMarketing || existingCust.opted_in_marketing,
      };

      if (channel === "sms") {
        updateData.verified_phone = true;
        updateData.phone_verified_at = now;
      } else {
        updateData.verified_email = true;
        updateData.email_verified_at = now;
      }

      // Update name if provided
      if (firstName) updateData.first_name = firstName;
      if (lastName) updateData.last_name = lastName;

      const { data, error } = await (supabase as any)
        .from("customers")
        .update(updateData)
        .eq("id", existingCust.id)
        .select()
        .single();

      if (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to update customer');
        return NextResponse.json(
          { error: "Failed to update customer record" },
          { status: 500 }
        );
      }

      customer = data;
    } else {
      // Create new customer
      const insertData: any = {
        first_name: firstName || "Customer",
        last_name: lastName || "",
        phone: channel === "sms" ? phone : null,
        email: channel === "email" ? email : null,
        verified_phone: channel === "sms",
        verified_email: channel === "email",
        phone_verified_at: channel === "sms" ? now : null,
        email_verified_at: channel === "email" ? now : null,
        opted_in_sms: optInSms,
        opted_in_email: optInEmail,
        opted_in_marketing: optInMarketing,
        customer_since: now,
      };

      const { data, error } = await (supabase as any)
        .from("customers")
        .insert(insertData)
        .select()
        .single();

      if (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to create customer');
        return NextResponse.json(
          { error: "Failed to create customer record" },
          { status: 500 }
        );
      }

      customer = data;
    }

    const customerData = customer as any;
    return NextResponse.json({
      success: true,
      message: `${channel === "sms" ? "Phone" : "Email"} verified successfully`,
      customer: {
        id: customerData.id,
        firstName: customerData.first_name,
        lastName: customerData.last_name,
        email: customerData.email,
        phone: customerData.phone,
        verifiedPhone: customerData.verified_phone,
        verifiedEmail: customerData.verified_email,
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'OTP verify error');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
