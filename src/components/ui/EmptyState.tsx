"use client";

import React, { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode | string;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

/**
 * EmptyState Component
 *
 * A centered empty state display for when there's no data to show.
 * Supports custom icons (emoji or React components), title, description, and action button.
 *
 * @example
 * <EmptyState
 *   icon="🔧"
 *   title="No work orders found"
 *   description="Get started by creating your first work order"
 *   action={{ label: "Create Work Order", onClick: () => {} }}
 * />
 */
const EmptyState = React.memo(function EmptyState({
  icon,
  title,
  description,
  action,
  className = ""
}: EmptyStateProps) {
  return (
    <div className={`empty-state ${className}`}>
      {icon && (
        <div className="empty-state-icon">
          {typeof icon === "string" ? icon : icon}
        </div>
      )}
      <h3 className="empty-state-title">{title}</h3>
      {description && (
        <p className="empty-state-description">{description}</p>
      )}
      {action && (
        <button
          onClick={action.onClick}
          className="btn btn-primary mt-2"
        >
          {action.label}
        </button>
      )}
    </div>
  );
});

export default EmptyState;
