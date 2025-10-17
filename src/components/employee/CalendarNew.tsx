"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { EventClickArg, DateSelectArg } from "@fullcalendar/core";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { Dropdown } from "@/components/ui/Dropdown";
import { ColorPicker } from "@/components/ui/ColorPicker";
import { getSupabaseClient } from "@/lib/supabase-client";
import { logger } from '@/lib/logger';

interface Technician {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url?: string;
  role: string;
  active: boolean;
}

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

interface CalendarProps {
  onEventClick?: (event: CalendarEvent) => void;
  onDateSelect?: (start: Date, end: Date) => void;
}

const SERVICE_TYPES = [
  "heating",
  "cooling",
  "mini_split",
  "humidifier",
  "maintenance",
  "installation",
  "emergency",
  "other",
];

const DEFAULT_SERVICE_COLORS: Record<string, string> = {
  heating: "#FF3B30",
  cooling: "#007AFF",
  mini_split: "#AF52DE",
  humidifier: "#5AC8FA",
  maintenance: "#34C759",
  installation: "#FF9500",
  emergency: "#FF2D55",
  other: "#8E8E93",
};

export function Calendar({ onEventClick, onDateSelect }: CalendarProps) {
  const { employee, permissions } = useEmployeeAuth();
  const { showToast } = useToast();
  const calendarRef = useRef<FullCalendar>(null);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [serviceColors, setServiceColors] = useState<Record<string, string>>(DEFAULT_SERVICE_COLORS);
  const [isLoading, setIsLoading] = useState(true);
  const [showColorEditor, setShowColorEditor] = useState(false);

  const isManagerOrAbove = employee?.position && !["hvac_tech", "apprentice"].includes(employee.position);

  // Load employee color preferences
  useEffect(() => {
    async function loadPreferences() {
      try {
        const response = await fetch("/api/employee/preferences");
        if (response.ok) {
          const data = await response.json();
          if (data.service_colors && Object.keys(data.service_colors).length > 0) {
            setServiceColors({ ...DEFAULT_SERVICE_COLORS, ...data.service_colors });
          }
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load preferences');
      }
    }

    loadPreferences();
  }, []);

  // Save color preferences
  const saveColorPreference = async (service: string, color: string) => {
    const newColors = { ...serviceColors, [service]: color };
    setServiceColors(newColors);

    try {
      await fetch("/api/employee/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_colors: newColors }),
      });
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to save preference');
      showToast("Failed to save color preference", "error");
    }
  };

  // Load technicians
  useEffect(() => {
    async function loadTechnicians() {
      try {
        const response = await fetch("/api/employee/technicians");
        if (response.ok) {
          const data = await response.json();
          // Only show active technicians
          const activeTechs = data.filter((t: Technician) => t.active);
          setTechnicians(activeTechs);

          // If user is a tech, auto-select only their schedule
          if (employee?.position === "hvac_tech" || employee?.position === "apprentice") {
            if (employee.technician_id) {
              setSelectedTechs([employee.technician_id]);
            }
          }
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load technicians');
      }
    }

    loadTechnicians();
  }, [employee]);

  // Load events function (memoized for Realtime callback)
  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();

      // Add date range from calendar view
      const calendarApi = calendarRef.current?.getApi();
      if (calendarApi) {
        const view = calendarApi.view;
        params.append("start", view.activeStart.toISOString());
        params.append("end", view.activeEnd.toISOString());
      }

      const response = await fetch(`/api/employee/bookings?${params}`);
      if (response.ok) {
        const data = await response.json();
        setEvents(data);
      } else {
        throw new Error("Failed to load events");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load events');
      showToast("Failed to load calendar events", "error");
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  // Load events on mount and set up Realtime subscription
  useEffect(() => {
    loadEvents();

    // Set up Supabase Realtime subscription for instant updates
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel("calendar-updates")
      .on(
        "postgres_changes",
        {
          event: "*", // Listen to INSERT, UPDATE, DELETE
          schema: "public",
          table: "bookings",
        },
        (payload) => {
          if (process.env.NODE_ENV === 'development') { logger.debug({ data: payload }, 'Realtime booking change:'); };
          // Reload events when any booking changes
          loadEvents();
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          if (process.env.NODE_ENV === 'development') { logger.debug("✅ Subscribed to calendar updates"); };
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          logger.error({ data: status }, '❌ Realtime subscription error');
          // Fallback to polling if Realtime fails
          const interval = setInterval(loadEvents, 30000);
          return () => clearInterval(interval);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadEvents]);

  // Transform events for FullCalendar
  const calendarEvents = events
    .filter((event) => {
      // Filter by selected techs
      if (selectedTechs.length > 0) {
        const hasSelectedTech = event.tech_ids.some((id) => selectedTechs.includes(id));
        if (!hasSelectedTech) return false;
      }

      // Filter by selected services
      if (selectedServices.length > 0) {
        if (!selectedServices.includes(event.service_category)) return false;
      }

      return true;
    })
    .map((event) => {
      // Use employee's custom color preference for services
      const backgroundColor = serviceColors[event.service_category] || "#6B7280";
      let borderColor = backgroundColor;

      // Emergency events get red border
      if (event.is_emergency) {
        borderColor = "#FF2D55";
      }

      return {
        id: event.id,
        title: event.customer
          ? `${event.customer.first_name} ${event.customer.last_name}`
          : "Unknown Customer",
        start: event.scheduled_start,
        end: event.scheduled_end,
        backgroundColor,
        borderColor,
        extendedProps: event,
      };
    });

  // Handle event click
  const handleEventClick = (info: EventClickArg) => {
    const event = info.event.extendedProps as CalendarEvent;
    if (onEventClick) {
      onEventClick(event);
    }
  };

  // Handle date selection (for creating new events)
  const handleDateSelect = (selectInfo: DateSelectArg) => {
    if (onDateSelect) {
      onDateSelect(selectInfo.start, selectInfo.end);
    }
  };

  // Toggle filters
  const toggleTechFilter = (techId: string) => {
    setSelectedTechs((prev) =>
      prev.includes(techId) ? prev.filter((id) => id !== techId) : [...prev, techId]
    );
  };

  const toggleServiceFilter = (service: string) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const canEdit = permissions?.calendar_access === "write" || permissions?.calendar_access === "admin";

  // Prepare dropdown options
  const techOptions = technicians.map((tech) => ({
    id: tech.id,
    label: `${tech.first_name} ${tech.last_name}`,
    selected: selectedTechs.includes(tech.id),
  }));

  const serviceOptions = SERVICE_TYPES.map((service) => ({
    id: service,
    label: service.replace("_", " "),
    selected: selectedServices.includes(service),
  }));

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <span className="text-sm font-medium text-white/70">Filter By:</span>

        {/* Services Dropdown */}
        <Dropdown
          label="Services"
          options={serviceOptions}
          onToggle={toggleServiceFilter}
          isActive={selectedServices.length > 0}
        />

        {/* Tech Dropdown (Manager+ only) */}
        {isManagerOrAbove && technicians.length > 0 && (
          <Dropdown
            label="Technicians"
            options={techOptions}
            onToggle={toggleTechFilter}
            isActive={selectedTechs.length > 0}
          />
        )}

        {/* Edit Colors Button */}
        <div className="relative ml-auto">
          <button
            onClick={() => setShowColorEditor(!showColorEditor)}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all border bg-transparent text-white border-white/30 hover:border-white/50"
          >
            Edit Colors
          </button>

          {/* Color Editor Dropdown */}
          {showColorEditor && (
            <div className="absolute top-full right-0 mt-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div
                className="rounded-lg border border-white/10 overflow-hidden min-w-[280px]"
                style={{
                  backgroundColor: "rgba(30, 30, 40, 0.95)",
                  backdropFilter: "blur(20px)",
                  boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
                }}
              >
                <div className="p-4 border-b border-white/10">
                  <h3 className="text-sm font-semibold text-white/90">Service Colors</h3>
                  <p className="text-xs text-white/60 mt-1">Customize colors for your calendar</p>
                </div>
                <div className="p-2 max-h-[400px] overflow-y-auto">
                  {SERVICE_TYPES.map((service) => (
                    <div
                      key={service}
                      className="flex items-center justify-between px-3 py-2 hover:bg-white/5 rounded-lg transition"
                    >
                      <span className="text-sm text-white/90 capitalize">
                        {service.replace("_", " ")}
                      </span>
                      <ColorPicker
                        currentColor={serviceColors[service]}
                        onColorSelect={(color) => saveColorPreference(service, color)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Calendar */}
      <div className="glass rounded-xl2 p-6 calendar-container">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          </div>
        ) : (
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: "prev,next today",
              center: "title",
              right: "dayGridMonth,timeGridWeek,timeGridDay",
            }}
            events={calendarEvents}
            eventClick={handleEventClick}
            select={canEdit ? handleDateSelect : undefined}
            selectable={canEdit}
            selectMirror={true}
            dayMaxEvents={true}
            height="auto"
            slotMinTime="06:00:00"
            slotMaxTime="20:00:00"
            allDaySlot={false}
            nowIndicator={true}
            eventTimeFormat={{
              hour: "numeric",
              minute: "2-digit",
              meridiem: "short",
            }}
          />
        )}
      </div>

      <style jsx global>{`
        .calendar-container {
          max-width: 1000px;
          margin: 0 auto;
        }

        .calendar-container .fc {
          color: rgba(255, 255, 255, 0.9);
        }

        .calendar-container .fc-button {
          background: rgba(59, 130, 246, 0.2);
          border: 1px solid rgba(59, 130, 246, 0.3);
          color: white;
          text-transform: capitalize;
        }

        .calendar-container .fc-button:hover {
          background: rgba(59, 130, 246, 0.3);
        }

        .calendar-container .fc-button-active {
          background: rgba(59, 130, 246, 0.5) !important;
        }

        .calendar-container .fc-button:disabled {
          opacity: 0.4;
        }

        .calendar-container .fc-col-header {
          background: transparent !important;
        }

        .calendar-container .fc-col-header-cell {
          background: transparent !important;
          border-color: rgba(255, 255, 255, 0.1);
          padding: 10px;
        }

        .calendar-container .fc-col-header-cell-cushion {
          color: rgba(255, 255, 255, 0.9) !important;
          font-weight: 600;
          text-transform: uppercase;
          font-size: 0.75rem;
          letter-spacing: 0.05em;
        }

        .calendar-container .fc-scrollgrid-section-header {
          background: transparent !important;
        }

        .calendar-container .fc-scrollgrid-section-header th {
          background: transparent !important;
        }

        .calendar-container .fc-day {
          background: rgba(255, 255, 255, 0.02);
          border-color: rgba(255, 255, 255, 0.1);
        }

        .calendar-container .fc-day-today {
          background: rgba(59, 130, 246, 0.1) !important;
        }

        .calendar-container .fc-day-past {
          opacity: 0.6;
        }

        .calendar-container .fc-event {
          border-radius: 6px;
          border-width: 2px;
          padding: 2px 6px;
          cursor: pointer;
        }

        .calendar-container .fc-event:hover {
          opacity: 0.9;
          transform: scale(1.02);
        }

        .calendar-container .fc-daygrid-event {
          margin: 2px;
        }

        .calendar-container .fc-timegrid-slot {
          height: 3em;
        }

        .calendar-container .fc-scrollgrid {
          border-color: rgba(255, 255, 255, 0.1);
        }

        .calendar-container .fc-theme-standard td,
        .calendar-container .fc-theme-standard th {
          border-color: rgba(255, 255, 255, 0.1);
        }

        .calendar-container .fc-more-link {
          color: rgba(59, 130, 246, 1);
        }
      `}</style>
    </div>
  );
}
