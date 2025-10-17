"use client";

/**
 * Dunning Status Badge Component
 * Visual indicator of customer's dunning level and payment status
 */

import React from 'react';

export type DunningLevel = 1 | 2 | 3 | 4 | null;

interface DunningStatusBadgeProps {
  level: DunningLevel;
  className?: string;
  showDescription?: boolean;
}

export default function DunningStatusBadge({
  level,
  className = '',
  showDescription = false,
}: DunningStatusBadgeProps) {
  if (level === null) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 ${className}`}
      >
        <svg
          className="h-3.5 w-3.5"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
            clipRule="evenodd"
          />
        </svg>
        Current
      </span>
    );
  }

  const config = {
    1: {
      label: 'Level 1',
      description: 'Friendly Reminder',
      icon: '💳',
      bgColor: 'bg-blue-100',
      textColor: 'text-blue-800',
      borderColor: 'border-blue-200',
    },
    2: {
      label: 'Level 2',
      description: 'Warning',
      icon: '⚠️',
      bgColor: 'bg-yellow-100',
      textColor: 'text-yellow-800',
      borderColor: 'border-yellow-200',
    },
    3: {
      label: 'Level 3',
      description: 'Final Notice',
      icon: '🚨',
      bgColor: 'bg-orange-100',
      textColor: 'text-orange-800',
      borderColor: 'border-orange-200',
    },
    4: {
      label: 'Level 4',
      description: 'Service Suspended',
      icon: '🚫',
      bgColor: 'bg-red-100',
      textColor: 'text-red-800',
      borderColor: 'border-red-200',
    },
  }[level];

  if (!config) return null;

  if (showDescription) {
    return (
      <div
        className={`inline-flex flex-col p-3 rounded-lg border-2 ${config.borderColor} ${config.bgColor} ${className}`}
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="text-lg">{config.icon}</span>
          <span className={`text-sm font-bold ${config.textColor}`}>
            {config.label}
          </span>
        </div>
        <p className={`text-xs font-medium ${config.textColor}`}>
          {config.description}
        </p>
      </div>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${config.bgColor} ${config.textColor} ${className}`}
    >
      <span>{config.icon}</span>
      <span>{config.label}: {config.description}</span>
    </span>
  );
}
