"use client";

import React from 'react';

export type StatusType =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "emergency";

interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  showDot?: boolean;
  className?: string;
}

/**
 * StatusBadge Component
 *
 * A styled badge for displaying work order or booking statuses
 * with automatic color coding and optional status indicator dot.
 *
 * @example
 * <StatusBadge status="scheduled" />
 * <StatusBadge status="emergency" showDot />
 * <StatusBadge status="completed" label="Done" />
 */
const StatusBadge = React.memo(function StatusBadge({
  status,
  label,
  showDot = true,
  className = ""
}: StatusBadgeProps) {
  const statusLabels: Record<StatusType, string> = {
    scheduled: "Scheduled",
    in_progress: "In Progress",
    completed: "Completed",
    cancelled: "Cancelled",
    emergency: "Emergency"
  };

  const displayLabel = label || statusLabels[status];

  return (
    <span className={`status-badge status-${status} ${className}`}>
      {showDot && (
        <span className="w-2 h-2 rounded-full bg-current opacity-75" />
      )}
      {displayLabel}
    </span>
  );
});

export default StatusBadge;
