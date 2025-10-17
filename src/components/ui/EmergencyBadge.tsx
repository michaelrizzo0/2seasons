/**
 * Emergency Badge Component
 * Consistent emergency/urgent indicators across all modules
 * Issue #3 - Critical Priority
 */

import React from 'react';

export interface EmergencyBadgeProps {
  isEmergency: boolean;
  variant?: 'badge' | 'banner' | 'inline' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showPulse?: boolean;
}

export const EmergencyBadge = React.memo(function EmergencyBadge({
  isEmergency,
  variant = 'badge',
  size = 'md',
  className = '',
  showPulse = true,
}: EmergencyBadgeProps) {
  if (!isEmergency) return null;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5',
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  // Badge variant - small inline badge
  if (variant === 'badge') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold rounded-full
          bg-red-100 dark:bg-red-900/30
          text-red-700 dark:text-red-400
          border-2 border-red-500 dark:border-red-600
          ${sizeClasses[size]}
          ${showPulse ? 'animate-pulse' : ''}
          ${className}`}
        role="status"
        aria-label="Emergency service request"
      >
        <svg
          className={iconSizes[size]}
          fill="currentColor"
          viewBox="0 0 20 20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fillRule="evenodd"
            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
            clipRule="evenodd"
          />
        </svg>
        EMERGENCY
      </span>
    );
  }

  // Banner variant - full-width alert banner
  if (variant === 'banner') {
    return (
      <div
        className={`flex items-center gap-3 p-4 rounded-lg
          bg-red-50 dark:bg-red-900/20
          border-l-4 border-red-600 dark:border-red-500
          ${showPulse ? 'animate-pulse' : ''}
          ${className}`}
        role="alert"
        aria-live="assertive"
      >
        <svg
          className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
            clipRule="evenodd"
          />
        </svg>
        <div className="flex-1">
          <p className="font-bold text-red-800 dark:text-red-300">
            EMERGENCY SERVICE REQUEST
          </p>
          <p className="text-sm text-red-700 dark:text-red-400 mt-1">
            This requires immediate attention and priority scheduling
          </p>
        </div>
      </div>
    );
  }

  // Inline variant - text with icon
  if (variant === 'inline') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 font-semibold
          ${showPulse ? 'animate-pulse' : ''}
          ${className}`}
        role="status"
      >
        <svg className={iconSizes[size]} fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
            clipRule="evenodd"
          />
        </svg>
        Emergency
      </span>
    );
  }

  // Icon variant - icon only
  if (variant === 'icon') {
    return (
      <svg
        className={`text-red-600 dark:text-red-400 ${iconSizes[size]} ${
          showPulse ? 'animate-pulse' : ''
        } ${className}`}
        fill="currentColor"
        viewBox="0 0 20 20"
        role="img"
        aria-label="Emergency"
      >
        <path
          fillRule="evenodd"
          d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  return null;
});

/**
 * Priority Badge - for high/medium/low priority (non-emergency)
 */
export interface PriorityBadgeProps {
  priority: 'high' | 'medium' | 'low';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const PriorityBadge = React.memo(function PriorityBadge({
  priority,
  size = 'md',
  className = '',
}: PriorityBadgeProps) {
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5',
  };

  const priorityConfig = {
    high: {
      bg: 'bg-orange-100 dark:bg-orange-900/30',
      text: 'text-orange-700 dark:text-orange-400',
      border: 'border-orange-300 dark:border-orange-700',
      label: 'High Priority',
    },
    medium: {
      bg: 'bg-yellow-100 dark:bg-yellow-900/30',
      text: 'text-yellow-700 dark:text-yellow-400',
      border: 'border-yellow-300 dark:border-yellow-700',
      label: 'Medium Priority',
    },
    low: {
      bg: 'bg-gray-100 dark:bg-gray-800',
      text: 'text-gray-700 dark:text-gray-400',
      border: 'border-gray-300 dark:border-gray-700',
      label: 'Low Priority',
    },
  };

  const config = priorityConfig[priority];

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full border
        ${config.bg} ${config.text} ${config.border}
        ${sizeClasses[size]}
        ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.text.replace('text-', 'bg-')}`} />
      {config.label}
    </span>
  );
});
