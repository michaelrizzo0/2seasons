"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { logger } from '@/lib/logger';

interface Command {
  id: string;
  label: string;
  icon: string;
  action: () => void;
  keywords?: string[];
  category: "navigation" | "action" | "view";
}

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { employee, hasPermission } = useEmployeeAuth();

  // Commands
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  const commands: Command[] = [
    // Navigation
    {
      id: "nav-dashboard",
      label: "Go to Dashboard",
      icon: "🏠",
      action: () => router.push("/employee/dashboard"),
      keywords: ["home", "calendar", "schedule"],
      category: "navigation",
    },
    {
      id: "nav-service",
      label: "Go to Service Dashboard",
      icon: "🔧",
      action: () => router.push("/employee/service-dashboard"),
      keywords: ["service", "appointments", "today"],
      category: "navigation",
    },
    {
      id: "nav-clients",
      label: "Go to Clients",
      icon: "👥",
      action: () => router.push("/employee/clients"),
      keywords: ["customers", "people"],
      category: "navigation",
    },
    {
      id: "nav-equipment",
      label: "Go to Equipment",
      icon: "🛠️",
      action: () => router.push("/employee/equipment"),
      keywords: ["products", "inventory"],
      category: "navigation",
    },
    {
      id: "nav-invoices",
      label: "Go to Invoices",
      icon: "💰",
      action: () => router.push("/employee/invoices"),
      keywords: ["billing", "payments", "money"],
      category: "navigation",
    },
    {
      id: "nav-refunds",
      label: "Go to Refund Requests",
      icon: "💸",
      action: () => router.push("/employee/refunds"),
      keywords: ["refund", "approval", "return"],
      category: "navigation",
    },
    {
      id: "nav-discounts",
      label: "Go to Discount Codes",
      icon: "🏷️",
      action: () => router.push("/employee/settings/discounts"),
      keywords: ["coupons", "promo", "codes", "discounts"],
      category: "navigation",
    },
    {
      id: "nav-sync",
      label: "Go to Sync Status",
      icon: "🔄",
      action: () => router.push("/employee/sync"),
      keywords: ["offline", "sync", "queue"],
      category: "navigation",
    },
    {
      id: "nav-settings",
      label: "Go to Settings",
      icon: "⚙️",
      action: () => router.push("/employee/settings"),
      keywords: ["preferences", "profile"],
      category: "navigation",
    },

    // Actions
    {
      id: "action-new-booking",
      label: "Create New Booking",
      icon: "➕",
      action: () => {
        router.push("/employee/dashboard");
        // Trigger booking modal - would need to implement via context or state management
      },
      keywords: ["add", "appointment", "schedule"],
      category: "action",
    },
    {
      id: "action-new-client",
      label: "Add New Client",
      icon: "👤",
      action: () => router.push("/employee/clients?new=true"),
      keywords: ["add", "customer", "create"],
      category: "action",
    },
    {
      id: "action-new-invoice",
      label: "Create New Invoice",
      icon: "📄",
      action: () => router.push("/employee/invoices?new=true"),
      keywords: ["add", "bill", "invoice"],
      category: "action",
    },

    // Views
    {
      id: "view-today",
      label: "View Today's Schedule",
      icon: "📅",
      action: () => router.push("/employee/service-dashboard"),
      keywords: ["today", "appointments", "schedule"],
      category: "view",
    },
    {
      id: "view-pending-refunds",
      label: "View Pending Refunds",
      icon: "⏳",
      action: () => router.push("/employee/refunds?filter=pending"),
      keywords: ["refunds", "pending", "approval"],
      category: "view",
    },
  ];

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

  // Filter commands based on permissions
  const availableCommands = commands.filter((cmd) => {
    if (cmd.id.includes("client") && !hasPermission?.("client_database_access", "read"))
      return false;
    if (cmd.id.includes("equipment") && !hasPermission?.("equipment_database_access", "read"))
      return false;
    return true;
  });

  // Filter based on search query
  const filteredCommands = query
    ? availableCommands.filter((cmd) => {
        const searchStr =
          `${cmd.label} ${cmd.keywords?.join(" ")}`.toLowerCase();
        return searchStr.includes(query.toLowerCase());
      })
    : availableCommands;

  // Convert search results to commands
  const searchCommands: Command[] = searchResults.map((result) => ({
    id: result.id,
    label: result.title,
    icon: result.icon,
    action: () => router.push(result.url),
    category: 'view' as const,
  }));

  // Combine filtered commands with search results
  const allCommands = [...filteredCommands, ...searchCommands];

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Cmd+K or Ctrl+K to open
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen(true);
        setTimeout(() => inputRef.current?.focus(), 100);
      }

      // Escape to close
      if (e.key === "Escape") {
        setIsOpen(false);
        setQuery("");
        setSelectedIndex(0);
      }

      if (!isOpen) return;

      // Arrow keys
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % allCommands.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex(
          (prev) => (prev - 1 + allCommands.length) % allCommands.length
        );
      }

      // Enter to execute
      if (e.key === "Enter" && allCommands[selectedIndex]) {
        e.preventDefault();
        executeCommand(allCommands[selectedIndex]);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, allCommands, selectedIndex]);

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const executeCommand = (command: Command) => {
    command.action();
    setIsOpen(false);
    setQuery("");
    setSelectedIndex(0);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh] px-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={() => setIsOpen(false)}
      />

      {/* Command Palette */}
      <div className="relative w-full max-w-2xl bg-black/95 backdrop-blur-xl border border-white/10 rounded-xl2 shadow-2xl overflow-hidden">
        {/* Search Input */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <svg
              className="w-5 h-5 text-white/40"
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
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type a command or search..."
              className="flex-1 bg-transparent border-none focus:outline-none text-lg"
              autoFocus
            />
            <kbd className="px-2 py-1 bg-white/10 rounded text-xs font-mono">
              ESC
            </kbd>
          </div>
        </div>

        {/* Commands List */}
        <div className="max-h-96 overflow-y-auto">
          {searching && (
            <div className="p-8 text-center text-white/60">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
              <p className="mt-2">Searching...</p>
            </div>
          )}
          {!searching && allCommands.length === 0 ? (
            <div className="p-8 text-center text-white/60">
              <p>No commands found for &quot;{query}&quot;</p>
            </div>
          ) : !searching && (
            <>
              {/* Group by category */}
              {["navigation", "action", "view"].map((category) => {
                const categoryCommands = allCommands.filter(
                  (cmd) => cmd.category === category
                );
                if (categoryCommands.length === 0) return null;

                return (
                  <div key={category}>
                    <div className="px-4 py-2 text-xs font-semibold text-white/40 uppercase tracking-wide bg-white/5">
                      {category}
                    </div>
                    {categoryCommands.map((command, index) => {
                      const globalIndex = allCommands.indexOf(command);
                      return (
                        <button
                          key={command.id}
                          onClick={() => executeCommand(command)}
                          className={`w-full px-4 py-3 flex items-center gap-3 transition border-b border-white/5 ${
                            globalIndex === selectedIndex
                              ? "bg-blue-500/20"
                              : "hover:bg-white/5"
                          }`}
                        >
                          <span className="text-2xl">{command.icon}</span>
                          <span className="flex-1 text-left font-medium">
                            {command.label}
                          </span>
                          {globalIndex === selectedIndex && (
                            <kbd className="px-2 py-1 bg-white/10 rounded text-xs font-mono">
                              ↵
                            </kbd>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono">↑</kbd>
              <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono">↓</kbd>
              <span>Navigate</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono">↵</kbd>
              <span>Select</span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono">⌘</kbd>
            <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono">K</kbd>
            <span>to open</span>
          </div>
        </div>
      </div>
    </div>
  );
}
