"use client";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

export default function TechCalendar({ events }:{events:any[]}) {
  return (
    <div className="glass p-4 rounded-xl2">
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        headerToolbar={{ left:"prev,next today", center:"title", right:"dayGridMonth,timeGridWeek,timeGridDay" }}
        events={events}
        validRange={(now)=>({ start: now, end: new Date(Date.now()+1000*60*60*24*30) })}
      />
    </div>
  );
}