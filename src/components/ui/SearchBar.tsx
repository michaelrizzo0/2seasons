/**
 * Standardized Search Bar Component
 * Issue #10 - High Priority
 * Consistent search bar styling across global search, page search, and table filters
 */

"use client";

import React, { useState, useRef, useEffect } from 'react';

export type SearchVariant = 'global' | 'page' | 'table';
export type SearchSize = 'sm' | 'md' | 'lg';

export interface SearchBarProps {
  variant?: SearchVariant;
  size?: SearchSize;
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  isLoading?: boolean;
  showShortcut?: boolean;
  shortcutKey?: string;
  autoFocus?: boolean;
  debounceMs?: number;
  className?: string;
}

/**
 * Search Bar Patterns:
 *
 * 1. Global Search (⌘K):
 *    - Command palette style
 *    - Full-screen overlay
 *    - Keyboard shortcut trigger
 *    - Category-based results
 *
 * 2. Page-level Search:
 *    - Header or sidebar placement
 *    - Instant results dropdown
 *    - Clear button when has value
 *    - Loading spinner
 *
 * 3. Table Quick Filter:
 *    - Compact size
 *    - Inline with table header
 *    - Filters visible rows
 *    - Icon placement: left
 */

const sizeStyles: Record<SearchSize, string> = {
  sm: 'h-8 px-3 text-sm', // Table filters
  md: 'h-10 px-4 text-base', // Page search
  lg: 'h-12 px-5 text-lg', // Global search
};

const iconSizes: Record<SearchSize, string> = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

export function SearchBar({
  variant = 'page',
  size = 'md',
  placeholder = 'Search...',
  value: controlledValue,
  onChange,
  onSearch,
  isLoading = false,
  showShortcut = false,
  shortcutKey = '⌘K',
  autoFocus = false,
  debounceMs = 300,
  className = '',
}: SearchBarProps) {
  const [internalValue, setInternalValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | undefined>(undefined);

  const value = controlledValue !== undefined ? controlledValue : internalValue;

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;

    if (controlledValue === undefined) {
      setInternalValue(newValue);
    }

    if (onChange) {
      onChange(newValue);
    }

    // Debounced search
    if (onSearch) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        onSearch(newValue);
      }, debounceMs);
    }
  };

  const handleClear = () => {
    const newValue = '';

    if (controlledValue === undefined) {
      setInternalValue(newValue);
    }

    if (onChange) {
      onChange(newValue);
    }

    if (onSearch) {
      onSearch(newValue);
    }

    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(value);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`relative ${className}`}>
      <div className="relative">
        {/* Search Icon */}
        <div className={`absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none`}>
          {isLoading ? (
            <svg
              className={`${iconSizes[size]} animate-spin`}
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          ) : (
            <svg
              className={iconSizes[size]}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          )}
        </div>

        {/* Input */}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={handleChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className={`
            w-full
            ${sizeStyles[size]}
            ${size === 'sm' ? 'pl-9 pr-8' : size === 'md' ? 'pl-11 pr-10' : 'pl-13 pr-12'}
            bg-white dark:bg-gray-800
            border border-gray-300 dark:border-gray-600
            rounded-lg
            text-gray-900 dark:text-white
            placeholder:text-gray-400 dark:placeholder:text-gray-500
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            transition-all duration-200
          `.trim().replace(/\s+/g, ' ')}
          aria-label="Search"
        />

        {/* Right Side Actions */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {/* Clear Button */}
          {value && (
            <button
              type="button"
              onClick={handleClear}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              aria-label="Clear search"
            >
              <svg className={iconSizes[size]} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}

          {/* Keyboard Shortcut Badge */}
          {showShortcut && !value && !isFocused && (
            <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded">
              {shortcutKey}
            </kbd>
          )}
        </div>
      </div>
    </form>
  );
}

/**
 * Search Results Dropdown
 * Used with page-level search for instant results
 */
export interface SearchResult {
  id: string;
  title: string;
  description?: string;
  category?: string;
  icon?: React.ReactNode;
  onClick: () => void;
}

export interface SearchResultsDropdownProps {
  results: SearchResult[];
  isLoading?: boolean;
  emptyMessage?: string;
  groupByCategory?: boolean;
  className?: string;
}

export function SearchResultsDropdown({
  results,
  isLoading = false,
  emptyMessage = 'No results found',
  groupByCategory = false,
  className = '',
}: SearchResultsDropdownProps) {
  if (!isLoading && results.length === 0) {
    return (
      <div className={`absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-50 ${className}`}>
        <div className="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
          {emptyMessage}
        </div>
      </div>
    );
  }

  // Group results by category if needed
  const groupedResults = groupByCategory
    ? results.reduce((acc, result) => {
        const category = result.category || 'Other';
        if (!acc[category]) acc[category] = [];
        acc[category].push(result);
        return acc;
      }, {} as Record<string, SearchResult[]>)
    : { All: results };

  return (
    <div className={`absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-96 overflow-y-auto z-50 ${className}`}>
      {isLoading ? (
        <div className="p-4 text-center">
          <svg
            className="animate-spin h-6 w-6 text-gray-400 mx-auto"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Searching...</p>
        </div>
      ) : (
        <div>
          {Object.entries(groupedResults).map(([category, categoryResults]) => (
            <div key={category}>
              {groupByCategory && (
                <div className="px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                  {category}
                </div>
              )}
              {categoryResults.map((result) => (
                <button
                  key={result.id}
                  onClick={result.onClick}
                  className="w-full flex items-start gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                >
                  {result.icon && (
                    <div className="flex-shrink-0 mt-0.5 text-gray-400 dark:text-gray-500">
                      {result.icon}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {result.title}
                    </div>
                    {result.description && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {result.description}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
