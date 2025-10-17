"use client";

import React, { ReactNode } from "react";

export type InfoCardColor = "blue" | "orange" | "green" | "purple";

interface InfoCardProps {
  icon: ReactNode;
  value: string | number;
  label: string;
  color?: InfoCardColor;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  className?: string;
  onClick?: () => void;
}

/**
 * InfoCard Component
 *
 * A glass-morphism card for displaying statistics and key metrics
 * with an icon, value, label, and optional trend indicator.
 *
 * @example
 * <InfoCard
 *   icon={<CalendarIcon />}
 *   value="12"
 *   label="Today's Appointments"
 *   color="blue"
 *   trend={{ value: "+12%", isPositive: true }}
 * />
 */
const InfoCard = React.memo(function InfoCard({
  icon,
  value,
  label,
  color = "blue",
  trend,
  className = "",
  onClick
}: InfoCardProps) {
  const cardClass = onClick ? "info-card cursor-pointer" : "info-card";

  return (
    <div className={`${cardClass} ${className}`} onClick={onClick}>
      <div className={`info-card-icon ${color}`}>
        {icon}
      </div>
      <div className="flex-1">
        <div className="flex items-baseline gap-2">
          <div className="text-2xl font-bold text-foreground">{value}</div>
          {trend && (
            <span
              className={`text-xs font-medium ${
                trend.isPositive ? "text-green-400" : "text-red-400"
              }`}
            >
              {trend.value}
            </span>
          )}
        </div>
        <div className="text-sm text-white/60 mt-0.5">{label}</div>
      </div>
    </div>
  );
});

export default InfoCard;
