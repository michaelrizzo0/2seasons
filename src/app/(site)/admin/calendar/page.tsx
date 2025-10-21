"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import type { DateSelectArg, EventClickArg } from "@fullcalendar/core";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import listPlugin from "@fullcalendar/list";

type Kind = "service" | "maintenance" | "install";
type Tech = "Ava" | "Ben" | "Chris" | "Dana";

type BookingResponse = {
  id: string;
  service_category: string;
  customer_name?: string;
  scheduled_start: string;
  scheduled_end: string;
  primary_tech_name?: string;
  client_address?: string;
  client_phone?: string;
};

type EventEx = {
  id: string;
  title: string;
  start: string;
  end?: string;
  extendedProps?: {
    tech?: Tech;
    kind?: Kind;
    client?: string;
    address?: string;
    phone?: string;
  };
};

const TECHS: Tech[] = ["Ava", "Ben", "Chris", "Dana"];

export default function AdminCalendarPage() {
  const calRef = useRef<FullCalendar | null>(null);

  // responsive default view
  const [view, setView] = useState<"timeGridDay" | "timeGridWeek" | "dayGridMonth" | "listYear">("timeGridWeek");

  // filters & search
  const [openFilters, setOpenFilters] = useState(false);
  const [kinds, setKinds] = useState<Kind[]>(["service", "maintenance", "install"]);
  const [techs, setTechs] = useState<Tech[]>(["Ava", "Ben", "Chris", "Dana"]);
  const [query, setQuery] = useState("");

  // event data
  const [events, setEvents] = useState<EventEx[]>([]);

  // fetch bookings from database on mount
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/bookings");
        if (res.ok) {
          const data = await res.json();
          const mapped: EventEx[] = data.bookings.map((b: BookingResponse) => ({
            id: b.id,
            title: `${b.service_category} – ${b.customer_name || "Unknown"}`,
            start: b.scheduled_start,
            end: b.scheduled_end,
            extendedProps: {
              tech: b.primary_tech_name || "Ava",
              kind: b.service_category === "maintenance" ? "maintenance" :
                    b.service_category === "installation" ? "install" : "service",
              client: b.customer_name,
              address: b.address_line1,
              phone: b.customer_phone,
            },
          }));
          setEvents(mapped);
        }
      } catch (err: unknown) {
        console.error("Failed to load bookings:", err instanceof Error ? err.message : String(err));
      }
    })();
  }, []);

  // keep calendar view responsive (week on desktop, month on small screens)
  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      const desired = w < 720 ? "dayGridMonth" : "timeGridWeek";
      setView((v) => (v === "timeGridDay" || v === "listYear" ? v : desired));
      const api = calRef.current?.getApi();
      if (api && (api.view.type !== "timeGridDay" && api.view.type !== "listYear")) {
        api.changeView(desired);
      }
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // derived filtered events
  const filtered = useMemo(() => {
    const s = query.trim().toLowerCase();
    return events.filter((e) => {
      const t = (e.extendedProps?.tech || "") as Tech;
      const k = (e.extendedProps?.kind || "service") as Kind;

      const hitQ =
        !s ||
        e.title.toLowerCase().includes(s) ||
        (e.extendedProps?.client || "").toLowerCase().includes(s) ||
        (e.extendedProps?.address || "").toLowerCase().includes(s) ||
        (e.extendedProps?.phone || "").toLowerCase().includes(s);

      const hitTech = !techs.length || techs.includes(t);
      const hitKind = !kinds.length || kinds.includes(k);

      return hitQ && hitTech && hitKind;
    });
  }, [events, query, techs, kinds]);

  // create by dragging/time selecting
  function addQuick(sel: DateSelectArg) {
    const title = prompt("Event title (e.g., Service – Client Name)");
    if (!title) return;
    setEvents((prev) => [
      ...prev,
      {
        id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()),
        title,
        start: sel.startStr,
        end: sel.endStr || undefined,
        extendedProps: { kind: "service", tech: "Ava" },
      },
    ]);
  }

  async function onClick(ev: EventClickArg) {
    const del = confirm(`${ev.event.title}\n\nDelete this event?`);
    if (!del) return;

    try {
      const res = await fetch(`/api/bookings/${ev.event.id}`, { method: "DELETE" });
      if (res.ok) {
        setEvents((prev) => prev.filter((e) => e.id !== ev.event.id));
      } else {
        alert("Failed to delete booking");
      }
    } catch (err: unknown) {
      console.error("Failed to delete booking:", err instanceof Error ? err.message : String(err));
      alert("Failed to delete booking");
    }
  }

  // Apple-like segmented control that actually changes the calendar view
  function switchView(next: "day" | "week" | "month") {
    const api = calRef.current?.getApi();
    if (!api) return;
    if (next === "day") {
      api.changeView("timeGridDay");
      setView("timeGridDay");
    }
    if (next === "week") {
      api.changeView("timeGridWeek");
      setView("timeGridWeek");
    }
    if (next === "month") {
      api.changeView("dayGridMonth");
      setView("dayGridMonth");
    }
  }

  const Seg = ({ id, label }: { id: "day" | "week" | "month"; label: string }) => {
    const active =
      (id === "day" && view === "timeGridDay") ||
      (id === "week" && view === "timeGridWeek") ||
      (id === "month" && view === "dayGridMonth");
    return (
      <button
        onClick={() => switchView(id)}
        className={`pill-btn ${active ? "pill-primary" : ""}`}
      >
        {label}
      </button>
    );
  };

  const Chip = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
    <button
      onClick={onClick}
      className={`px-3 h-9 rounded-full border ${
        active ? "bg-accent text-white border-transparent" : "bg-transparent border-foreground/20"
      }`}
    >
      {children}
    </button>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      {/* Top control bar */}
      <div className="glass rounded-xl2 px-3 py-2 flex items-center gap-2 mb-3 relative z-20">
        <div className="flex-1" />
        <div className="glass rounded-full p-1 flex items-center gap-1">
          <Seg id="day" label="Day" />
          <Seg id="week" label="Week" />
          <Seg id="month" label="Month" />
        </div>
        <div className="flex-1" />

        {/* Filters … */}
        <div className="relative z-30">
          <button
            className="h-11 w-11 rounded-full btn-outline grid place-items-center"
            onClick={() => setOpenFilters((v) => !v)}
            aria-label="Filters"
            aria-haspopup="menu"
            aria-expanded={openFilters}
          >
            …
          </button>

          {openFilters && (
            <div
              role="menu"
              className="absolute right-0 mt-2 glass rounded-xl2 p-3 w-[340px] z-[100]"
            >
              <div className="mb-2 font-semibold opacity-90">Filters</div>

              <div className="mb-3">
                <div className="text-sm opacity-80 mb-2">Type</div>
                <div className="flex flex-wrap gap-2">
                  {(["service", "maintenance", "install"] as Kind[]).map((k) => (
                    <Chip
                      key={k}
                      active={kinds.includes(k)}
                      onClick={() =>
                        setKinds((s) =>
                          s.includes(k) ? s.filter((x) => x !== k) : [...s, k]
                        )
                      }
                    >
                      {k[0].toUpperCase() + k.slice(1)}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="mb-3">
                <div className="text-sm opacity-80 mb-2">Technicians</div>
                <div className="flex flex-wrap gap-2">
                  {TECHS.map((t) => (
                    <Chip
                      key={t}
                      active={techs.includes(t)}
                      onClick={() =>
                        setTechs((s) =>
                          s.includes(t) ? s.filter((x) => x !== t) : [...s, t]
                        )
                      }
                    >
                      {t}
                    </Chip>
                  ))}
                </div>
              </div>

              <button className="btn btn-primary w-full" onClick={() => setOpenFilters(false)}>
                Apply
              </button>
            </div>
          )}
        </div>

        {/* Search pinned far right (44px height to match buttons) */}
        <input
          className="site-search ml-2"
          placeholder="Search events, client, address, tech…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {/* Calendar */}
      <div className="glass rounded-xl2 p-4 relative z-10">
        <FullCalendar
          ref={calRef as any}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
          initialView={view}
          headerToolbar={{
            left: "prev,next",
            center: "title",
            right: ""
          }}
          height="auto"
          contentHeight="auto"
          events={filtered as any}
          selectable
          selectMirror
          select={(sel: DateSelectArg) => addQuick(sel)}
          eventClick={(e: EventClickArg) => onClick(e)}
          datesSet={(arg) => setView(arg.view.type as any)}
          slotMinTime="07:00:00"
          slotMaxTime="18:00:00"
          dayHeaderFormat={{ weekday: 'short' }}
          views={{
            timeGridWeek: {
              dayHeaderFormat: { weekday: 'short', month: 'numeric', day: 'numeric' }
            },
            timeGridDay: {
              dayHeaderFormat: { weekday: 'long', month: 'long', day: 'numeric' }
            }
          }}
        />
      </div>
    </div>
  );
}
