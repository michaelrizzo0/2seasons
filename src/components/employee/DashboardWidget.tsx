"use client";

import { ReactNode } from "react";

interface DashboardWidgetProps {
  title: string;
  icon?: string;
  children: ReactNode;
  className?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export default function DashboardWidget({
  title,
  icon,
  children,
  className = "",
  action,
}: DashboardWidgetProps) {
  return (
    <div className={`glass rounded-xl2 p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          {icon && <span>{icon}</span>}
          {title}
        </h2>
        {action && (
          <button
            onClick={action.onClick}
            className="text-sm text-blue-400 hover:text-blue-300 transition"
          >
            {action.label}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: "blue" | "green" | "yellow" | "red" | "purple";
}

export function StatCard({
  label,
  value,
  icon,
  trend,
  color = "blue",
}: StatCardProps) {
  const colorClasses = {
    blue: "from-blue-500 to-blue-600",
    green: "from-green-500 to-green-600",
    yellow: "from-yellow-500 to-yellow-600",
    red: "from-red-500 to-red-600",
    purple: "from-purple-500 to-purple-600",
  };

  return (
    <div className="glass rounded-xl2 p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-white/60 text-sm mb-2">{label}</p>
          <p className="text-3xl font-bold">{value}</p>
          {trend && (
            <div
              className={`flex items-center gap-1 mt-2 text-sm ${
                trend.isPositive ? "text-green-400" : "text-red-400"
              }`}
            >
              {trend.isPositive ? "↑" : "↓"}
              <span>{Math.abs(trend.value)}%</span>
              <span className="text-white/40 ml-1">vs last period</span>
            </div>
          )}
        </div>
        <div
          className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorClasses[color]} flex items-center justify-center text-2xl`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

interface ActivityItemProps {
  icon: string;
  title: string;
  subtitle: string;
  time: string;
  onClick?: () => void;
}

export function ActivityItem({
  icon,
  title,
  subtitle,
  time,
  onClick,
}: ActivityItemProps) {
  const Component = onClick ? "button" : "div";

  return (
    <Component
      onClick={onClick}
      className={`flex items-start gap-3 p-3 rounded-xl transition ${
        onClick ? "hover:bg-white/5 cursor-pointer" : ""
      }`}
    >
      <div className="text-2xl">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm">{title}</p>
        <p className="text-sm text-white/60 truncate">{subtitle}</p>
      </div>
      <span className="text-xs text-white/40 whitespace-nowrap">{time}</span>
    </Component>
  );
}
