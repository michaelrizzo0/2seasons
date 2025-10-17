"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import { formatDate, formatPhone } from "@/lib/format";
import { logger } from '@/lib/logger';

interface UpcomingAppointment {
  id: string;
  scheduled_start: string;
  service_category: string;
  customer: {
    first_name: string;
    last_name: string;
    phone?: string;
  };
  address: {
    city: string;
    state: string;
  };
}

interface WarrantyReminder {
  id: string;
  equipment_type: string;
  customer_id: string;
  customer_name: string;
  warranty_end: string;
  next_maintenance_due?: string;
  requires_maintenance: boolean;
}

export default function ServiceDashboardPage() {
  const { showToast } = useToast();
  const [upcomingAppointments, setUpcomingAppointments] = useState<UpcomingAppointment[]>([]);
  const [warrantyReminders, setWarrantyReminders] = useState<WarrantyReminder[]>([]);
  const [todaysSchedule, setTodaysSchedule] = useState<UpcomingAppointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<"all" | "today" | "week">("today");

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    setIsLoading(true);
    try {
      // Load today's appointments
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayParams = new URLSearchParams({
        start: today.toISOString(),
        end: tomorrow.toISOString(),
      });

      const todayResponse = await fetch(`/api/employee/bookings?${todayParams}`);
      if (todayResponse.ok) {
        const todayData = await todayResponse.json();
        setTodaysSchedule(todayData);
      }

      // Load upcoming appointments (next 7 days)
      const nextWeek = new Date(today);
      nextWeek.setDate(nextWeek.getDate() + 7);

      const upcomingParams = new URLSearchParams({
        start: tomorrow.toISOString(),
        end: nextWeek.toISOString(),
      });

      const upcomingResponse = await fetch(`/api/employee/bookings?${upcomingParams}`);
      if (upcomingResponse.ok) {
        const upcomingData = await upcomingResponse.json();
        setUpcomingAppointments(upcomingData);
      }

      // Load warranty reminders (would need a dedicated endpoint)
      // For now, showing placeholder
      setWarrantyReminders([]);

    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load dashboard data');
      showToast("Failed to load dashboard data", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const stats = [
    {
      label: "Today's Appointments",
      value: todaysSchedule.length,
      icon: "📅",
      color: "bg-blue-500/20 text-blue-300",
    },
    {
      label: "Upcoming (7 days)",
      value: upcomingAppointments.length,
      icon: "⏰",
      color: "bg-purple-500/20 text-purple-300",
    },
    {
      label: "Warranty Reminders",
      value: warrantyReminders.length,
      icon: "🔔",
      color: "bg-yellow-500/20 text-yellow-300",
    },
    {
      label: "Maintenance Due",
      value: warrantyReminders.filter(w => w.requires_maintenance).length,
      icon: "🔧",
      color: "bg-red-500/20 text-red-300",
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold">Service Dashboard</h1>
        <p className="text-white/60 mt-1">
          Overview of appointments, warranties, and maintenance
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <div key={index} className="glass rounded-xl2 p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-4xl">{stat.icon}</span>
              <span className={`text-3xl font-bold ${stat.color.split(' ')[1]}`}>
                {stat.value}
              </span>
            </div>
            <p className="text-white/60 text-sm">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Today's Schedule */}
      <div className="glass rounded-xl2 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">Today&apos;s Schedule</h2>
          <Link href="/employee/dashboard" className="btn btn-outline btn-sm">
            View Calendar
          </Link>
        </div>

        {todaysSchedule.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🎉</div>
            <h3 className="text-xl font-semibold mb-2">No appointments today</h3>
            <p className="text-white/60">Enjoy your day or catch up on other tasks</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todaysSchedule.map((appointment) => (
              <div key={appointment.id} className="glass rounded-xl p-4 flex items-center justify-between hover:bg-white/5 transition">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-lg">
                      {new Date(appointment.scheduled_start).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                    <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-lg text-sm capitalize">
                      {appointment.service_category.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="font-semibold text-lg">
                    {appointment.customer.first_name} {appointment.customer.last_name}
                  </p>
                  <p className="text-sm text-white/60">
                    📍 {appointment.address.city}, {appointment.address.state}
                  </p>
                </div>
                <div className="flex gap-2">
                  {appointment.customer.phone && (
                    <a
                      href={`tel:${appointment.customer.phone}`}
                      className="btn btn-outline btn-sm"
                    >
                      📱 Call
                    </a>
                  )}
                  <Link
                    href={`/employee/dashboard`}
                    className="btn btn-primary btn-sm"
                  >
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming Appointments */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-2xl font-semibold mb-6">Upcoming Appointments (Next 7 Days)</h2>

        {upcomingAppointments.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📅</div>
            <h3 className="text-xl font-semibold mb-2">No upcoming appointments</h3>
            <p className="text-white/60">Schedule some appointments to fill your calendar</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingAppointments.slice(0, 6).map((appointment) => (
              <div key={appointment.id} className="glass rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-white/60">
                    {formatDate(appointment.scheduled_start)}
                  </span>
                  <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded text-xs capitalize">
                    {appointment.service_category.replace('_', ' ')}
                  </span>
                </div>
                <p className="font-semibold">
                  {appointment.customer.first_name} {appointment.customer.last_name}
                </p>
                <p className="text-sm text-white/60">
                  {appointment.address.city}, {appointment.address.state}
                </p>
              </div>
            ))}
          </div>
        )}

        {upcomingAppointments.length > 6 && (
          <div className="text-center mt-6">
            <Link href="/employee/dashboard" className="btn btn-outline">
              View All Appointments
            </Link>
          </div>
        )}
      </div>

      {/* Warranty & Maintenance Reminders */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-2xl font-semibold mb-6">Warranty & Maintenance Reminders</h2>

        <div className="text-center py-12">
          <div className="text-6xl mb-4">🔔</div>
          <h3 className="text-xl font-semibold mb-2">Warranty tracking coming soon</h3>
          <p className="text-white/60">
            Automated reminders for warranty expirations and scheduled maintenance will appear here
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-2xl font-semibold mb-6">Recent Activity</h2>

        <div className="space-y-3">
          <div className="flex items-center gap-3 py-3 border-b border-white/5">
            <span className="text-2xl">✅</span>
            <div className="flex-1">
              <p className="font-medium">Booking confirmed</p>
              <p className="text-sm text-white/60">New appointment scheduled for next week</p>
            </div>
            <span className="text-sm text-white/40">2h ago</span>
          </div>

          <div className="flex items-center gap-3 py-3 border-b border-white/5">
            <span className="text-2xl">📧</span>
            <div className="flex-1">
              <p className="font-medium">Reminder sent</p>
              <p className="text-sm text-white/60">Appointment reminder sent to customer</p>
            </div>
            <span className="text-sm text-white/40">5h ago</span>
          </div>

          <div className="flex items-center gap-3 py-3">
            <span className="text-2xl">✏️</span>
            <div className="flex-1">
              <p className="font-medium">Booking updated</p>
              <p className="text-sm text-white/60">Technician assignment changed</p>
            </div>
            <span className="text-sm text-white/40">1d ago</span>
          </div>
        </div>
      </div>
    </div>
  );
}
