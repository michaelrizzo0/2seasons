import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { logger } from '@/lib/logger';

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

    // Start of this week (Sunday)
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const weekStartISO = weekStart.toISOString();

    // Get today's bookings
    const { count: todayCount } = await supabase
      .from("bookings")
      .select("*", { count: "exact", head: true })
      .gte("scheduled_start", todayStart)
      .lt("scheduled_start", new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString());

    // Get this week's bookings
    const { count: weekCount } = await supabase
      .from("bookings")
      .select("*", { count: "exact", head: true })
      .gte("scheduled_start", weekStartISO);

    // Get pending bookings
    const { count: pendingCount } = await supabase
      .from("bookings")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending");

    // Get confirmed bookings
    const { count: confirmedCount } = await supabase
      .from("bookings")
      .select("*", { count: "exact", head: true })
      .eq("status", "confirmed");

    // Get total customers
    const { count: totalCustomers } = await supabase
      .from("customers")
      .select("*", { count: "exact", head: true })
      .is("deleted_at", null);

    // Get new customers (last 7 days)
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { count: newCustomers } = await supabase
      .from("customers")
      .select("*", { count: "exact", head: true })
      .gte("customer_since", sevenDaysAgo)
      .is("deleted_at", null);

    return NextResponse.json({
      bookings: {
        today: todayCount || 0,
        thisWeek: weekCount || 0,
        pending: pendingCount || 0,
        confirmed: confirmedCount || 0,
      },
      customers: {
        total: totalCustomers || 0,
        new: newCustomers || 0,
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Stats API error');
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
