"use client";

import { useState, useEffect, useRef } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import dynamic from "next/dynamic";
import { logger } from '@/lib/logger';

// Dynamically import Mapbox to avoid SSR issues
const MapboxMap = dynamic(() => import("@/components/employee/MapboxMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[500px] bg-white/5 rounded-xl flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
    </div>
  ),
});

interface ZipCode {
  id: string;
  zip_code: string;
  city?: string;
  state?: string;
  county?: string;
  notes?: string;
  added_at: string;
}

interface CustomPin {
  id: string;
  name: string;
  coordinates: [number, number];
}

export default function ServiceAreasPage() {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();
  const [zipCodes, setZipCodes] = useState<ZipCode[]>([]);
  const [customPins, setCustomPins] = useState<CustomPin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkAddModal, setShowBulkAddModal] = useState(false);
  const [bulkZipText, setBulkZipText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [zipListCollapsed, setZipListCollapsed] = useState(false);
  const [showImportExportMenu, setShowImportExportMenu] = useState(false);
  const [importing, setImporting] = useState(false);

  // Form state
  const [newZip, setNewZip] = useState({
    zip_code: "",
    city: "",
    state: "",
    county: "",
    notes: "",
  });

  const hasAccess = permissions?.service_areas_access !== "none";
  const canEdit =
    permissions?.service_areas_access === "write" ||
    permissions?.service_areas_access === "admin";
  const isAdmin = permissions?.service_areas_access === "admin";

  useEffect(() => {
    if (hasAccess) {
      loadZipCodes();
    }
  }, [hasAccess]);

  async function loadZipCodes() {
    try {
      const response = await fetch("/api/employee/service-areas");
      if (response.ok) {
        const data = await response.json();
        setZipCodes(data.zipCodes || []);
      } else {
        showToast("Failed to load service areas", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load service areas');
      showToast("Failed to load service areas", "error");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAddZip(e: React.FormEvent) {
    e.preventDefault();

    if (!newZip.zip_code || newZip.zip_code.length !== 5) {
      showToast("Please enter a valid 5-digit ZIP code", "error");
      return;
    }

    try {
      const response = await fetch("/api/employee/service-areas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newZip),
      });

      if (response.ok) {
        showToast("ZIP code added successfully", "success");
        setShowAddModal(false);
        setNewZip({ zip_code: "", city: "", state: "", county: "", notes: "" });
        loadZipCodes();
      } else {
        const data = await response.json();
        showToast(data.error || "Failed to add ZIP code", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to add ZIP code');
      showToast("Failed to add ZIP code", "error");
    }
  }

  async function handleDeleteZip(id: string) {
    if (!confirm("Are you sure you want to remove this ZIP code?")) return;

    try {
      const response = await fetch(`/api/employee/service-areas?id=${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        showToast("ZIP code removed successfully", "success");
        loadZipCodes();
      } else {
        showToast("Failed to remove ZIP code", "error");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to remove ZIP code');
      showToast("Failed to remove ZIP code", "error");
    }
  }

  const handleAddPin = (pin: Omit<CustomPin, "id">) => {
    const newPin: CustomPin = {
      id: Date.now().toString(),
      ...pin,
    };
    setCustomPins((prev) => [...prev, newPin]);
    showToast(`Pin "${pin.name}" added`, "success");
  };

  const handleRemovePin = (id: string) => {
    setCustomPins((prev) => prev.filter((pin) => pin.id !== id));
    showToast("Pin removed", "success");
  };

  const handleExportZipCodes = () => {
    const csv = ["ZIP Code,City,State,County,Notes"]
      .concat(
        zipCodes.map(
          (zip) =>
            `${zip.zip_code},${zip.city || ""},${zip.state || ""},${zip.county || ""},${zip.notes || ""}`
        )
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `service-areas-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("ZIP codes exported", "success");
    setShowImportExportMenu(false);
  };

  const handleImportZipCodes = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const lines = text.split("\n").slice(1); // Skip header
      let addedCount = 0;
      let skippedCount = 0;

      for (const line of lines) {
        const [zip_code, city, state, county, notes] = line.split(",");
        if (zip_code && zip_code.trim().length === 5) {
          // Check if ZIP already exists
          if (zipCodes.some((z) => z.zip_code === zip_code.trim())) {
            skippedCount++;
            continue;
          }

          const response = await fetch("/api/employee/service-areas", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              zip_code: zip_code.trim(),
              city: city?.trim() || "",
              state: state?.trim() || "",
              county: county?.trim() || "",
              notes: notes?.trim() || "",
            }),
          });

          if (response.ok) {
            addedCount++;
          }
        }
      }

      showToast(
        `Import complete: ${addedCount} added, ${skippedCount} skipped (duplicates)`,
        "success"
      );
      loadZipCodes();
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to import ZIP codes');
      showToast("Failed to import ZIP codes", "error");
    } finally {
      setImporting(false);
      setShowImportExportMenu(false);
      event.target.value = ""; // Reset file input
    }
  };

  const handleBulkAddZips = async () => {
    if (!bulkZipText.trim()) {
      showToast("Please enter ZIP codes", "error");
      return;
    }

    setImporting(true);
    try {
      // Extract all 5-digit numbers from the text
      const zipMatches = bulkZipText.match(/\b\d{5}\b/g);
      if (!zipMatches || zipMatches.length === 0) {
        showToast("No valid ZIP codes found", "error");
        setImporting(false);
        return;
      }

      const uniqueZips = [...new Set(zipMatches)];
      let addedCount = 0;
      let skippedCount = 0;

      for (const zip of uniqueZips) {
        // Check if ZIP already exists
        if (zipCodes.some((z) => z.zip_code === zip)) {
          skippedCount++;
          continue;
        }

        const response = await fetch("/api/employee/service-areas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            zip_code: zip,
            city: "",
            state: "",
            county: "",
            notes: "Bulk imported",
          }),
        });

        if (response.ok) {
          addedCount++;
        }
      }

      showToast(
        `Bulk import complete: ${addedCount} added, ${skippedCount} skipped (duplicates)`,
        "success"
      );
      setBulkZipText("");
      setShowBulkAddModal(false);
      loadZipCodes();
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to bulk add ZIP codes');
      showToast("Failed to bulk add ZIP codes", "error");
    } finally {
      setImporting(false);
    }
  };

  const filteredZipCodes = zipCodes.filter(
    (zip) =>
      zip.zip_code.includes(searchQuery) ||
      zip.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      zip.state?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!hasAccess) {
    return (
      <div className="text-center py-20">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="text-2xl font-semibold mb-2">Access Restricted</h2>
        <p className="text-white/60">
          You don&apos;t have permission to view service areas
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Service Areas</h1>
          <p className="text-white/60 mt-1">
            Manage ZIP codes and geographic coverage
          </p>
        </div>
        {canEdit && (
          <button
            onClick={() => setShowAddModal(true)}
            className="btn btn-primary"
          >
            + Add ZIP Code
          </button>
        )}
      </div>

      {/* Map View */}
      <div className="glass rounded-xl2 p-6">
        <h2 className="text-xl font-semibold mb-4">Coverage Map</h2>
        <MapboxMap
          zipCodes={zipCodes}
          customPins={customPins}
          onAddPin={canEdit ? handleAddPin : undefined}
          onRemovePin={canEdit ? handleRemovePin : undefined}
        />
      </div>

      {/* ZIP Codes List */}
      <div className="glass rounded-xl2 p-6">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setZipListCollapsed(!zipListCollapsed)}
            className="flex items-center gap-2 text-xl font-semibold hover:text-blue-400 transition"
          >
            <svg
              className={`w-5 h-5 transition-transform ${zipListCollapsed ? "-rotate-90" : ""}`}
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
            Approved ZIP Codes ({zipCodes.length})
          </button>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ZIP codes..."
              className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
            />
            {canEdit && (
              <div className="relative">
                <button
                  onClick={() => setShowImportExportMenu(!showImportExportMenu)}
                  className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition"
                  title="Import/Export"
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
                      d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
                    />
                  </svg>
                </button>

                {showImportExportMenu && (
                  <div className="absolute right-0 mt-2 w-48 glass rounded-xl border border-white/10 shadow-2xl overflow-hidden z-10">
                    <button
                      onClick={() => {
                        setShowBulkAddModal(true);
                        setShowImportExportMenu(false);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-white/5 transition text-sm"
                    >
                      ✍️ Bulk Paste
                    </button>
                    <label
                      className="block px-4 py-3 hover:bg-white/5 transition cursor-pointer"
                    >
                      <input
                        type="file"
                        accept=".csv"
                        onChange={handleImportZipCodes}
                        className="hidden"
                        disabled={importing}
                      />
                      <span className="text-sm">
                        {importing ? "Importing..." : "📥 Import CSV"}
                      </span>
                    </label>
                    <button
                      onClick={handleExportZipCodes}
                      className="w-full text-left px-4 py-3 hover:bg-white/5 transition text-sm"
                    >
                      📤 Export CSV
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {!zipListCollapsed && (
          <>
            {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          </div>
        ) : filteredZipCodes.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📍</div>
            <h3 className="text-xl font-semibold mb-2">No ZIP Codes Found</h3>
            <p className="text-white/60">
              {searchQuery
                ? "Try adjusting your search"
                : "Add ZIP codes to define your service area"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-white/10">
                <tr className="text-left">
                  <th className="pb-3 font-semibold">ZIP Code</th>
                  <th className="pb-3 font-semibold">City</th>
                  <th className="pb-3 font-semibold">State</th>
                  <th className="pb-3 font-semibold">County</th>
                  <th className="pb-3 font-semibold">Notes</th>
                  {isAdmin && <th className="pb-3 font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredZipCodes.map((zip) => (
                  <tr key={zip.id} className="hover:bg-white/5 transition">
                    <td className="py-4 font-mono font-medium">{zip.zip_code}</td>
                    <td className="py-4 text-white/70">{zip.city || "-"}</td>
                    <td className="py-4 text-white/70">{zip.state || "-"}</td>
                    <td className="py-4 text-white/70">{zip.county || "-"}</td>
                    <td className="py-4 text-white/70 text-sm">
                      {zip.notes || "-"}
                    </td>
                    {isAdmin && (
                      <td className="py-4">
                        <button
                          onClick={() => handleDeleteZip(zip.id)}
                          className="text-red-400 hover:text-red-300 text-sm"
                        >
                          Remove
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
          </>
        )}
      </div>

      {/* Bulk Add ZIP Modal */}
      {showBulkAddModal && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50"
          onClick={() => setShowBulkAddModal(false)}
        >
          <div
            className="glass rounded-xl2 p-6 max-w-2xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl font-semibold mb-4">Bulk Add ZIP Codes</h2>
            <p className="text-white/70 text-sm mb-4">
              Paste ZIP codes from any source. This will automatically extract all 5-digit ZIP codes and add them to your service area.
            </p>
            <textarea
              value={bulkZipText}
              onChange={(e) => setBulkZipText(e.target.value)}
              placeholder="Paste ZIP codes here... (e.g., 60601, 60602, 60603 or any text containing ZIP codes)"
              rows={10}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition resize-none font-mono text-sm"
            />
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowBulkAddModal(false);
                  setBulkZipText("");
                }}
                className="btn btn-outline flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkAddZips}
                disabled={importing || !bulkZipText.trim()}
                className="btn btn-primary flex-1"
              >
                {importing ? "Adding..." : "Add ZIP Codes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add ZIP Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="glass rounded-xl2 p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl font-semibold mb-4">Add ZIP Code</h2>
            <form onSubmit={handleAddZip} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  ZIP Code *
                </label>
                <input
                  type="text"
                  value={newZip.zip_code}
                  onChange={(e) =>
                    setNewZip({ ...newZip, zip_code: e.target.value })
                  }
                  maxLength={5}
                  pattern="[0-9]{5}"
                  required
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  placeholder="12345"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">City</label>
                <input
                  type="text"
                  value={newZip.city}
                  onChange={(e) => setNewZip({ ...newZip, city: e.target.value })}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  placeholder="City name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">State</label>
                <input
                  type="text"
                  value={newZip.state}
                  onChange={(e) =>
                    setNewZip({ ...newZip, state: e.target.value.toUpperCase() })
                  }
                  maxLength={2}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  placeholder="CA"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">County</label>
                <input
                  type="text"
                  value={newZip.county}
                  onChange={(e) =>
                    setNewZip({ ...newZip, county: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  placeholder="County name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Notes</label>
                <textarea
                  value={newZip.notes}
                  onChange={(e) =>
                    setNewZip({ ...newZip, notes: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition resize-none"
                  placeholder="Additional notes..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn btn-outline flex-1"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  Add ZIP Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
