"use client";

import { useState, useEffect, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { EventClickArg, DateSelectArg, EventContentArg } from "@fullcalendar/core";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface Technician {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url?: string;
  role: string;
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

export function Calendar({ onEventClick, onDateSelect }: CalendarProps) {
  const { employee, permissions } = useEmployeeAuth();
  const { showToast } = useToast();
  const calendarRef = useRef<FullCalendar>(null);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [colorMode, setColorMode] = useState<"tech" | "service">("tech");
  const [techColors, setTechColors] = useState<Record<string, string>>({});
  const [serviceColors, setServiceColors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Default color palettes
  const defaultTechColors = [
    "#3B82F6", // blue
    "#8B5CF6", // purple
    "#EC4899", // pink
    "#10B981", // green
    "#F59E0B", // amber
    "#EF4444", // red
    "#06B6D4", // cyan
    "#8B5CF6", // violet
  ];

  const defaultServiceColors: Record<string, string> = {
    heating: "#EF4444",
    cooling: "#3B82F6",
    mini_split: "#8B5CF6",
    maintenance: "#10B981",
    installation: "#F59E0B",
    emergency: "#DC2626",
    other: "#6B7280",
  };

  // Load technicians
  useEffect(() => {
    async function loadTechnicians() {
      try {
        const response = await fetch("/api/employee/technicians");
        if (response.ok) {
          const data = await response.json();
          setTechnicians(data);

          // Assign colors to techs
          const colors: Record<string, string> = {};
          data.forEach((tech: Technician, index: number) => {
            colors[tech.id] = defaultTechColors[index % defaultTechColors.length];
          });
          setTechColors(colors);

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

  // Initialize service colors
  useEffect(() => {
    setServiceColors(defaultServiceColors);
  }, []);

  // Load events
  useEffect(() => {
    async function loadEvents() {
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

        // Add tech filter if selected
        if (selectedTechs.length === 1) {
          params.append("techId", selectedTechs[0]);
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
    }

    loadEvents();
  }, [selectedTechs, showToast]);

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
      let backgroundColor = "#6B7280"; // default gray
      let borderColor = "#6B7280";

      if (colorMode === "tech" && event.tech_ids.length > 0) {
        // Use first tech's color
        backgroundColor = techColors[event.tech_ids[0]] || "#6B7280";
        borderColor = backgroundColor;
      } else if (colorMode === "service") {
        backgroundColor = serviceColors[event.service_category] || "#6B7280";
        borderColor = backgroundColor;
      }

      // Emergency events get red border
      if (event.is_emergency) {
        borderColor = "#DC2626";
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

  // Handle tech filter toggle
  const toggleTechFilter = (techId: string) => {
    // For regular techs, they can only see their own schedule
    if (employee?.position === "hvac_tech" || employee?.position === "apprentice") {
      return;
    }

    setSelectedTechs((prev) => {
      if (prev.includes(techId)) {
        return prev.filter((id) => id !== techId);
      } else {
        return [...prev, techId];
      }
    });
  };

  // Handle service filter toggle
  const toggleServiceFilter = (service: string) => {
    setSelectedServices((prev) => {
      if (prev.includes(service)) {
        return prev.filter((s) => s !== service);
      } else {
        return [...prev, service];
      }
    });
  };

  const canEdit = permissions?.calendar_access === "write" || permissions?.calendar_access === "admin";

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center">
        {/* Color Mode Toggle */}
        <div className="flex gap-2 glass rounded-xl p-1">
          <button
            onClick={() => setColorMode("tech")}
            className={`px-4 py-2 rounded-lg transition text-sm ${
              colorMode === "tech" ? "bg-blue-500 text-white" : "hover:bg-white/5"
            }`}
          >
            Color by Tech
          </button>
          <button
            onClick={() => setColorMode("service")}
            className={`px-4 py-2 rounded-lg transition text-sm ${
              colorMode === "service" ? "bg-blue-500 text-white" : "hover:bg-white/5"
            }`}
          >
            Color by Service
          </button>
        </div>

        {/* Tech Filters */}
        {(employee?.position !== "hvac_tech" && employee?.position !== "apprentice") && (
          <div className="flex flex-wrap gap-2">
            <span className="text-sm text-white/60 self-center">Technicians:</span>
            {technicians.map((tech) => (
              <button
                key={tech.id}
                onClick={() => toggleTechFilter(tech.id)}
                className={`px-3 py-1.5 rounded-lg text-sm transition border ${
                  selectedTechs.includes(tech.id) || selectedTechs.length === 0
                    ? "border-transparent text-white"
                    : "border-white/20 text-white/40"
                }`}
                style={{
                  backgroundColor:
                    selectedTechs.includes(tech.id) || selectedTechs.length === 0
                      ? techColors[tech.id]
                      : "transparent",
                }}
              >
                {tech.first_name} {tech.last_name}
              </button>
            ))}
          </div>
        )}

        {/* Service Filters */}
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-white/60 self-center">Services:</span>
          {Object.entries(serviceColors).map(([service, color]) => (
            <button
              key={service}
              onClick={() => toggleServiceFilter(service)}
              className={`px-3 py-1.5 rounded-lg text-sm transition border capitalize ${
                selectedServices.includes(service) || selectedServices.length === 0
                  ? "border-transparent text-white"
                  : "border-white/20 text-white/40"
              }`}
              style={{
                backgroundColor:
                  selectedServices.includes(service) || selectedServices.length === 0
                    ? color
                    : "transparent",
              }}
            >
              {service.replace("_", " ")}
            </button>
          ))}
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

        .calendar-container .fc-col-header-cell {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.1);
          padding: 10px;
        }

        .calendar-container .fc-col-header-cell-cushion {
          color: rgba(255, 255, 255, 0.9);
          font-weight: 600;
          text-transform: uppercase;
          font-size: 0.75rem;
          letter-spacing: 0.05em;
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
