"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { POSITION_LABELS } from "@/types/employee";
import GlobalSearch from "./GlobalSearch";
import NotificationCenter from "./NotificationCenter";

export function EmployeeHeader() {
  const { employee, logout } = useEmployeeAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!employee) return null;

  const initials = `${employee.first_name[0]}${employee.last_name[0]}`.toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-black/40 border-b border-white/10">
        <div className="max-w-full xl:max-w-7xl 2xl:max-w-screen-2xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 md:gap-6">
          {/* Logo */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <Link href="/" className="logo-wrap" aria-label="2 Seasons Heating & Cooling — Home">
              <Image
                src="/images/2seasons-logo.png"
                alt="2 Seasons Heating & Cooling"
                fill
                sizes="(min-width: 1024px) 180px, (min-width: 640px) 160px, 140px"
                priority
                style={{ objectFit: "contain" }}
              />
            </Link>
            <div className="hidden md:flex items-center h-full">
              <Link href="/employee/dashboard" className="text-sm text-white/80 font-medium hover:text-white transition whitespace-nowrap">
                Employee Portal
              </Link>
            </div>
          </div>

        {/* Global Search */}
        <div className="hidden sm:block flex-1 min-w-0">
          <GlobalSearch />
        </div>

        {/* Right Side: Notification & Account */}
        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
          {/* Notification Center */}
          <NotificationCenter />

          {/* Employee Dropdown */}
          <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 transition"
          >
            {/* Profile Picture or Initials */}
            {employee.profile_picture_url ? (
              <img
                src={employee.profile_picture_url}
                alt={`${employee.first_name} ${employee.last_name}`}
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-semibold">
                {initials}
              </div>
            )}

            {/* Name & Position (hidden on mobile) */}
            <div className="hidden lg:block text-left">
              <p className="text-sm font-medium">
                {employee.first_name} {employee.last_name}
              </p>
              <p className="text-xs text-white/60">
                {POSITION_LABELS[employee.position]}
              </p>
            </div>

            {/* Dropdown Arrow */}
            <svg
              className={`w-4 h-4 text-white/60 transition-transform ${
                isDropdownOpen ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 glass rounded-xl2 border border-white/10 shadow-2xl overflow-hidden">
              {/* User Info */}
              <div className="p-4 border-b border-white/10 text-center">
                {employee.profile_picture_url ? (
                  <img
                    src={employee.profile_picture_url}
                    alt={`${employee.first_name} ${employee.last_name}`}
                    className="w-16 h-16 rounded-full object-cover mx-auto mb-3"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-2xl font-semibold mx-auto mb-3">
                    {initials}
                  </div>
                )}
                <p className="font-semibold">
                  {employee.first_name} {employee.last_name}
                </p>
                <p className="text-sm text-white/60">
                  {POSITION_LABELS[employee.position]}
                </p>
                <p className="text-xs text-white/40 mt-1">{employee.email}</p>
              </div>

              {/* Menu Items */}
              <div className="py-2">
                <Link
                  href="/employee/settings"
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition"
                  onClick={() => setIsDropdownOpen(false)}
                >
                  <svg
                    className="w-5 h-5 text-white/60"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                  <span className="text-sm">Settings</span>
                </Link>

                {/* Admin Settings (CEO Only) */}
                {employee.position === "ceo" && (
                  <Link
                    href="/employee/admin-settings"
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-blue-500/10 transition text-blue-400"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    <svg
                      className="w-5 h-5"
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
                    <span className="text-sm font-medium">Admin Settings</span>
                  </Link>
                )}

                <button
                  onClick={() => {
                    setIsDropdownOpen(false);
                    logout();
                  }}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-red-500/10 transition w-full text-left text-red-400"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                  <span className="text-sm">Sign Out</span>
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>
    </header>

    {/* Logo Styles */}
    <style jsx global>{`
      /* Logo preserves natural ratio (≈595:123) and scales without warping */
      .logo-wrap {
        position: relative;
        height: var(--logo-h, 40px);
        aspect-ratio: 595 / 123;
        display: inline-block;
        flex: 0 0 auto;
      }
      :root { --logo-h: clamp(28px, 4.2vw, 44px); }

      @media (max-width: 360px) {
        .logo-wrap { height: 28px; }
      }
    `}</style>
  </>
  );
}
