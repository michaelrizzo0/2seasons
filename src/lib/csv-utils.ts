// src/lib/csv-utils.ts
// CSV import/export utilities for bulk operations

import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
import { getSupabaseAdmin } from "./supabase-admin";

/**
 * ZIP Code CSV Operations
 */
export const zipCodeCSV = {
  /**
   * Import ZIP codes from CSV string
   * Expected format: zip,city,state,service_area_id,active
   */
  async import(csvContent: string) {
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    const supabase = getSupabaseAdmin();
    const results = {
      imported: 0,
      updated: 0,
      errors: [] as Array<{ row: number; error: string }>,
    };

    for (let i = 0; i < records.length; i++) {
      const row = records[i] as any;

      try {
        // Validate required fields
        if (!row.zip || !row.city || !row.state) {
          throw new Error("Missing required fields: zip, city, or state");
        }

        // Validate ZIP format
        if (!/^\d{5}(-\d{4})?$/.test(row.zip)) {
          throw new Error(`Invalid ZIP format: ${row.zip}`);
        }

        // Validate state code
        if (!/^[A-Z]{2}$/.test(row.state)) {
          throw new Error(`Invalid state code: ${row.state}`);
        }

        const zipData = {
          zip: row.zip,
          city: row.city,
          state: row.state,
          service_area_id: row.service_area_id || null,
          active: row.active === "false" ? false : true,
          requires_travel_fee: row.requires_travel_fee === "true",
          travel_fee_amount: row.travel_fee_amount
            ? parseFloat(row.travel_fee_amount)
            : null,
          estimated_travel_time: row.estimated_travel_time
            ? parseInt(row.estimated_travel_time, 10)
            : null,
          notes: row.notes || null,
        };

        // Upsert ZIP
        const { error } = await supabase
          .from("approved_zips")
          .upsert(zipData, { onConflict: "zip,state" });

        if (error) throw error;

        results.imported++;
      } catch (error) {
        results.errors.push({
          row: i + 2, // +2 for header row and 0-index
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return results;
  },

  /**
   * Export ZIP codes to CSV string
   */
  async export(filters?: { state?: string; active?: boolean }) {
    const supabase = getSupabaseAdmin();

    let query = supabase
      .from("approved_zips")
      .select("*")
      .order("state", { ascending: true })
      .order("city", { ascending: true });

    if (filters?.state) {
      query = query.eq("state", filters.state);
    }

    if (filters?.active !== undefined) {
      query = query.eq("active", filters.active);
    }

    const { data, error } = await query;

    if (error) throw error;

    const csv = stringify(data || [], {
      header: true,
      columns: [
        "zip",
        "city",
        "state",
        "service_area_id",
        "active",
        "requires_travel_fee",
        "travel_fee_amount",
        "estimated_travel_time",
        "notes",
      ],
    });

    return csv;
  },

  /**
   * Generate CSV template
   */
  template() {
    const headers = [
      "zip",
      "city",
      "state",
      "service_area_id",
      "active",
      "requires_travel_fee",
      "travel_fee_amount",
      "estimated_travel_time",
      "notes",
    ];

    const sampleData = [
      {
        zip: "53184",
        city: "Walworth",
        state: "WI",
        service_area_id: "",
        active: "true",
        requires_travel_fee: "false",
        travel_fee_amount: "",
        estimated_travel_time: "15",
        notes: "Primary service area",
      },
      {
        zip: "53147",
        city: "Lake Geneva",
        state: "WI",
        service_area_id: "",
        active: "true",
        requires_travel_fee: "true",
        travel_fee_amount: "25.00",
        estimated_travel_time: "30",
        notes: "",
      },
    ];

    return stringify(sampleData, {
      header: true,
      columns: headers,
    });
  },
};

/**
 * Customer CSV Operations
 */
export const customerCSV = {
  /**
   * Export customers to CSV (with masked PII)
   */
  async export(options?: { includePII?: boolean; startDate?: Date; endDate?: Date }) {
    const supabase = getSupabaseAdmin();

    let query = supabase
      .from(options?.includePII ? "customers" : "customer_summary")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (options?.startDate) {
      query = query.gte("created_at", options.startDate.toISOString());
    }

    if (options?.endDate) {
      query = query.lte("created_at", options.endDate.toISOString());
    }

    const { data, error } = await query;

    if (error) throw error;

    const columns = options?.includePII
      ? [
          "id",
          "first_name",
          "last_name",
          "email",
          "phone",
          "verified_email",
          "verified_phone",
          "customer_since",
          "last_contact_at",
        ]
      : [
          "id",
          "first_name",
          "last_name",
          "masked_email",
          "masked_phone",
          "verified_email",
          "verified_phone",
          "customer_since",
          "total_bookings",
          "completed_bookings",
        ];

    const csv = stringify(data || [], {
      header: true,
      columns,
    });

    return csv;
  },
};

/**
 * Booking CSV Operations
 */
export const bookingCSV = {
  /**
   * Export bookings to CSV
   */
  async export(filters?: {
    startDate?: Date;
    endDate?: Date;
    status?: string;
  }) {
    const supabase = getSupabaseAdmin();

    let query = supabase
      .from("bookings")
      .select(
        `
        id,
        service_category,
        status,
        scheduled_start,
        scheduled_end,
        is_emergency,
        estimated_cost,
        actual_cost,
        created_at,
        customer:customers(first_name, last_name, email, phone),
        address:addresses(line1, city, state, zip)
      `
      )
      .order("scheduled_start", { ascending: false });

    if (filters?.startDate) {
      query = query.gte("scheduled_start", filters.startDate.toISOString());
    }

    if (filters?.endDate) {
      query = query.lte("scheduled_start", filters.endDate.toISOString());
    }

    if (filters?.status) {
      query = query.eq("status", filters.status);
    }

    const { data, error } = await query;

    if (error) throw error;

    // Flatten nested data
    const flatData = (data || []).map((booking: any) => ({
      booking_id: booking.id,
      customer_name: booking.customer
        ? `${booking.customer.first_name} ${booking.customer.last_name}`
        : "",
      customer_email: booking.customer?.email || "",
      customer_phone: booking.customer?.phone || "",
      address: booking.address
        ? `${booking.address.line1}, ${booking.address.city}, ${booking.address.state} ${booking.address.zip}`
        : "",
      service_category: booking.service_category,
      status: booking.status,
      scheduled_start: booking.scheduled_start,
      scheduled_end: booking.scheduled_end,
      is_emergency: booking.is_emergency,
      estimated_cost: booking.estimated_cost,
      actual_cost: booking.actual_cost,
      created_at: booking.created_at,
    }));

    const csv = stringify(flatData, {
      header: true,
    });

    return csv;
  },
};

/**
 * Parse CSV file from browser File object
 */
export async function parseCSVFile(file: File): Promise<Record<string, string>[]> {
  const text = await file.text();

  const records = parse(text, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  return records;
}

/**
 * Download CSV string as file (client-side)
 */
export function downloadCSV(csv: string, filename: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);

  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
