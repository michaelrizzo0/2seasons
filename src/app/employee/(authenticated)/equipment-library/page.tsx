"use client";

import { useState } from "react";
import { EQUIPMENT_DATABASE, HVAC_BRANDS, searchEquipment, getEquipmentByBrand, getEquipmentByType, EquipmentModel } from "@/lib/equipment-data";

export default function EquipmentLibraryPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");

  // Filter equipment based on search and filters
  const filteredEquipment = EQUIPMENT_DATABASE.filter((item) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        item.brand.toLowerCase().includes(query) ||
        item.model.toLowerCase().includes(query) ||
        item.type.toLowerCase().includes(query) ||
        item.series?.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // Brand filter
    if (selectedBrand !== "all" && item.brand !== selectedBrand) {
      return false;
    }

    // Type filter
    if (selectedType !== "all" && item.type !== selectedType) {
      return false;
    }

    return true;
  });

  const equipmentTypes = [
    { value: "all", label: "All Types" },
    { value: "Furnace", label: "Furnaces" },
    { value: "AC", label: "Air Conditioners" },
    { value: "Heat Pump", label: "Heat Pumps" },
    { value: "Mini Split", label: "Mini Splits" },
    { value: "Boiler", label: "Boilers" },
    { value: "Water Heater", label: "Water Heaters" },
    { value: "Thermostat", label: "Thermostats" },
    { value: "Air Handler", label: "Air Handlers" },
  ];

  const getTypeBadge = (type: string) => {
    const styles: Record<string, string> = {
      Furnace: "bg-orange-500/20 text-orange-300",
      AC: "bg-blue-500/20 text-blue-300",
      "Heat Pump": "bg-purple-500/20 text-purple-300",
      "Mini Split": "bg-cyan-500/20 text-cyan-300",
      Boiler: "bg-red-500/20 text-red-300",
      "Water Heater": "bg-green-500/20 text-green-300",
      Thermostat: "bg-yellow-500/20 text-yellow-300",
      "Air Handler": "bg-indigo-500/20 text-indigo-300",
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${styles[type] || "bg-gray-500/20 text-gray-400"}`}>
        {type}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold">Equipment Library</h1>
        <p className="text-white/60 mt-1">
          Complete catalog of HVAC equipment with manuals and specifications (2015-2025)
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass rounded-xl2 p-4">
          <div className="text-2xl font-bold">{EQUIPMENT_DATABASE.length}</div>
          <div className="text-sm text-white/60">Total Models</div>
        </div>
        <div className="glass rounded-xl2 p-4">
          <div className="text-2xl font-bold">{HVAC_BRANDS.length}</div>
          <div className="text-sm text-white/60">Brands</div>
        </div>
        <div className="glass rounded-xl2 p-4">
          <div className="text-2xl font-bold">{new Set(EQUIPMENT_DATABASE.map(e => e.type)).size}</div>
          <div className="text-sm text-white/60">Categories</div>
        </div>
        <div className="glass rounded-xl2 p-4">
          <div className="text-2xl font-bold">{EQUIPMENT_DATABASE.filter(e => e.manualUrl).length}</div>
          <div className="text-sm text-white/60">Manuals Available</div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="glass rounded-xl2 p-6 space-y-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by brand, model, series..."
              className="w-full px-4 py-3 pl-12 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            />
            <svg
              className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40"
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
          </div>

          {/* Brand Filter */}
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition min-w-[180px]"
          >
            <option value="all" className="bg-gray-900">All Brands</option>
            {HVAC_BRANDS.map((brand) => (
              <option key={brand} value={brand} className="bg-gray-900">
                {brand}
              </option>
            ))}
          </select>

          {/* Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition min-w-[180px]"
          >
            {equipmentTypes.map((type) => (
              <option key={type.value} value={type.value} className="bg-gray-900">
                {type.label}
              </option>
            ))}
          </select>

          {/* View Mode Toggle */}
          <div className="flex gap-1 bg-white/5 p-1 rounded-xl">
            <button
              onClick={() => setViewMode("list")}
              className={`p-2 rounded-lg transition ${
                viewMode === "list" ? "bg-blue-500 text-white" : "text-white/60 hover:text-white"
              }`}
              title="List view"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2 rounded-lg transition ${
                viewMode === "grid" ? "bg-blue-500 text-white" : "text-white/60 hover:text-white"
              }`}
              title="Grid view"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-sm text-white/60">
        Showing {filteredEquipment.length} of {EQUIPMENT_DATABASE.length} models
      </div>

      {/* Equipment Display */}
      <div className="glass rounded-xl2 p-6">
        {filteredEquipment.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📚</div>
            <h3 className="text-xl font-semibold mb-2">No Equipment Found</h3>
            <p className="text-white/60">Try adjusting your filters or search query</p>
          </div>
        ) : viewMode === "list" ? (
          // List View
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-white/10">
                <tr className="text-left">
                  <th className="pb-3 font-semibold">Type</th>
                  <th className="pb-3 font-semibold">Brand</th>
                  <th className="pb-3 font-semibold">Model</th>
                  <th className="pb-3 font-semibold">Series</th>
                  <th className="pb-3 font-semibold">Year</th>
                  <th className="pb-3 font-semibold">Specs</th>
                  <th className="pb-3 font-semibold text-center">Manual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredEquipment.map((item) => (
                  <tr key={item.id} className="hover:bg-white/5 transition">
                    <td className="py-4">{getTypeBadge(item.type)}</td>
                    <td className="py-4 font-medium">{item.brand}</td>
                    <td className="py-4 text-white/90 font-mono text-sm">{item.model}</td>
                    <td className="py-4 text-white/70 text-sm">{item.series || "-"}</td>
                    <td className="py-4 text-white/70">{item.year}</td>
                    <td className="py-4 text-white/70 text-sm">
                      <div className="space-y-1">
                        {item.tonnage && <div>Tonnage: {item.tonnage}</div>}
                        {item.btu && <div>BTU: {item.btu}</div>}
                        {item.seer && <div>SEER: {item.seer}</div>}
                        {item.afue && <div>AFUE: {item.afue}</div>}
                      </div>
                    </td>
                    <td className="py-4">
                      <div className="flex justify-center">
                        {item.manualUrl ? (
                          <a
                            href={item.manualUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-lg text-xs font-medium transition flex items-center gap-1.5"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                            View
                          </a>
                        ) : (
                          <span className="text-white/40 text-xs">N/A</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          // Grid View
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEquipment.map((item) => (
              <div key={item.id} className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/[0.07] transition">
                <div className="flex items-start justify-between mb-3">
                  {getTypeBadge(item.type)}
                  <span className="text-xs text-white/50">{item.year}</span>
                </div>

                <div className="mb-3">
                  <div className="font-semibold text-lg">{item.brand}</div>
                  <div className="text-sm text-white/70 font-mono">{item.model}</div>
                  {item.series && (
                    <div className="text-xs text-white/50 mt-1">{item.series} Series</div>
                  )}
                </div>

                {/* Specs */}
                <div className="space-y-1 mb-4 text-sm text-white/70">
                  {item.tonnage && <div>Tonnage: {item.tonnage}</div>}
                  {item.btu && <div>BTU: {item.btu}</div>}
                  {item.seer && <div>SEER: {item.seer}</div>}
                  {item.afue && <div>AFUE: {item.afue}</div>}
                </div>

                {/* Manual Link */}
                {item.manualUrl && (
                  <a
                    href={item.manualUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    View Manual
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
