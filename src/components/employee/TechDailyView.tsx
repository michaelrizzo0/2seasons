"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface Technician {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  avatar_url?: string;
  role: string;
}

interface Booking {
  id: string;
  customer_id: string;
  scheduled_start: string;
  scheduled_end: string;
  service_category: string;
  subservices?: string[];
  description?: string;
  tech_ids: string[];
  is_emergency: boolean;
  priority?: number;
  status: string;
  customer?: {
    id: string;
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
  };
  address?: {
    id: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    zip: string;
    lat?: number;
    lng?: number;
  };
}

interface TechDailyViewProps {
  selectedDate: Date;
  onEventClick?: (event: Booking) => void;
}

export function TechDailyView({ selectedDate, onEventClick }: TechDailyViewProps) {
  const { showToast } = useToast();
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [visibleTechStart, setVisibleTechStart] = useState(0);

  const TECHS_PER_PAGE = 6;

  // Time slots from 6 AM to 8 PM
  const timeSlots = Array.from({ length: 15 }, (_, i) => {
    const hour = i + 6;
    return {
      hour,
      label: `${hour === 12 ? 12 : hour % 12}:00 ${hour < 12 ? "AM" : "PM"}`,
    };
  });

  // Load technicians
  useEffect(() => {
    async function loadTechnicians() {
      try {
        const response = await fetch("/api/employee/technicians");
        if (response.ok) {
          const data = await response.json();
          setTechnicians(data);
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load technicians');
      }
    }

    loadTechnicians();
  }, []);

  // Load bookings for the selected date
  useEffect(() => {
    async function loadBookings() {
      setIsLoading(true);
      try {
        const startOfDay = new Date(selectedDate);
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date(selectedDate);
        endOfDay.setHours(23, 59, 59, 999);

        const params = new URLSearchParams({
          start: startOfDay.toISOString(),
          end: endOfDay.toISOString(),
        });

        const response = await fetch(`/api/employee/bookings?${params}`);
        if (response.ok) {
          const data = await response.json();
          setBookings(data);
        } else {
          throw new Error("Failed to load bookings");
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load bookings');
        showToast("Failed to load bookings", "error");
      } finally {
        setIsLoading(false);
      }
    }

    loadBookings();
  }, [selectedDate, showToast]);

  // Get bookings for a specific tech
  const getBookingsForTech = (techId: string) => {
    return bookings.filter((booking) => booking.tech_ids.includes(techId));
  };

  // Calculate position and height of a booking in the grid
  const getBookingStyle = (booking: Booking) => {
    const start = new Date(booking.scheduled_start);
    const end = new Date(booking.scheduled_end);

    // Calculate minutes from 6 AM
    const startMinutes = start.getHours() * 60 + start.getMinutes() - 6 * 60;
    const endMinutes = end.getHours() * 60 + end.getMinutes() - 6 * 60;
    const duration = endMinutes - startMinutes;

    // Each hour is 80px tall
    const pixelsPerMinute = 80 / 60;

    return {
      top: `${startMinutes * pixelsPerMinute}px`,
      height: `${duration * pixelsPerMinute}px`,
    };
  };

  const getStatusColor = (booking: Booking) => {
    if (booking.is_emergency) return "bg-red-500/90 border-red-400";
    if (booking.status === "completed") return "bg-green-500/90 border-green-400";
    if (booking.status === "in_progress") return "bg-blue-500/90 border-blue-400";
    if (booking.status === "confirmed") return "bg-purple-500/90 border-purple-400";
    return "bg-gray-500/90 border-gray-400";
  };

  const visibleTechs = technicians.slice(
    visibleTechStart,
    visibleTechStart + TECHS_PER_PAGE
  );

  const canScrollLeft = visibleTechStart > 0;
  const canScrollRight = visibleTechStart + TECHS_PER_PAGE < technicians.length;

  return (
    <div className="space-y-4">
      {/* Navigation Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setVisibleTechStart(Math.max(0, visibleTechStart - TECHS_PER_PAGE))}
            disabled={!canScrollLeft}
            className="btn btn-outline btn-sm disabled:opacity-30"
          >
            ← Previous {TECHS_PER_PAGE}
          </button>
          <button
            onClick={() => setVisibleTechStart(visibleTechStart + TECHS_PER_PAGE)}
            disabled={!canScrollRight}
            className="btn btn-outline btn-sm disabled:opacity-30"
          >
            Next {TECHS_PER_PAGE} →
          </button>
        </div>

        <div className="text-sm text-white/60">
          Showing {visibleTechStart + 1}-{Math.min(visibleTechStart + TECHS_PER_PAGE, technicians.length)} of {technicians.length} technicians
        </div>
      </div>

      {/* Tech Daily Grid */}
      <div className="glass rounded-xl2 p-6 overflow-x-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          </div>
        ) : (
          <div className="flex gap-4 min-w-max">
            {/* Time Column */}
            <div className="w-20 flex-shrink-0">
              <div className="h-32" /> {/* Spacer for tech info */}
              {timeSlots.map((slot) => (
                <div
                  key={slot.hour}
                  className="h-20 flex items-start justify-end pr-2 text-sm text-white/60 border-t border-white/5"
                >
                  {slot.label}
                </div>
              ))}
            </div>

            {/* Tech Columns */}
            {visibleTechs.map((tech) => {
              const techBookings = getBookingsForTech(tech.id);
              const initials = `${tech.first_name[0]}${tech.last_name[0]}`.toUpperCase();

              return (
                <div key={tech.id} className="flex-1 min-w-48 md:min-w-52 max-w-full md:max-w-64">
                  {/* Tech Info Card */}
                  <div className="glass rounded-xl p-4 mb-4 sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                      {tech.avatar_url ? (
                        <img
                          src={tech.avatar_url}
                          alt={`${tech.first_name} ${tech.last_name}`}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-lg font-semibold">
                          {initials}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">
                          {tech.first_name} {tech.last_name}
                        </p>
                        <p className="text-xs text-white/60 truncate capitalize">
                          {tech.role.replace("_", " ")}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-white/10">
                      <p className="text-xs text-white/50 truncate">
                        📧 {tech.email}
                      </p>
                      <p className="text-xs text-white/50 truncate">
                        📱 {tech.phone}
                      </p>
                    </div>
                  </div>

                  {/* Schedule Grid */}
                  <div className="relative">
                    {/* Time slot backgrounds */}
                    {timeSlots.map((slot) => (
                      <div
                        key={slot.hour}
                        className="h-20 border-t border-white/5 hover:bg-white/5 transition"
                      />
                    ))}

                    {/* Bookings */}
                    {techBookings.map((booking) => {
                      const style = getBookingStyle(booking);
                      const statusColor = getStatusColor(booking);

                      return (
                        <button
                          key={booking.id}
                          onClick={() => onEventClick?.(booking)}
                          className={`absolute left-0 right-0 mx-1 ${statusColor} backdrop-blur border rounded-lg p-2 text-xs text-white shadow-lg hover:scale-105 transition z-10 overflow-hidden`}
                          style={style}
                        >
                          <div className="font-semibold truncate">
                            {booking.customer
                              ? `${booking.customer.first_name} ${booking.customer.last_name}`
                              : "Unknown"}
                          </div>
                          <div className="text-white/80 truncate mt-0.5 capitalize">
                            {booking.service_category.replace("_", " ")}
                          </div>
                          {booking.address && (
                            <div className="text-white/60 truncate text-[0.625rem] mt-0.5">
                              📍 {booking.address.city}
                            </div>
                          )}
                          {booking.is_emergency && (
                            <div className="text-white font-bold text-[0.625rem] mt-0.5">
                              🚨 EMERGENCY
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {visibleTechs.length === 0 && (
              <div className="flex-1 flex items-center justify-center py-20 text-white/40">
                No technicians available
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
