"use client";

import { useState, useEffect } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface TimeEntry {
  id: string;
  clock_in: string;
  clock_out?: string;
  break_duration_minutes?: number;
  hours_worked?: number;
  status: "pending" | "approved" | "rejected";
  notes?: string;
}

export default function TimeClockPage() {
  const { employee } = useEmployeeAuth();
  const { showToast } = useToast();

  const [currentEntry, setCurrentEntry] = useState<TimeEntry | null>(null);
  const [recentEntries, setRecentEntries] = useState<TimeEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadTimeEntries();
  }, []);

  async function loadTimeEntries() {
    try {
      const response = await fetch("/api/employee/time-entries");
      if (response.ok) {
        const data = await response.json();
        setRecentEntries(data.entries);

        // Check if currently clocked in
        const activeEntry = data.entries.find((entry: TimeEntry) => !entry.clock_out);
        if (activeEntry) {
          setCurrentEntry(activeEntry);
          setIsClockedIn(true);
        }
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load time entries');
      showToast("Failed to load time entries", "error");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleClockIn() {
    try {
      const response = await fetch("/api/employee/time-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clock_in" }),
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentEntry(data.entry);
        setIsClockedIn(true);
        showToast("Clocked in successfully", "success");
        loadTimeEntries();
      } else {
        throw new Error("Failed to clock in");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to clock in');
      showToast("Failed to clock in", "error");
    }
  }

  async function handleClockOut() {
    if (!currentEntry) return;

    try {
      const response = await fetch(`/api/employee/time-entries/${currentEntry.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clock_out" }),
      });

      if (response.ok) {
        setCurrentEntry(null);
        setIsClockedIn(false);
        showToast("Clocked out successfully", "success");
        loadTimeEntries();
      } else {
        throw new Error("Failed to clock out");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to clock out');
      showToast("Failed to clock out", "error");
    }
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const calculateElapsedTime = () => {
    if (!currentEntry) return "0:00:00";

    const clockIn = new Date(currentEntry.clock_in);
    const now = new Date();
    const diff = now.getTime() - clockIn.getTime();

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: "bg-yellow-500/20 text-yellow-300",
      approved: "bg-green-500/20 text-green-300",
      rejected: "bg-red-500/20 text-red-300",
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${styles[status as keyof typeof styles]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Time Clock</h1>
          <p className="text-white/60 mt-1">Track your work hours</p>
        </div>
        <div className="text-right">
          <div className="text-sm text-white/60">Current Time</div>
          <div className="text-2xl font-mono font-bold">{formatTime(currentTime)}</div>
        </div>
      </div>

      {/* Clock In/Out Card */}
      <div className="glass rounded-xl2 p-8 text-center">
        {isClockedIn ? (
          <div className="space-y-6">
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-green-500/20 text-green-400 mb-4">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <div>
              <h2 className="text-2xl font-semibold mb-2">You're Clocked In</h2>
              <p className="text-white/60">
                Started at {currentEntry && formatDateTime(currentEntry.clock_in)}
              </p>
            </div>

            <div className="py-6">
              <div className="text-sm text-white/60 mb-2">Time Elapsed</div>
              <div className="text-5xl font-mono font-bold text-green-400">
                {calculateElapsedTime()}
              </div>
            </div>

            <button onClick={handleClockOut} className="btn btn-primary btn-lg">
              Clock Out
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-blue-500/20 text-blue-400 mb-4">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>

            <div>
              <h2 className="text-2xl font-semibold mb-2">Ready to Start?</h2>
              <p className="text-white/60">Click below to clock in and start your shift</p>
            </div>

            <button onClick={handleClockIn} className="btn btn-primary btn-lg">
              Clock In
            </button>
          </div>
        )}
      </div>

      {/* Recent Time Entries */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-xl font-semibold mb-4">Recent Time Entries</h2>

        {recentEntries.length === 0 ? (
          <div className="text-center py-8 text-white/40">No time entries yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-white/10">
                <tr className="text-left">
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 font-semibold">Clock In</th>
                  <th className="pb-3 font-semibold">Clock Out</th>
                  <th className="pb-3 font-semibold">Break (min)</th>
                  <th className="pb-3 font-semibold">Hours</th>
                  <th className="pb-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3">{formatDate(entry.clock_in)}</td>
                    <td className="py-3 text-white/70">
                      {new Date(entry.clock_in).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-3 text-white/70">
                      {entry.clock_out
                        ? new Date(entry.clock_out).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "In Progress"}
                    </td>
                    <td className="py-3 text-white/70">
                      {entry.break_duration_minutes || "-"}
                    </td>
                    <td className="py-3 font-medium">
                      {entry.hours_worked ? entry.hours_worked.toFixed(2) : "-"}
                    </td>
                    <td className="py-3">{getStatusBadge(entry.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Weekly Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass rounded-xl2 p-6">
          <div className="text-sm text-white/60 mb-2">This Week</div>
          <div className="text-3xl font-bold">
            {recentEntries
              .filter((e) => {
                const entryDate = new Date(e.clock_in);
                const weekAgo = new Date();
                weekAgo.setDate(weekAgo.getDate() - 7);
                return entryDate >= weekAgo && e.hours_worked;
              })
              .reduce((sum, e) => sum + (e.hours_worked || 0), 0)
              .toFixed(2)}
            h
          </div>
        </div>

        <div className="glass rounded-xl2 p-6">
          <div className="text-sm text-white/60 mb-2">Pending Approval</div>
          <div className="text-3xl font-bold text-yellow-400">
            {recentEntries.filter((e) => e.status === "pending").length}
          </div>
        </div>

        <div className="glass rounded-xl2 p-6">
          <div className="text-sm text-white/60 mb-2">Approved This Week</div>
          <div className="text-3xl font-bold text-green-400">
            {recentEntries
              .filter((e) => {
                const entryDate = new Date(e.clock_in);
                const weekAgo = new Date();
                weekAgo.setDate(weekAgo.getDate() - 7);
                return entryDate >= weekAgo && e.status === "approved";
              })
              .length}
          </div>
        </div>
      </div>
    </div>
  );
}
