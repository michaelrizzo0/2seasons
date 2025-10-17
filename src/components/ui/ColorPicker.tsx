"use client";

import { useState, useRef, useEffect } from "react";

interface ColorPickerProps {
  currentColor?: string;
  onColorSelect: (color: string) => void;
  label?: string;
}

// Apple-inspired color palette
const APPLE_COLORS = [
  { name: "Blue", value: "#007AFF" },
  { name: "Purple", value: "#AF52DE" },
  { name: "Pink", value: "#FF2D55" },
  { name: "Red", value: "#FF3B30" },
  { name: "Orange", value: "#FF9500" },
  { name: "Yellow", value: "#FFCC00" },
  { name: "Green", value: "#34C759" },
  { name: "Teal", value: "#5AC8FA" },
  { name: "Indigo", value: "#5856D6" },
  { name: "Gray", value: "#8E8E93" },
  { name: "None", value: "" },
];

export function ColorPicker({ currentColor = "", onColorSelect, label }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const selectedColorName = APPLE_COLORS.find(c => c.value === currentColor)?.name || "None";

  return (
    <div className="relative inline-block" ref={pickerRef}>
      {/* Color Display Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white/5 transition-colors"
      >
        <div
          className="w-5 h-5 rounded-md border-2 border-white/20"
          style={{ backgroundColor: currentColor || "transparent" }}
        />
        {label && <span className="text-sm text-white/70">{label}</span>}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div
            className="rounded-lg border border-white/10 p-2 min-w-[200px]"
            style={{
              backgroundColor: "rgba(30, 30, 40, 0.95)",
              backdropFilter: "blur(20px)",
              boxShadow: "0 10px 40px rgba(0,0,0,0.3)"
            }}
          >
            <div className="grid grid-cols-4 gap-1.5">
              {APPLE_COLORS.map((color) => (
                <button
                  key={color.value || "none"}
                  onClick={() => {
                    onColorSelect(color.value);
                    setIsOpen(false);
                  }}
                  className={`group relative w-8 h-8 rounded-md border-2 transition-all hover:scale-110 ${
                    currentColor === color.value
                      ? "border-white ring-2 ring-blue-400"
                      : "border-white/20 hover:border-white/40"
                  }`}
                  style={{
                    backgroundColor: color.value || "transparent",
                    backgroundImage: !color.value
                      ? "linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%, #ccc), linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%, #ccc)"
                      : undefined,
                    backgroundSize: !color.value ? "6px 6px" : undefined,
                    backgroundPosition: !color.value ? "0 0, 3px 3px" : undefined,
                  }}
                  title={color.name}
                >
                  {currentColor === color.value && (
                    <span className="absolute inset-0 flex items-center justify-center text-white text-sm drop-shadow-lg">
                      ✓
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-white/10 text-center">
              <span className="text-xs text-white/50">{selectedColorName}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
