// src/components/ThemeToggle.tsx
"use client";

import { useEffect, useState } from "react";

/**
 * Minimal toggle that writes data-theme="light" | "dark" to <html>.
 * Globals.css already has variable overrides for these.
 */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  // Read saved preference on mount
  useEffect(() => {
    const saved = (localStorage.getItem("theme") as "light" | "dark") || null;
    const initial = saved ?? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  const flip = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  };

  return (
    <button
      type="button"
      onClick={flip}
      aria-label="Toggle theme"
      className="btn btn-outline"
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
    >
      {theme === "dark" ? "Light" : "Dark"}
    </button>
  );
}