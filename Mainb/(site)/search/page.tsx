"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function SearchContent() {
  const searchParams = useSearchParams();
  const query = searchParams?.get("q") || "";

  // In a real app, you'd search your database/content here
  const results = [
    { title: "Heating Services", href: "/heating", snippet: "Furnace repair, maintenance, and installations" },
    { title: "Cooling Services", href: "/cooling", snippet: "AC diagnostics, tune-ups, and replacements" },
    { title: "Mini-Split Systems", href: "/mini-splits", snippet: "Fujitsu® ductless systems for zoned comfort" },
    { title: "Humidifiers", href: "/humidifiers", snippet: "Aprilaire® whole-home humidity control" },
    { title: "Schedule Service", href: "/schedule", snippet: "Book an appointment online" },
  ].filter(r =>
    r.title.toLowerCase().includes(query.toLowerCase()) ||
    r.snippet.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="glass rounded-xl2 p-6">
        <h1 className="text-2xl font-semibold">Search Results</h1>
        <p className="text-white/70 mt-2">
          {results.length} result{results.length !== 1 ? "s" : ""} for &quot;{query}&quot;
        </p>
      </div>

      {results.length > 0 ? (
        <div className="space-y-3">
          {results.map((r) => (
            <Link
              key={r.href}
              href={r.href}
              className="block glass rounded-xl2 p-6 hover:border-white/30 transition"
            >
              <h2 className="text-xl font-semibold">{r.title}</h2>
              <p className="text-white/70 mt-1">{r.snippet}</p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="glass rounded-xl2 p-8 text-center">
          <p className="text-white/70">No results found. Try a different search term.</p>
          <Link href="/" className="btn btn-primary mt-4 inline-block">
            Go Home
          </Link>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto space-y-6">Loading...</div>}>
      <SearchContent />
    </Suspense>
  );
}
