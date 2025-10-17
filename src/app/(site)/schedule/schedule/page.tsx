"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useBooking } from "@/contexts/BookingContext";

/** Util: midnight for a date */
function atMidnight(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

type TimeSlot = "morning" | "afternoon" | "evening";

export default function SchedulePage() {
  const router = useRouter();
  const { formData, updateFormData } = useBooking();

  const today = atMidnight(new Date());
  const maxDay = atMidnight(addDays(today, 27)); // 4 weeks rolling window
  const [cursorMonth, setCursorMonth] = useState(atMidnight(today));
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<TimeSlot | null>(null);
  const [isEmergency, setIsEmergency] = useState(formData.isEmergency || false);

  /** derived: current + next month only */
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);

  /** Build calendar grid (6 rows) for the cursor month */
  const grid = useMemo(() => {
    const first = new Date(cursorMonth.getFullYear(), cursorMonth.getMonth(), 1);
    const start = new Date(first);
    // Start on Sunday
    start.setDate(1 - start.getDay());
    return Array.from({ length: 42 }).map((_, i) => addDays(start, i));
  }, [cursorMonth]);

  /** can user click a day? obeys 4-week window */
  function dayEnabled(d: Date) {
    const m0 = atMidnight(d) >= today;
    const m1 = atMidnight(d) <= maxDay;
    return m0 && m1;
  }

  /** navigate month, but clamp to current/next only */
  function prevMonth() {
    const prev = new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() - 1, 1);
    if (prev < thisMonth) return;
    setCursorMonth(prev);
  }
  function nextMonthFn() {
    const next = new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() + 1, 1);
    if (next > nextMonth) return;
    setCursorMonth(next);
  }

  /** selecting a day */
  function selectDay(d: Date) {
    if (!dayEnabled(d)) return;
    setSelectedDay(d);
    setSelectedTimeSlot(null); // Reset time slot when day changes
    if (d.getMonth() !== cursorMonth.getMonth()) {
      setCursorMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    }
  }

  function handleContinue() {
    if (!selectedDay || !selectedTimeSlot) {
      alert("Please select a date and time slot");
      return;
    }

    // Store selected date and time
    const scheduledDate = selectedDay.toISOString().split("T")[0];

    updateFormData({
      scheduledDate,
      timeSlot: selectedTimeSlot,
      isEmergency,
    });

    router.push("/schedule/confirm");
  }

  const monthLabel = cursorMonth.toLocaleString(undefined, {
    month: "long",
    year: "numeric",
  });

  const timeSlots: { id: TimeSlot; label: string; time: string }[] = [
    { id: "morning", label: "Morning", time: "8:00 AM - 12:00 PM" },
    { id: "afternoon", label: "Afternoon", time: "12:00 PM - 5:00 PM" },
    { id: "evening", label: "Evening", time: "5:00 PM - 7:00 PM" },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress indicator */}
      <div className="glass rounded-xl2 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-accent">Step 5 of 6</span>
          <span className="text-white/70">Schedule Appointment</span>
        </div>
        <div className="mt-2 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-accent rounded-full" style={{ width: "83.33%" }} />
        </div>
      </div>

      {/* Header */}
      <div className="glass rounded-xl2 p-6">
        <h1 className="text-2xl md:text-3xl font-semibold">When works best for you?</h1>
        <p className="mt-2 text-white/70">
          Select a date and preferred time window. We&apos;ll confirm your exact appointment time.
        </p>
      </div>

      {/* Emergency toggle */}
      <div className="glass rounded-xl2 p-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={isEmergency}
            onChange={(e) => setIsEmergency(e.target.checked)}
            className="mt-1 w-5 h-5 rounded border-white/20 bg-white/10 text-accent focus:ring-accent focus:ring-offset-0"
          />
          <div className="flex-1">
            <div className="font-semibold">Emergency Service</div>
            <div className="text-sm text-white/70">
              Need immediate assistance? We&apos;ll prioritize your appointment (no extra charge for emergencies).
            </div>
          </div>
        </label>
      </div>

      {/* Calendar */}
      <div className="glass rounded-xl2 p-6">
        <div className="flex items-center justify-between mb-6">
          <button onClick={prevMonth} className="btn btn-outline px-4">
            ‹
          </button>
          <div className="text-xl font-semibold">{monthLabel}</div>
          <button onClick={nextMonthFn} className="btn btn-outline px-4">
            ›
          </button>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
            <div key={d} className="text-center text-white/70 text-sm font-medium mb-2">
              {d}
            </div>
          ))}

          {grid.map((d) => {
            const inCursorMonth = d.getMonth() === cursorMonth.getMonth();
            const isPast = atMidnight(d) < today;
            const beyondWindow = atMidnight(d) > maxDay;
            const disabled = !inCursorMonth || isPast || beyondWindow || !dayEnabled(d);
            const selected = selectedDay && isSameDay(selectedDay, d);

            return (
              <button
                key={d.toISOString()}
                onClick={() => selectDay(d)}
                disabled={disabled}
                className={`h-12 rounded-xl border-2 transition-all ${
                  disabled
                    ? "opacity-30 cursor-not-allowed border-transparent"
                    : selected
                    ? "border-accent bg-accent/20"
                    : "border-white/10 hover:border-white/30 hover:bg-white/5"
                }`}
              >
                <div className={`${!inCursorMonth ? "opacity-40" : ""}`}>
                  {d.getDate()}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Time slots */}
      {selectedDay && (
        <div className="glass rounded-xl2 p-6 space-y-4 animate-in fade-in-50">
          <div className="text-lg font-semibold">
            {selectedDay.toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </div>

          <div className="space-y-3">
            <p className="text-sm text-white/70">Select your preferred time window:</p>
            {timeSlots.map((slot) => (
              <button
                key={slot.id}
                onClick={() => setSelectedTimeSlot(slot.id)}
                className={`w-full p-4 rounded-xl border-2 transition text-left ${
                  selectedTimeSlot === slot.id
                    ? "border-accent bg-accent/10"
                    : "border-white/10 hover:border-white/30"
                }`}
              >
                <div className="font-semibold">{slot.label}</div>
                <div className="text-sm text-white/70 mt-1">{slot.time}</div>
              </button>
            ))}
          </div>

          <p className="text-xs text-white/60 mt-4">
            Times shown in {Intl.DateTimeFormat().resolvedOptions().timeZone}. We&apos;ll contact
            you to confirm the exact time within your selected window.
          </p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between gap-4">
        <Link href="/schedule/address" className="btn btn-outline btn-md">
          Back
        </Link>
        <button
          onClick={handleContinue}
          disabled={!selectedDay || !selectedTimeSlot}
          className="btn btn-primary btn-md"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
