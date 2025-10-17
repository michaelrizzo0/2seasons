"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { TechDailyView } from "@/components/employee/TechDailyView";
import { BookingModal } from "@/components/employee/BookingModal";
import { CalendarSkeleton } from "@/components/employee/Skeletons";

// Lazy load the Calendar component (largest bundle)
const Calendar = dynamic(
  () => import("@/components/employee/CalendarNew").then((mod) => ({ default: mod.Calendar })),
  {
    loading: () => <CalendarSkeleton />,
    ssr: false, // Disable SSR for FullCalendar
  }
);

interface CalendarEvent {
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

export default function EmployeeDashboardPage() {
  const [viewMode, setViewMode] = useState<"calendar" | "tech-daily">("calendar");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [newEventDates, setNewEventDates] = useState<{ start: Date; end: Date } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleEventClick = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setNewEventDates(null);
    setIsModalOpen(true);
  };

  const handleDateSelect = (start: Date, end: Date) => {
    setSelectedEvent(null);
    setNewEventDates({ start, end });
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedEvent(null);
    setNewEventDates(null);
  };

  const handleSave = () => {
    // Refresh calendar
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold">Schedule</h1>
          <p className="text-white/60 mt-1 text-sm sm:text-base">
            Manage appointments and view your schedule
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex gap-1 sm:gap-2 glass rounded-xl p-1 w-full sm:w-auto">
          <button
            onClick={() => setViewMode("calendar")}
            className={`flex-1 sm:flex-none px-2 sm:px-4 py-2 rounded-lg transition text-xs sm:text-sm whitespace-nowrap ${
              viewMode === "calendar"
                ? "bg-blue-500 text-white"
                : "hover:bg-white/5"
            }`}
          >
            <span className="hidden sm:inline">📅 Calendar View</span>
            <span className="sm:hidden">📅 Calendar</span>
          </button>
          <button
            onClick={() => setViewMode("tech-daily")}
            className={`flex-1 sm:flex-none px-2 sm:px-4 py-2 rounded-lg transition text-xs sm:text-sm whitespace-nowrap ${
              viewMode === "tech-daily"
                ? "bg-blue-500 text-white"
                : "hover:bg-white/5"
            }`}
          >
            <span className="hidden sm:inline">👷 Tech Daily View</span>
            <span className="sm:hidden">👷 Tech Daily</span>
          </button>
        </div>
      </div>

      {/* Date Selector for Tech Daily View */}
      {viewMode === "tech-daily" && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              const newDate = new Date(selectedDate);
              newDate.setDate(newDate.getDate() - 1);
              setSelectedDate(newDate);
            }}
            className="btn btn-outline text-xs sm:text-sm px-2 sm:px-4 py-2 whitespace-nowrap"
          >
            <span className="hidden sm:inline">← Previous Day</span>
            <span className="sm:hidden">← Prev</span>
          </button>

          <div className="glass rounded-xl px-3 sm:px-6 py-2 sm:py-3 flex-shrink-0">
            <input
              type="date"
              value={selectedDate.toISOString().split("T")[0]}
              onChange={(e) => setSelectedDate(new Date(e.target.value))}
              className="bg-transparent border-none focus:outline-none text-sm sm:text-lg font-medium w-full min-w-0"
            />
          </div>

          <button
            onClick={() => {
              const newDate = new Date(selectedDate);
              newDate.setDate(newDate.getDate() + 1);
              setSelectedDate(newDate);
            }}
            className="btn btn-outline text-xs sm:text-sm px-2 sm:px-4 py-2 whitespace-nowrap"
          >
            <span className="hidden sm:inline">Next Day →</span>
            <span className="sm:hidden">Next →</span>
          </button>

          <button
            onClick={() => setSelectedDate(new Date())}
            className="btn btn-primary text-xs sm:text-sm px-2 sm:px-4 py-2 whitespace-nowrap"
          >
            Today
          </button>
        </div>
      )}

      {/* Calendar Views */}
      {viewMode === "calendar" ? (
        <Calendar
          key={refreshKey}
          onEventClick={handleEventClick}
          onDateSelect={handleDateSelect}
        />
      ) : (
        <TechDailyView
          key={refreshKey}
          selectedDate={selectedDate}
          onEventClick={handleEventClick}
        />
      )}

      {/* Booking Modal */}
      <BookingModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        booking={selectedEvent}
        initialStart={newEventDates?.start}
        initialEnd={newEventDates?.end}
        onSave={handleSave}
      />
    </div>
  );
}
