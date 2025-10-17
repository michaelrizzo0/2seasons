"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { logger } from '@/lib/logger';

interface DashboardStats {
  bookings: {
    today: number;
    thisWeek: number;
    pending: number;
    confirmed: number;
  };
  customers: {
    total: number;
    new: number;
  };
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/admin/stats");
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load dashboard stats');
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="glass rounded-xl2 p-8 text-center">
          <div className="animate-pulse">Loading dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="glass rounded-xl2 p-6">
        <h1 className="text-3xl font-semibold">Admin Dashboard</h1>
        <p className="text-white/70 mt-2">
          Welcome back! Here&apos;s an overview of your business.
        </p>
      </div>

      {/* Quick stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="glass rounded-xl2 p-6">
          <div className="text-white/70 text-sm">Today&apos;s Bookings</div>
          <div className="text-3xl font-semibold mt-2">
            {stats?.bookings.today || 0}
          </div>
        </div>

        <div className="glass rounded-xl2 p-6">
          <div className="text-white/70 text-sm">This Week</div>
          <div className="text-3xl font-semibold mt-2">
            {stats?.bookings.thisWeek || 0}
          </div>
        </div>

        <div className="glass rounded-xl2 p-6">
          <div className="text-white/70 text-sm">Pending Bookings</div>
          <div className="text-3xl font-semibold mt-2 text-blue-400">
            {stats?.bookings.pending || 0}
          </div>
        </div>

        <div className="glass rounded-xl2 p-6">
          <div className="text-white/70 text-sm">Confirmed</div>
          <div className="text-3xl font-semibold mt-2 text-blue-400">
            {stats?.bookings.confirmed || 0}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Link
            href="/admin/calendar"
            className="p-4 rounded-xl border border-white/10 hover:border-accent hover:bg-accent/5 transition"
          >
            <div className="text-4xl mb-2">📅</div>
            <div className="font-semibold">View Calendar</div>
            <div className="text-sm text-white/70 mt-1">
              Manage appointments and schedule
            </div>
          </Link>

          <Link
            href="/admin/bookings"
            className="p-4 rounded-xl border border-white/10 hover:border-accent hover:bg-accent/5 transition"
          >
            <div className="text-4xl mb-2">📋</div>
            <div className="font-semibold">Manage Bookings</div>
            <div className="text-sm text-white/70 mt-1">
              View and edit all bookings
            </div>
          </Link>

          <Link
            href="/admin/customers"
            className="p-4 rounded-xl border border-white/10 hover:border-accent hover:bg-accent/5 transition"
          >
            <div className="text-4xl mb-2">👥</div>
            <div className="font-semibold">Customer Database</div>
            <div className="text-sm text-white/70 mt-1">
              View customer information
            </div>
          </Link>

          <Link
            href="/admin/service-areas"
            className="p-4 rounded-xl border border-white/10 hover:border-accent hover:bg-accent/5 transition"
          >
            <div className="text-4xl mb-2">🗺️</div>
            <div className="font-semibold">Service Areas</div>
            <div className="text-sm text-white/70 mt-1">
              Manage ZIP codes and coverage
            </div>
          </Link>

          <Link
            href="/admin/technicians"
            className="p-4 rounded-xl border border-white/10 hover:border-accent hover:bg-accent/5 transition"
          >
            <div className="text-4xl mb-2">🔧</div>
            <div className="font-semibold">Technicians</div>
            <div className="text-sm text-white/70 mt-1">
              Manage technician schedules
            </div>
          </Link>

          <Link
            href="/admin/reports"
            className="p-4 rounded-xl border border-white/10 hover:border-accent hover:bg-accent/5 transition"
          >
            <div className="text-4xl mb-2">📊</div>
            <div className="font-semibold">Reports</div>
            <div className="text-sm text-white/70 mt-1">
              Business analytics and insights
            </div>
          </Link>
        </div>
      </div>

      {/* Recent activity placeholder */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
        <div className="text-white/70 text-center py-8">
          Recent bookings and updates will appear here
        </div>
      </div>
    </div>
  );
}
