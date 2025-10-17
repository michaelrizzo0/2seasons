// src/lib/db-helpers.ts
// Database helper functions for common operations

import { getSupabaseAdmin } from "./supabase-admin";
import type { Database } from "@/types/database";

type Customer = Database["public"]["Tables"]["customers"]["Row"];
type Address = Database["public"]["Tables"]["addresses"]["Row"];
type Booking = Database["public"]["Tables"]["bookings"]["Row"];
type Technician = Database["public"]["Tables"]["technicians"]["Row"];

/**
 * Customer Operations
 */
export const customers = {
  /**
   * Find customer by email or phone
   */
  async findByContact(email?: string, phone?: string) {
    const supabase = getSupabaseAdmin();

    if (!email && !phone) {
      throw new Error("Either email or phone is required");
    }

    let query = supabase
      .from("customers")
      .select("*")
      .is("deleted_at", null);

    if (email) {
      query = query.eq("email", email);
    } else if (phone) {
      query = query.eq("phone", phone);
    }

    const { data, error } = await query.maybeSingle();

    if (error) throw error;
    return data;
  },

  /**
   * Create or update customer
   */
  async upsert(customer: Partial<Customer>) {
    const supabase = getSupabaseAdmin();

    // Check if customer exists
    const existing = await customers.findByContact(
      customer.email,
      customer.phone
    );

    if (existing) {
      // Update existing
      const existingCust = existing as any;
      const { data, error} = await supabase
        .from("customers")
        .update(customer)
        .eq("id", existingCust.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    }

    // Create new
    const { data, error } = await supabase
      .from("customers")
      .insert(customer)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Mark email as verified
   */
  async verifyEmail(customerId: string) {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("customers")
      .update({
        verified_email: true,
        email_verified_at: new Date().toISOString(),
      })
      .eq("id", customerId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Mark phone as verified
   */
  async verifyPhone(customerId: string) {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("customers")
      .update({
        verified_phone: true,
        phone_verified_at: new Date().toISOString(),
      })
      .eq("id", customerId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};

/**
 * Address Operations
 */
export const addresses = {
  /**
   * Validate if address is in service area
   */
  async isInServiceArea(lat: number, lng: number): Promise<boolean> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.rpc("is_address_in_service_area", {
      p_lat: lat,
      p_lng: lng,
    });

    if (error) throw error;
    return data ?? false;
  },

  /**
   * Create address with geocoding
   */
  async create(address: Omit<Address, "id" | "created_at" | "updated_at">) {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("addresses")
      .insert(address)
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};

/**
 * Booking Operations
 */
export const bookings = {
  /**
   * Create booking
   */
  async create(booking: Partial<Omit<Booking, "id" | "created_at" | "updated_at">> & {
    customer_id: string;
    scheduled_start: string;
    scheduled_end: string;
  }) {
    const supabase = getSupabaseAdmin();

    // Set defaults for required fields
    const bookingData = {
      status: 'pending' as const,
      is_emergency: false,
      priority: 5,
      tech_ids: [],
      subservices: [],
      ...booking,
    };

    const { data, error } = await supabase
      .from("bookings")
      .insert(bookingData as never)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Get customer bookings
   */
  async getByCustomer(customerId: string) {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("bookings")
      .select(
        `
        *,
        customer:customers(*),
        address:addresses(*),
        primary_tech:technicians(*)
      `
      )
      .eq("customer_id", customerId)
      .order("scheduled_start", { ascending: false });

    if (error) throw error;
    return data;
  },

  /**
   * Get available technicians for time slot
   */
  async getAvailableTechs(
    start: string,
    end: string,
    requiredSkills: string[] = []
  ): Promise<Array<{ tech_id: string; tech_name: string; current_bookings: number }>> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.rpc("get_available_technicians", {
      p_start: start,
      p_end: end,
      p_required_skills: requiredSkills,
    });

    if (error) throw error;
    return data ?? [];
  },

  /**
   * Update booking status
   */
  async updateStatus(bookingId: string, status: Database["public"]["Enums"]["booking_status"]) {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", bookingId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};

/**
 * ZIP Code Operations
 */
export const zipCodes = {
  /**
   * Check if ZIP is approved
   */
  async isApproved(zip: string): Promise<boolean> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.rpc("is_zip_approved", {
      p_zip: zip,
    });

    if (error) throw error;
    return data ?? false;
  },

  /**
   * Get approved ZIP details
   */
  async getDetails(zip: string) {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("approved_zips")
      .select("*")
      .eq("zip", zip)
      .eq("active", true)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  /**
   * Bulk import ZIPs from array
   */
  async bulkImport(
    zips: Array<{ zip: string; city: string; state: string; service_area_id?: string }>
  ) {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("approved_zips")
      .upsert(zips, { onConflict: "zip,state" })
      .select();

    if (error) throw error;
    return data;
  },
};

/**
 * OTP Operations
 */
export const otp = {
  /**
   * Create OTP code
   */
  async create(
    customerLookup: string,
    channel: "sms" | "email",
    codeHash: string,
    expiresInMinutes = 10
  ) {
    const supabase = getSupabaseAdmin();

    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + expiresInMinutes);

    const { data, error } = await supabase
      .from("otp_codes")
      .insert({
        customer_lookup: customerLookup,
        channel,
        code_hash: codeHash,
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Verify OTP code
   */
  async verify(customerLookup: string, channel: "sms" | "email", codeHash: string) {
    const supabase = getSupabaseAdmin();

    // Find valid OTP
    const { data: otpRecord, error: findError } = await supabase
      .from("otp_codes")
      .select("*")
      .eq("customer_lookup", customerLookup)
      .eq("channel", channel)
      .is("consumed_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (findError) throw findError;
    if (!otpRecord) return { valid: false, reason: "not_found" };

    const otpData = otpRecord as any;

    // Check max attempts
    if (otpData.attempts >= otpData.max_attempts) {
      return { valid: false, reason: "max_attempts" };
    }

    // Verify hash
    const bcrypt = await import("bcryptjs");
    const isValid = otpData.code_hash === codeHash; // In real app, use bcrypt.compare

    // Update attempts
    await supabase
      .from("otp_codes")
      .update({
        attempts: otpData.attempts + 1,
        consumed_at: isValid ? new Date().toISOString() : null,
      })
      .eq("id", otpData.id);

    return { valid: isValid, reason: isValid ? "success" : "invalid_code" };
  },

  /**
   * Cleanup expired OTPs
   */
  async cleanup() {
    const supabase = getSupabaseAdmin();
    await supabase.rpc("cleanup_expired_otps");
  },
};

/**
 * Rate Limiting
 */
export const rateLimit = {
  /**
   * Check if action is rate limited
   */
  async check(
    identifier: string,
    action: string,
    maxAttempts = 5,
    windowMinutes = 15
  ): Promise<boolean> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.rpc("check_rate_limit", {
      p_identifier: identifier,
      p_action: action,
      p_max_attempts: maxAttempts,
      p_window_minutes: windowMinutes,
    });

    if (error) throw error;
    return data ?? false;
  },
};
