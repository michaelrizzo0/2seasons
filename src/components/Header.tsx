// src/components/Header.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, useMemo, useRef, useEffect } from "react";

/**
 * Public Header (Client-Facing)
 * - Clean navigation without admin links
 * - Employee login link added
 * - Consistent button styling (btn-outline class)
 * - Fixed logo aspect ratio
 * - Responsive design
 * - Intelligent search with dropdown suggestions
 */

const LINKS = [
  { href: "/heating", label: "Heating" },
  { href: "/cooling", label: "Cooling" },
  { href: "/mini-splits", label: "Mini-Splits" },
  { href: "/humidifiers", label: "Humidifiers" },
  { href: "/about", label: "About" },
  { href: "/schedule", label: "Schedule" },
  { href: "/login", label: "Portal" },
];

// Searchable content structure
interface SearchItem {
  title: string;
  path: string;
  section?: string; // For anchors
  keywords: string[]; // Additional search terms
  type: "page" | "section";
}

const SEARCH_INDEX: SearchItem[] = [
  // Pages
  { title: "Heating", path: "/heating", keywords: ["heat", "furnace", "boiler"], type: "page" },
  { title: "Cooling", path: "/cooling", keywords: ["cool", "ac", "air conditioning"], type: "page" },
  { title: "Mini-Splits", path: "/mini-splits", keywords: ["mini", "split", "ductless"], type: "page" },
  { title: "Humidifiers", path: "/humidifiers", keywords: ["humid", "moisture", "dry air"], type: "page" },
  { title: "About", path: "/about", keywords: ["about us", "company", "story"], type: "page" },
  { title: "Schedule Service", path: "/schedule", keywords: ["schedule", "book", "appointment"], type: "page" },
  { title: "Portal", path: "/login", keywords: ["login", "portal", "customer", "employee", "staff"], type: "page" },

  // Heating Sections
  { title: "Premium Tempstar Furnaces", path: "/heating", section: "premium-tempstar-furnaces", keywords: ["tempstar", "furnace", "premium", "elite"], type: "section" },
  { title: "Heating Service FAQs", path: "/heating", section: "heating-faqs", keywords: ["faq", "questions", "heating"], type: "section" },
  { title: "Why Trust 2 Seasons with Your Heating", path: "/heating", section: "why-trust", keywords: ["trust", "reliable", "heating"], type: "section" },

  // Cooling Sections
  { title: "Premium Tempstar Air Conditioners", path: "/cooling", section: "premium-tempstar-ac", keywords: ["tempstar", "air conditioner", "ac", "premium"], type: "section" },
  { title: "Cooling Service FAQs", path: "/cooling", section: "cooling-faqs", keywords: ["faq", "questions", "cooling"], type: "section" },
  { title: "Why Trust 2 Seasons with Your Cooling", path: "/cooling", section: "why-trust", keywords: ["trust", "reliable", "cooling"], type: "section" },

  // Mini-Splits Sections
  { title: "Mini-Split Systems", path: "/mini-splits", section: "systems", keywords: ["ductless", "mini split", "system"], type: "section" },
  { title: "Mini-Split Installation", path: "/mini-splits", section: "installation", keywords: ["install", "setup"], type: "section" },

  // Humidifiers Sections
  { title: "Whole-Home Humidifiers", path: "/humidifiers", section: "whole-home", keywords: ["whole home", "house"], type: "section" },
  { title: "Humidifier Benefits", path: "/humidifiers", section: "benefits", keywords: ["benefits", "advantages"], type: "section" },
];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);

  const isActive = useMemo(
    () => (href: string) => {
      if (pathname === href) return true;
      if (href !== "/" && pathname.startsWith(`${href}/`)) return true;
      return false;
    },
    [pathname]
  );

  // Search functionality
  const searchResults = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [];

    return SEARCH_INDEX.filter((item) => {
      // Check title
      if (item.title.toLowerCase().includes(query)) return true;

      // Check keywords
      if (item.keywords.some(kw => kw.toLowerCase().includes(query))) return true;

      return false;
    }).slice(0, 8); // Limit to 8 results
  }, [q]);

  // Handle click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  // Focus search input when mobile search opens
  useEffect(() => {
    if (mobileSearchOpen && mobileSearchRef.current) {
      mobileSearchRef.current.focus();
    }
  }, [mobileSearchOpen]);

  const handleSearchResultClick = (item: SearchItem) => {
    const targetPath = item.section ? `${item.path}#${item.section}` : item.path;
    router.push(targetPath);
    setQ("");
    setShowResults(false);
  };

  return (
    <>
      <header className="site-header sticky top-0 z-[100] px-4">
        <div className="nav-chrome max-w-7xl mx-auto flex items-center gap-4 px-4 py-2">
          {/* Brand (logo) */}
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl2 whitespace-nowrap flex-shrink-0"
            aria-label="2 Seasons Heating & Cooling — Home"
          >
            <span className="logo-wrap" aria-hidden>
              <Image
                src="/images/2seasons-logo.png"
                alt="2 Seasons Heating & Cooling"
                fill
                sizes="(min-width: 1024px) 180px, (min-width: 640px) 160px, 140px"
                priority
                style={{ objectFit: "contain" }}
              />
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden md:flex flex-1 min-w-0 justify-center"
            style={{ WebkitOverflowScrolling: "touch" }}
            aria-label="Primary"
          >
            <div className="nav-scroll flex items-center gap-4 md:gap-3 lg:gap-5 flex-nowrap overflow-x-auto whitespace-nowrap" style={{ lineHeight: '1' }}>
              {LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={`relative flex-shrink-0 px-1 text-[16px] font-semibold transition-colors duration-200 ${
                    isActive(l.href)
                      ? "text-white after:opacity-100"
                      : "text-white/75 hover:text-white after:opacity-0 hover:after:opacity-100"
                  } after:absolute after:-bottom-2 after:left-1/2 after:h-[2px] after:w-6 after:-translate-x-1/2 after:rounded-full after:bg-white after:transition-opacity after:duration-200`}
                  style={{ lineHeight: '1' }}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </nav>

          {/* Desktop Search */}
          <div className="hidden md:block relative flex-shrink-0 w-[200px] lg:w-[220px]" ref={searchRef}>
            <input
              className="site-search"
              placeholder="Search 2 Seasons"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setShowResults(true);
              }}
              onFocus={() => {
                if (q.trim()) setShowResults(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  if (searchResults.length > 0) {
                    handleSearchResultClick(searchResults[0]);
                  }
                  setShowResults(false);
                } else if (e.key === "Escape") {
                  setShowResults(false);
                  setQ("");
                }
              }}
              aria-label="Search the site"
            />

          {/* Search Dropdown */}
          {showResults && searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 backdrop-blur-lg rounded-xl border border-white/20 shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              {searchResults.map((item, index) => (
                <button
                  key={`${item.path}-${item.section || index}`}
                  onClick={() => handleSearchResultClick(item)}
                  className="w-full text-left px-4 py-3 hover:bg-blue-500/20 transition-colors border-b border-white/10 last:border-b-0"
                >
                  <div className="font-medium text-gray-900">{item.title}</div>
                  {item.type === "section" && (
                    <div className="text-sm text-gray-600 mt-0.5">
                      {item.path.replace("/", "").charAt(0).toUpperCase() + item.path.replace("/", "").slice(1)} → Section
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* No Results */}
          {showResults && q.trim() && searchResults.length === 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 backdrop-blur-lg rounded-xl border border-white/20 shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="text-gray-600 text-sm">No results found for &quot;{q}&quot;</div>
            </div>
          )}
        </div>

          {/* Mobile: Flexible spacer */}
          <div className="flex-1 md:hidden" />

          {/* Mobile: Search Icon */}
          <button
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            className="md:hidden p-2 hover:bg-white/10 rounded-lg transition flex-shrink-0"
            aria-label="Search"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>

          {/* Mobile: Hamburger Menu Icon */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 hover:bg-white/10 rounded-lg transition flex-shrink-0"
            aria-label="Menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile Search Overlay */}
      {mobileSearchOpen && (
        <div className="md:hidden fixed inset-0 bg-black/95 backdrop-blur-lg z-[200] animate-in fade-in duration-200">
          <div className="max-w-7xl mx-auto p-4">
            <div className="flex items-center gap-3 mb-6">
              <div className="flex-1 relative">
                <input
                  ref={mobileSearchRef}
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchResults.length > 0) {
                      handleSearchResultClick(searchResults[0]);
                      setMobileSearchOpen(false);
                    }
                  }}
                  placeholder="Search 2 Seasons"
                  className="w-full px-4 py-3 pl-12 bg-white/10 border border-white/20 rounded-xl text-white text-[16px] placeholder:text-white/60 placeholder:text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <button
                onClick={() => {
                  setMobileSearchOpen(false);
                  setQ("");
                }}
                className="px-4 py-3 text-blue-400 hover:text-blue-300 transition"
              >
                Cancel
              </button>
            </div>

            {/* Mobile Search Results */}
            {q.trim() && searchResults.length > 0 && (
              <div className="space-y-2">
                {searchResults.map((item, index) => (
                  <button
                    key={`${item.path}-${item.section || index}`}
                    onClick={() => {
                      handleSearchResultClick(item);
                      setMobileSearchOpen(false);
                    }}
                    className="w-full text-left px-4 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition"
                  >
                    <div className="font-medium">{item.title}</div>
                    {item.type === "section" && (
                      <div className="text-sm text-white/60 mt-1">
                        {item.path.replace("/", "").charAt(0).toUpperCase() + item.path.replace("/", "").slice(1)} → Section
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}

            {q.trim() && searchResults.length === 0 && (
              <div className="text-center py-8 text-white/60">
                No results found for &quot;{q}&quot;
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 bg-black/95 backdrop-blur-lg z-[200] animate-in fade-in duration-200">
          <div className="max-w-7xl mx-auto p-4">
            <div className="flex items-center justify-end mb-8">
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 hover:bg-white/10 rounded-lg transition"
                aria-label="Close navigation"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <nav className="space-y-2">
              {LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-4 py-3 rounded-xl transition text-lg ${
                    isActive(link.href)
                      ? "bg-blue-500/20 text-blue-400"
                      : "hover:bg-white/5"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Styles (global) */}
      <style jsx global>{`
        /* Header height + background */
        .site-header { background: transparent; }

        /* Logo preserves natural ratio (≈595:123) and scales without warping */
        .logo-wrap {
          position: relative;
          height: var(--logo-h, 40px);
          aspect-ratio: 595 / 123;
          display: inline-block;
          flex: 0 0 auto;
        }
        :root { --logo-h: clamp(28px, 4.2vw, 44px); }

        /* Do NOT clip children — dropdowns, focus rings, etc. */
        .nav-chrome {
          overflow: visible;
          align-items: center;
          min-height: 56px;
        }

        /* Hide nav scrollbar (still scrollable) */
        .nav-scroll {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .nav-scroll::-webkit-scrollbar { display: none; }

        @media (max-width: 360px) {
          .logo-wrap { height: 28px; }
        }
      `}</style>
    </>
  );
}
