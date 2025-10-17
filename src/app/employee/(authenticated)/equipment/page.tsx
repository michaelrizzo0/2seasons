"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/components/Toast";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import Link from "next/link";
import { EQUIPMENT_DATABASE, EquipmentModel } from "@/lib/equipment-data";
import { logger } from '@/lib/logger';

interface Equipment {
  id: string;
  equipment_type: string;
  brand: string;
  model_number: string;
  serial_number?: string;
  installation_date?: string;
  warranty_end?: string;
  warranty_expiration?: string;
  notes?: string;
  customer?: {
    first_name: string;
    last_name: string;
  };
}

export default function EquipmentDatabasePage() {
  const { showToast } = useToast();
  const { permissions } = useEmployeeAuth();
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  const categories = [
    { value: "all", label: "All Types" },
    { value: "furnace", label: "Furnaces" },
    { value: "ac_unit", label: "Air Conditioners" },
    { value: "heat_pump", label: "Heat Pumps" },
    { value: "mini_split", label: "Mini Splits" },
    { value: "humidifier", label: "Humidifiers" },
    { value: "thermostat", label: "Thermostats" },
    { value: "other", label: "Other" },
  ];

  const brands = [
    "All Brands",
    "Carrier",
    "Trane",
    "Lennox",
    "Rheem",
    "Goodman",
    "American Standard",
    "York",
    "Daikin",
    "Mitsubishi",
    "Bryant",
    "Amana",
    "Ruud",
    "Coleman",
    "Tempstar",
  ];

  const years = [
    "All Years",
    "2025",
    "2024",
    "2023",
    "2022",
    "2021",
    "2020",
    "2019",
    "2018",
    "2017",
    "2016",
    "2015",
  ];

  useEffect(() => {
    loadEquipment();
  }, [page, searchQuery, selectedCategory, selectedBrand, selectedYear]);

  async function loadEquipment() {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(selectedCategory !== "all" && { type: selectedCategory }),
        ...(searchQuery && { search: searchQuery }),
        ...(selectedBrand !== "all" && { brand: selectedBrand }),
        ...(selectedYear !== "all" && { year: selectedYear }),
      });

      const response = await fetch(`/api/employee/equipment?${params}`);
      if (response.ok) {
        const data = await response.json();
        // Client-side filter by brand and year from installation_date
        let filteredEquipment = data.equipment || [];

        if (selectedBrand !== "all") {
          filteredEquipment = filteredEquipment.filter((eq: Equipment) =>
            eq.brand === selectedBrand
          );
        }

        if (selectedYear !== "all") {
          filteredEquipment = filteredEquipment.filter((eq: Equipment) =>
            eq.installation_date &&
            new Date(eq.installation_date).getFullYear().toString() === selectedYear
          );
        }

        setEquipment(filteredEquipment);
        setTotalPages(Math.ceil((filteredEquipment.length || data.total) / limit));
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load equipment');
      showToast("Failed to load equipment", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString();
  };

  const getTypeBadge = (type: string) => {
    const styles: Record<string, string> = {
      furnace: "bg-orange-500/20 text-orange-300",
      ac_unit: "bg-blue-500/20 text-blue-300",
      heat_pump: "bg-purple-500/20 text-purple-300",
      mini_split: "bg-cyan-500/20 text-cyan-300",
      humidifier: "bg-green-500/20 text-green-300",
      thermostat: "bg-yellow-500/20 text-yellow-300",
      other: "bg-gray-500/20 text-gray-400",
    };

    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${styles[type] || styles.other}`}>
        {type.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
      </span>
    );
  };

  // Find manual for equipment from our database
  const findManual = (brand: string, model: string): EquipmentModel | null => {
    return EQUIPMENT_DATABASE.find(
      (eq) =>
        eq.brand.toLowerCase() === brand.toLowerCase() &&
        eq.model.toLowerCase().includes(model.toLowerCase().substring(0, 5))
    ) || null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Equipment Database</h1>
          <p className="text-white/60 mt-1">
            Product catalog with manuals, specifications, and parts
          </p>
        </div>
        <Link href="/employee/equipment/new" className="btn btn-primary">+ Add Equipment</Link>
      </div>

      {/* Search and Filters */}
      <div className="glass rounded-xl2 p-6 space-y-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by brand, model number, part number, or description..."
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

          {/* Brand Filter Dropdown */}
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition max-w-[180px]"
            size={1}
          >
            {brands.map((brand) => (
              <option key={brand} value={brand === "All Brands" ? "all" : brand} className="bg-gray-900 py-1">
                {brand}
              </option>
            ))}
          </select>

          {/* Year Filter Dropdown */}
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition max-w-[140px]"
            size={1}
          >
            {years.map((year) => (
              <option key={year} value={year === "All Years" ? "all" : year} className="bg-gray-900 py-1">
                {year}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-4 py-2 rounded-lg transition ${
                selectedCategory === cat.value
                  ? "bg-blue-500 text-white"
                  : "bg-white/5 hover:bg-white/10"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Equipment Table */}
      <div className="glass rounded-xl2 p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          </div>
        ) : equipment.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔧</div>
            <h3 className="text-xl font-semibold mb-2">No Equipment Found</h3>
            <p className="text-white/60">
              {searchQuery || selectedCategory !== "all"
                ? "Try adjusting your filters"
                : "Equipment will appear here"}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-white/10">
                  <tr className="text-left">
                    <th className="pb-3 font-semibold">Type</th>
                    <th className="pb-3 font-semibold">Brand & Model</th>
                    <th className="pb-3 font-semibold">Serial Number</th>
                    <th className="pb-3 font-semibold">Customer</th>
                    <th className="pb-3 font-semibold">Installed</th>
                    <th className="pb-3 font-semibold">Warranty</th>
                    <th className="pb-3 font-semibold text-center">Manuals</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {equipment.map((item) => {
                    const manual = findManual(item.brand, item.model_number);
                    return (
                      <tr key={item.id} className="hover:bg-white/5 transition">
                        <td className="py-4">{getTypeBadge(item.equipment_type)}</td>
                        <td className="py-4">
                          <div>
                            <div className="font-medium">{item.brand}</div>
                            <div className="text-sm text-white/70">{item.model_number}</div>
                          </div>
                        </td>
                        <td className="py-4 text-white/70 font-mono text-sm">
                          {item.serial_number || "-"}
                        </td>
                        <td className="py-4 text-white/70">
                          {item.customer
                            ? `${item.customer.first_name} ${item.customer.last_name}`
                            : "-"}
                        </td>
                        <td className="py-4 text-white/70">{formatDate(item.installation_date)}</td>
                        <td className="py-4 text-white/70">{formatDate(item.warranty_end || item.warranty_expiration)}</td>
                        <td className="py-4">
                          <div className="flex justify-center gap-2">
                            {manual && manual.manualUrl ? (
                              <a
                                href={manual.manualUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-lg text-xs font-medium transition flex items-center gap-1.5"
                                title="View manual"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                </svg>
                                Manual
                              </a>
                            ) : (
                              <span className="text-white/40 text-xs">N/A</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-6 pt-6 border-t border-white/10">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn btn-outline btn-sm disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm text-white/60">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn btn-outline btn-sm disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
