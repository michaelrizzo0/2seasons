'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { logger } from '@/lib/logger';
import {
  MagnifyingGlassIcon,
  UserIcon,
  CalendarIcon,
  DocumentTextIcon,
  CreditCardIcon,
  WrenchScrewdriverIcon,
  UsersIcon,
  MapPinIcon,
  TagIcon,
  Cog6ToothIcon,
} from '@heroicons/react/24/outline';

interface CommandItem {
  id: string;
  title: string;
  description?: string;
  icon: React.ComponentType<{ className?: string }>;
  category: 'navigation' | 'customers' | 'bookings' | 'invoices' | 'employees' | 'settings';
  action: () => void;
  keywords?: string[];
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  // Static navigation commands
  const staticCommands: CommandItem[] = useMemo(() => [
    {
      id: 'nav-dashboard',
      title: 'Dashboard',
      description: 'Go to dashboard',
      icon: Cog6ToothIcon,
      category: 'navigation',
      action: () => {
        router.push('/employee/dashboard');
        onClose();
      },
      keywords: ['home', 'main'],
    },
    {
      id: 'nav-calendar',
      title: 'Calendar',
      description: 'View calendar',
      icon: CalendarIcon,
      category: 'navigation',
      action: () => {
        router.push('/employee/calendar');
        onClose();
      },
      keywords: ['schedule', 'bookings', 'appointments'],
    },
    {
      id: 'nav-customers',
      title: 'Customers',
      description: 'View all customers',
      icon: UsersIcon,
      category: 'navigation',
      action: () => {
        router.push('/employee/customers');
        onClose();
      },
      keywords: ['clients', 'users'],
    },
    {
      id: 'nav-bookings',
      title: 'Bookings',
      description: 'View all bookings',
      icon: CalendarIcon,
      category: 'navigation',
      action: () => {
        router.push('/employee/bookings');
        onClose();
      },
      keywords: ['appointments', 'jobs', 'schedule'],
    },
    {
      id: 'nav-invoices',
      title: 'Invoices',
      description: 'View all invoices',
      icon: DocumentTextIcon,
      category: 'navigation',
      action: () => {
        router.push('/employee/invoices');
        onClose();
      },
      keywords: ['billing', 'payments'],
    },
    {
      id: 'nav-employees',
      title: 'Employees',
      description: 'Manage employees',
      icon: UsersIcon,
      category: 'navigation',
      action: () => {
        router.push('/employee/employees');
        onClose();
      },
      keywords: ['staff', 'team', 'technicians'],
    },
    {
      id: 'nav-service-areas',
      title: 'Service Areas',
      description: 'Manage service areas',
      icon: MapPinIcon,
      category: 'navigation',
      action: () => {
        router.push('/employee/service-areas');
        onClose();
      },
      keywords: ['locations', 'zones', 'map'],
    },
    {
      id: 'nav-settings',
      title: 'Settings',
      description: 'App settings',
      icon: Cog6ToothIcon,
      category: 'navigation',
      action: () => {
        router.push('/employee/settings');
        onClose();
      },
      keywords: ['config', 'preferences'],
    },
    {
      id: 'nav-discounts',
      title: 'Discount Codes',
      description: 'Manage discount codes',
      icon: TagIcon,
      category: 'navigation',
      action: () => {
        router.push('/employee/settings/discounts');
        onClose();
      },
      keywords: ['coupons', 'promo', 'codes'],
    },
  ], [router, onClose]);

  // Search database when query changes
  useEffect(() => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }

    const searchDebounce = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/employee/search?q=${encodeURIComponent(query)}`);
        if (response.ok) {
          const data = await response.json();
          setSearchResults(data.results || []);
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Search error');
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(searchDebounce);
  }, [query]);

  // Filter static commands based on query
  const filteredCommands = useMemo(() => {
    if (!query) return staticCommands;

    const lowerQuery = query.toLowerCase();
    return staticCommands.filter(
      (cmd) =>
        cmd.title.toLowerCase().includes(lowerQuery) ||
        cmd.description?.toLowerCase().includes(lowerQuery) ||
        cmd.keywords?.some((kw) => kw.toLowerCase().includes(lowerQuery))
    );
  }, [query, staticCommands]);

  // Convert search results to command items
  const searchCommands: CommandItem[] = useMemo(() => {
    return searchResults.map((result) => {
      let icon = UserIcon;
      let category: CommandItem['category'] = 'customers';
      let action = () => {};

      switch (result.type) {
        case 'customer':
          icon = UserIcon;
          category = 'customers';
          action = () => {
            router.push(`/employee/customers/${result.id}`);
            onClose();
          };
          break;
        case 'booking':
          icon = CalendarIcon;
          category = 'bookings';
          action = () => {
            router.push(`/employee/bookings/${result.id}`);
            onClose();
          };
          break;
        case 'invoice':
          icon = DocumentTextIcon;
          category = 'invoices';
          action = () => {
            router.push(`/employee/invoices/${result.id}`);
            onClose();
          };
          break;
        case 'employee':
          icon = UsersIcon;
          category = 'employees';
          action = () => {
            router.push(`/employee/employees/${result.id}`);
            onClose();
          };
          break;
      }

      return {
        id: result.id,
        title: result.title,
        description: result.description,
        icon,
        category,
        action,
      };
    });
  }, [searchResults, router, onClose]);

  // Combine all commands
  const allCommands = useMemo(() => {
    return [...filteredCommands, ...searchCommands];
  }, [filteredCommands, searchCommands]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((i) => (i + 1) % allCommands.length);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((i) => (i - 1 + allCommands.length) % allCommands.length);
          break;
        case 'Enter':
          e.preventDefault();
          if (allCommands[selectedIndex]) {
            allCommands[selectedIndex].action();
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, allCommands, onClose]);

  // Reset state when closed
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setSearchResults([]);
    }
  }, [isOpen]);

  // Scroll selected item into view
  useEffect(() => {
    const element = document.getElementById(`command-${selectedIndex}`);
    element?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />

      {/* Command Palette */}
      <div
        className="relative w-full max-w-2xl bg-white rounded-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200">
          <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for customers, bookings, invoices, or navigate..."
            className="flex-1 text-base outline-none bg-transparent placeholder-gray-400"
            autoFocus
          />
          <kbd className="hidden sm:inline-block px-2 py-1 text-xs font-semibold text-gray-600 bg-gray-100 border border-gray-200 rounded">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto">
          {searching && (
            <div className="px-4 py-8 text-center text-gray-500">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
              <p className="mt-2">Searching...</p>
            </div>
          )}

          {!searching && allCommands.length === 0 && (
            <div className="px-4 py-8 text-center text-gray-500">
              {query ? `No results found for "${query}"` : 'Start typing to search...'}
            </div>
          )}

          {!searching && allCommands.length > 0 && (
            <div className="py-2">
              {allCommands.map((command, index) => {
                const Icon = command.icon;
                return (
                  <button
                    key={command.id}
                    id={`command-${index}`}
                    onClick={command.action}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                      index === selectedIndex
                        ? 'bg-blue-50 text-blue-900'
                        : 'hover:bg-gray-50 text-gray-900'
                    }`}
                  >
                    <div
                      className={`flex items-center justify-center h-10 w-10 rounded-lg ${
                        index === selectedIndex ? 'bg-blue-100' : 'bg-gray-100'
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${
                          index === selectedIndex ? 'text-blue-600' : 'text-gray-600'
                        }`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{command.title}</div>
                      {command.description && (
                        <div className="text-sm text-gray-500 truncate">
                          {command.description}
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 uppercase">
                      {command.category}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-200 bg-gray-50 flex items-center gap-4 text-xs text-gray-600">
          <div className="flex items-center gap-1">
            <kbd className="px-2 py-1 font-semibold bg-white border border-gray-200 rounded">
              ↑↓
            </kbd>
            <span>Navigate</span>
          </div>
          <div className="flex items-center gap-1">
            <kbd className="px-2 py-1 font-semibold bg-white border border-gray-200 rounded">
              ↵
            </kbd>
            <span>Select</span>
          </div>
          <div className="flex items-center gap-1">
            <kbd className="px-2 py-1 font-semibold bg-white border border-gray-200 rounded">
              ESC
            </kbd>
            <span>Close</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Hook to use command palette
export function useCommandPalette() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
  };
}
