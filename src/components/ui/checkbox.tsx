"use client";

import React, { useState } from 'react';

export interface CheckboxProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
  'aria-label'?: string;
}

export const Checkbox = React.forwardRef<HTMLButtonElement, CheckboxProps>(
  ({ checked: controlledChecked, defaultChecked = false, onCheckedChange, disabled, className = '', ...props }, ref) => {
    const [internalChecked, setInternalChecked] = useState(defaultChecked);
    const checked = controlledChecked !== undefined ? controlledChecked : internalChecked;

    const handleToggle = () => {
      if (disabled) return;

      const newChecked = !checked;
      if (controlledChecked === undefined) {
        setInternalChecked(newChecked);
      }
      onCheckedChange?.(newChecked);
    };

    return (
      <button
        ref={ref}
        type="button"
        role="checkbox"
        aria-checked={checked}
        disabled={disabled}
        onClick={handleToggle}
        className={`h-4 w-4 shrink-0 rounded-sm border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          checked
            ? 'bg-blue-600 border-blue-600 text-white'
            : 'bg-white dark:bg-gray-900'
        } ${className}`}
        {...props}
      >
        {checked && (
          <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 12 12">
            <path d="M10 3L4.5 8.5L2 6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
    );
  }
);

Checkbox.displayName = 'Checkbox';
