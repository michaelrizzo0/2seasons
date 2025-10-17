"use client";

import React, { ReactNode, useCallback } from "react";

interface ActionCardProps {
  icon?: ReactNode;
  title: string;
  description: string;
  onClick: () => void;
  badge?: ReactNode;
  className?: string;
}

/**
 * ActionCard Component
 *
 * A clickable glass card for actions or navigation items.
 * Features hover animations and optional icon/badge.
 *
 * @example
 * <ActionCard
 *   icon={<CalendarIcon />}
 *   title="Schedule Service"
 *   description="Book a new appointment"
 *   onClick={() => router.push('/schedule')}
 * />
 */
const ActionCard = React.memo(function ActionCard({
  icon,
  title,
  description,
  onClick,
  badge,
  className = ""
}: ActionCardProps) {
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  }, [onClick]);

  return (
    <div
      className={`action-card ${className}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className="flex items-start gap-4">
        {icon && (
          <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-accent flex-shrink-0">
            {icon}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-semibold text-foreground truncate">
              {title}
            </h3>
            {badge && <div className="flex-shrink-0">{badge}</div>}
          </div>
          <p className="text-white/70 text-sm">{description}</p>
        </div>
        <svg
          className="w-5 h-5 text-white/40 flex-shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </div>
    </div>
  );
});

export default ActionCard;
