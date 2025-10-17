"use client";

import { useState, useRef, useEffect } from "react";

interface DropdownOption {
  id: string;
  label: string;
  selected: boolean;
}

interface DropdownProps {
  label: string;
  options: DropdownOption[];
  onToggle: (id: string) => void;
  isActive?: boolean;
  className?: string;
}

export function Dropdown({ label, options, onToggle, isActive = false, className = "" }: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const selectedCount = options.filter(opt => opt.selected).length;

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border ${
          isActive
            ? "bg-blue-500 text-white border-blue-500"
            : "bg-transparent text-white border-white/30 hover:border-white/50"
        }`}
      >
        {label}
        {selectedCount > 0 && <span className="ml-2 opacity-75">({selectedCount})</span>}
        <span className="ml-2">{isOpen ? "▲" : "▼"}</span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 min-w-[200px] z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div
            className="rounded-lg border border-white/10 overflow-hidden"
            style={{
              backgroundColor: "rgba(30, 30, 40, 0.95)",
              backdropFilter: "blur(20px)",
              boxShadow: "0 10px 40px rgba(0,0,0,0.3)"
            }}
          >
            {options.map((option, index) => (
              <button
                key={option.id}
                onClick={() => onToggle(option.id)}
                className={`w-full px-4 py-2.5 text-left text-sm hover:bg-white/10 transition-colors flex items-center justify-between ${
                  index < options.length - 1 ? "border-b border-white/5" : ""
                }`}
              >
                <span className="capitalize text-white/90">{option.label}</span>
                {option.selected && (
                  <span className="text-blue-400 text-lg">✓</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
