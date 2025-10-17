"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useEffect, useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { logger } from '@/lib/logger';

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  permission?: {
    module: Parameters<ReturnType<typeof useEmployeeAuth>["hasPermission"]>[0];
    level?: "read" | "write" | "admin";
  };
}

const defaultNavItems: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/employee/dashboard",
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
        />
      </svg>
    ),
    permission: { module: "calendar_access" },
  },
  {
    id: "service-dashboard",
    label: "Service Dashboard",
    href: "/employee/service-dashboard",
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
        />
      </svg>
    ),
    permission: { module: "calendar_access" },
  },
  {
    id: "clients",
    label: "Clients",
    href: "/employee/clients",
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
    ),
    permission: { module: "client_database_access" },
  },
  {
    id: "equipment",
    label: "Equipment",
    href: "/employee/equipment",
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
        />
      </svg>
    ),
    permission: { module: "equipment_database_access" },
  },
  {
    id: "suppliers",
    label: "Suppliers",
    href: "/employee/suppliers",
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
        />
      </svg>
    ),
    permission: { module: "supplier_database_access" },
  },
  {
    id: "employees",
    label: "Employees",
    href: "/employee/employees",
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>
    ),
    permission: { module: "employee_management_access" },
  },
  {
    id: "financials",
    label: "Financials",
    href: "/employee/financials",
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    permission: { module: "financial_dashboard_access" },
  },
  {
    id: "unpaid-balances",
    label: "Unpaid Balances",
    href: "/employee/unpaid-balances",
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
        />
      </svg>
    ),
    permission: { module: "unpaid_balance_access" },
  },
  {
    id: "service-areas",
    label: "Service Areas",
    href: "/employee/service-areas",
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
        />
      </svg>
    ),
    permission: { module: "service_areas_access", level: "write" },
  },
  {
    id: "sync",
    label: "Sync Status",
    href: "/employee/sync",
    icon: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-5 h-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
        />
      </svg>
    ),
    permission: { module: "calendar_access" }, // Basic access for technicians
  },
];

// Sortable Nav Item Component
function SortableNavItem({
  item,
  isActive,
  isEditMode,
  onNavigate,
}: {
  item: NavItem;
  isActive: boolean;
  isEditMode: boolean;
  onNavigate?: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    // When dragging, show miniature version and lift effect
    opacity: isDragging ? 0.7 : 1,
    scale: isDragging ? 0.95 : 1,
    zIndex: isDragging ? 999 : 'auto',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`
        ${isDragging ? 'shadow-2xl shadow-blue-500/50' : ''}
        ${isEditMode ? 'transition-all duration-150' : ''}
      `}
    >
      <Link
        href={item.href}
        onClick={onNavigate}
        className={`
          flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
          ${
            isActive
              ? "bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-white border border-blue-500/50 shadow-lg shadow-blue-500/20"
              : "text-white/70 hover:text-white hover:bg-white/5 border border-transparent"
          }
          ${isEditMode ? "cursor-grab active:cursor-grabbing" : ""}
          ${isDragging ? "bg-white/10 border-blue-500/70 backdrop-blur-xl" : ""}
        `}
        {...(isEditMode ? { ...attributes, ...listeners } : {})}
      >
        <span className="flex-shrink-0">{item.icon}</span>
        <span className="font-medium flex-1 text-sm lg:text-base">{item.label}</span>
        {isEditMode && (
          <svg
            className="w-4 h-4 text-white/40"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 8h16M4 16h16"
            />
          </svg>
        )}
      </Link>
    </div>
  );
}

export function EmployeeSidebar() {
  const pathname = usePathname();
  const { hasPermission } = useEmployeeAuth();
  const [navItems, setNavItems] = useState<NavItem[]>(defaultNavItems);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Load user's custom sidebar order on mount
  useEffect(() => {
    async function loadPreferences() {
      try {
        const response = await fetch("/api/employee/sidebar-preferences");
        if (response.ok) {
          const data = await response.json();
          if (
            data.preferences?.navigation_order &&
            data.preferences.navigation_order.length > 0
          ) {
            // Reorder items based on saved preferences
            const orderedItems = data.preferences.navigation_order
              .map((id: string) =>
                defaultNavItems.find((item) => item.id === id)
              )
              .filter(Boolean) as NavItem[];

            // Add any new items that weren't in saved preferences
            const missingItems = defaultNavItems.filter(
              (item) =>
                !data.preferences.navigation_order.includes(item.id)
            );
            setNavItems([...orderedItems, ...missingItems]);
          }
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load sidebar preferences');
      } finally {
        setIsLoading(false);
      }
    }

    loadPreferences();
  }, []);

  // Save preferences when order changes
  async function savePreferences(items: NavItem[]) {
    try {
      await fetch("/api/employee/sidebar-preferences", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          navigation_order: items.map((item) => item.id),
          hidden_items: [],
        }),
      });
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to save sidebar preferences');
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setNavItems((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        const newItems = arrayMove(items, oldIndex, newIndex);
        savePreferences(newItems);
        return newItems;
      });
    }
  }

  // Filter nav items based on permissions
  const visibleNavItems = navItems.filter((item) => {
    if (!item.permission) return true;
    return hasPermission(item.permission.module, item.permission.level);
  });

  if (isLoading) {
    return (
      <>
        {/* Mobile Menu Button */}
        <button
          className="lg:hidden fixed bottom-4 right-4 z-50 w-14 h-14 bg-blue-500 rounded-full shadow-lg flex items-center justify-center text-white"
          onClick={() => setIsMobileMenuOpen(true)}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <aside className="hidden lg:block w-64 flex-shrink-0 border-r border-white/10 bg-black/20 backdrop-blur-sm">
          <div className="p-4">
            <div className="animate-pulse space-y-2">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-12 bg-white/5 rounded-xl" />
              ))}
            </div>
          </div>
        </aside>
      </>
    );
  }

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        className="lg:hidden fixed bottom-4 right-4 z-50 w-14 h-14 bg-blue-500 rounded-full shadow-lg flex items-center justify-center text-white"
        onClick={() => setIsMobileMenuOpen(true)}
        aria-label="Open menu"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar - Desktop: Always visible, Mobile: Slide-in drawer */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-40
        w-64 flex-shrink-0 border-r border-white/10 bg-black/95 lg:bg-black/20 backdrop-blur-sm flex flex-col h-screen
        transform transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
      {/* Header with customize button and close button (mobile) */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between gap-2 mb-3 lg:hidden">
          <h2 className="text-lg font-semibold">Menu</h2>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="p-2 hover:bg-white/10 rounded-lg transition"
            aria-label="Close menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <button
          onClick={() => setIsEditMode(!isEditMode)}
          className={`
            w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl
            transition-all duration-200 text-sm font-medium
            ${
              isEditMode
                ? "bg-blue-500/20 text-blue-400 border border-blue-500/50"
                : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-transparent"
            }
          `}
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
            />
          </svg>
          {isEditMode ? "Done" : "Customize"}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {isEditMode && (
          <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl text-sm text-blue-400">
            <div className="flex items-start gap-2">
              <svg
                className="w-5 h-5 flex-shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>Drag and drop items to reorder. Changes save automatically.</span>
            </div>
          </div>
        )}

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={visibleNavItems.map((item) => item.id)}
            strategy={verticalListSortingStrategy}
          >
            {visibleNavItems.map((item) => (
              <SortableNavItem
                key={item.id}
                item={item}
                isActive={pathname === item.href || pathname.startsWith(item.href + "/")}
                isEditMode={isEditMode}
                onNavigate={() => setIsMobileMenuOpen(false)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </nav>
    </aside>
    </>
  );
}
