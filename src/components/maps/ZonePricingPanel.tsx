"use client";

import { useState } from "react";

interface Zone {
  id: string;
  name: string;
  description?: string;
  zone_type: string;
  base_fee: number;
  per_mile_fee: number;
  minimum_fee: number;
  distance_tier_1_miles: number;
  distance_tier_1_fee: number;
  distance_tier_2_miles: number;
  distance_tier_2_fee: number;
  distance_tier_3_miles: number;
  distance_tier_3_fee: number;
  priority: number;
  requires_approval: boolean;
  max_daily_jobs?: number;
  is_active: boolean;
}

interface ZonePricingPanelProps {
  zones: Zone[];
  onZoneCreate?: (zone: Partial<Zone>) => void;
  onZoneUpdate?: (id: string, zone: Partial<Zone>) => void;
  onZoneDelete?: (id: string) => void;
}

const ZONE_TYPES = [
  { value: "standard", label: "Standard", color: "#3b82f6" },
  { value: "premium", label: "Premium", color: "#10b981" },
  { value: "extended", label: "Extended", color: "#f59e0b" },
  { value: "custom", label: "Custom", color: "#8b5cf6" },
];

export default function ZonePricingPanel({
  zones,
  onZoneCreate,
  onZoneUpdate,
  onZoneDelete,
}: ZonePricingPanelProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingZone, setEditingZone] = useState<string | null>(null);
  const [expandedZone, setExpandedZone] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Zone>>({
    name: "",
    description: "",
    zone_type: "standard",
    base_fee: 0,
    per_mile_fee: 0,
    minimum_fee: 0,
    distance_tier_1_miles: 5,
    distance_tier_1_fee: 0,
    distance_tier_2_miles: 10,
    distance_tier_2_fee: 25,
    distance_tier_3_miles: 20,
    distance_tier_3_fee: 50,
    priority: 1,
    requires_approval: false,
    is_active: true,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingZone) {
      if (onZoneUpdate) {
        onZoneUpdate(editingZone, formData);
      }
      setEditingZone(null);
    } else {
      if (onZoneCreate) {
        onZoneCreate(formData);
      }
      setShowAddForm(false);
    }

    // Reset form
    setFormData({
      name: "",
      description: "",
      zone_type: "standard",
      base_fee: 0,
      per_mile_fee: 0,
      minimum_fee: 0,
      distance_tier_1_miles: 5,
      distance_tier_1_fee: 0,
      distance_tier_2_miles: 10,
      distance_tier_2_fee: 25,
      distance_tier_3_miles: 20,
      distance_tier_3_fee: 50,
      priority: 1,
      requires_approval: false,
      is_active: true,
    });
  };

  const handleEdit = (zone: Zone) => {
    setEditingZone(zone.id);
    setFormData(zone);
    setShowAddForm(true);
  };

  const handleCancel = () => {
    setShowAddForm(false);
    setEditingZone(null);
    setFormData({
      name: "",
      description: "",
      zone_type: "standard",
      base_fee: 0,
      per_mile_fee: 0,
      minimum_fee: 0,
      distance_tier_1_miles: 5,
      distance_tier_1_fee: 0,
      distance_tier_2_miles: 10,
      distance_tier_2_fee: 25,
      distance_tier_3_miles: 20,
      distance_tier_3_fee: 50,
      priority: 1,
      requires_approval: false,
      is_active: true,
    });
  };

  const getZoneColor = (zoneType: string) => {
    const type = ZONE_TYPES.find((t) => t.value === zoneType);
    return type?.color || "#3b82f6";
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Service Area Zones</h3>
          <p className="text-sm text-white/60 mt-1">
            Configure pricing tiers for different service areas
          </p>
        </div>
        {!showAddForm && onZoneCreate && (
          <button
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition"
          >
            + Add Zone
          </button>
        )}
      </div>

      {/* Zone List */}
      <div className="space-y-3">
        {zones.map((zone) => (
          <div
            key={zone.id}
            className="glass rounded-xl p-4 border border-white/10"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: getZoneColor(zone.zone_type) }}
                  />
                  <h4 className="font-semibold">{zone.name}</h4>
                  <span className="text-xs px-2 py-1 bg-white/10 rounded-full">
                    {zone.zone_type}
                  </span>
                  {zone.requires_approval && (
                    <span className="text-xs px-2 py-1 bg-orange-500/20 text-orange-400 rounded-full">
                      Requires Approval
                    </span>
                  )}
                </div>

                {zone.description && (
                  <p className="text-sm text-white/70 mb-3">
                    {zone.description}
                  </p>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-white/60">Base Fee:</span>
                    <span className="ml-2 font-medium">
                      ${zone.base_fee.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-white/60">Per Mile:</span>
                    <span className="ml-2 font-medium">
                      ${zone.per_mile_fee.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-white/60">Minimum:</span>
                    <span className="ml-2 font-medium">
                      ${zone.minimum_fee.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-white/60">Priority:</span>
                    <span className="ml-2 font-medium">{zone.priority}</span>
                  </div>
                </div>

                {/* Expandable Distance Tiers */}
                {expandedZone === zone.id && (
                  <div className="mt-4 pt-4 border-t border-white/10 space-y-2">
                    <h5 className="text-sm font-semibold mb-2">
                      Distance Tiers
                    </h5>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div className="bg-white/5 p-3 rounded-lg">
                        <div className="text-white/60 text-xs mb-1">
                          Tier 1 (0-{zone.distance_tier_1_miles}mi)
                        </div>
                        <div className="font-medium">
                          ${zone.distance_tier_1_fee.toFixed(2)}
                        </div>
                      </div>
                      <div className="bg-white/5 p-3 rounded-lg">
                        <div className="text-white/60 text-xs mb-1">
                          Tier 2 ({zone.distance_tier_1_miles}-
                          {zone.distance_tier_2_miles}mi)
                        </div>
                        <div className="font-medium">
                          ${zone.distance_tier_2_fee.toFixed(2)}
                        </div>
                      </div>
                      <div className="bg-white/5 p-3 rounded-lg">
                        <div className="text-white/60 text-xs mb-1">
                          Tier 3 ({zone.distance_tier_2_miles}+mi)
                        </div>
                        <div className="font-medium">
                          ${zone.distance_tier_3_fee.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 ml-4">
                <button
                  onClick={() =>
                    setExpandedZone(
                      expandedZone === zone.id ? null : zone.id
                    )
                  }
                  className="text-sm text-blue-400 hover:text-blue-300"
                >
                  {expandedZone === zone.id ? "Less" : "More"}
                </button>
                {onZoneUpdate && (
                  <button
                    onClick={() => handleEdit(zone)}
                    className="text-sm text-blue-400 hover:text-blue-300"
                  >
                    Edit
                  </button>
                )}
                {onZoneDelete && (
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          `Are you sure you want to delete "${zone.name}"?`
                        )
                      ) {
                        onZoneDelete(zone.id);
                      }
                    }}
                    className="text-sm text-red-400 hover:text-red-300"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="glass rounded-xl p-6 border border-white/10">
          <h4 className="text-lg font-semibold mb-4">
            {editingZone ? "Edit Zone" : "Add New Zone"}
          </h4>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Zone Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  placeholder="e.g., Premium Downtown"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Zone Type
                </label>
                <select
                  value={formData.zone_type}
                  onChange={(e) =>
                    setFormData({ ...formData, zone_type: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                >
                  {ZONE_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={2}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition resize-none"
                placeholder="Optional description..."
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Base Fee ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.base_fee}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      base_fee: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Per Mile Fee ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.per_mile_fee}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      per_mile_fee: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Minimum Fee ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.minimum_fee}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      minimum_fee: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                />
              </div>
            </div>

            {/* Distance Tiers */}
            <div className="border-t border-white/10 pt-4">
              <h5 className="text-sm font-semibold mb-3">Distance Tiers</h5>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Tier 1 Miles
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.distance_tier_1_miles}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        distance_tier_1_miles: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Tier 1 Fee ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.distance_tier_1_fee}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        distance_tier_1_fee: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Tier 2 Miles
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.distance_tier_2_miles}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        distance_tier_2_miles: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Tier 2 Fee ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.distance_tier_2_fee}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        distance_tier_2_fee: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Tier 3 Miles
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.distance_tier_3_miles}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        distance_tier_3_miles: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Tier 3 Fee ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.distance_tier_3_fee}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        distance_tier_3_fee: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>
              </div>
            </div>

            {/* Additional Settings */}
            <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Priority
                </label>
                <input
                  type="number"
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      priority: parseInt(e.target.value) || 1,
                    })
                  }
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                />
                <p className="text-xs text-white/60 mt-1">
                  Higher priority zones are checked first
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Max Daily Jobs
                </label>
                <input
                  type="number"
                  value={formData.max_daily_jobs || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      max_daily_jobs: e.target.value
                        ? parseInt(e.target.value)
                        : undefined,
                    })
                  }
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  placeholder="Optional limit"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.requires_approval}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      requires_approval: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm">Requires Approval</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) =>
                    setFormData({ ...formData, is_active: e.target.checked })
                  }
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm">Active</span>
              </label>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={handleCancel}
                className="flex-1 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg font-medium transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition"
              >
                {editingZone ? "Update Zone" : "Create Zone"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Empty state */}
      {zones.length === 0 && !showAddForm && (
        <div className="text-center py-12 glass rounded-xl border border-white/10">
          <div className="text-4xl mb-3">🎯</div>
          <h4 className="text-lg font-semibold mb-2">No Zones Created</h4>
          <p className="text-sm text-white/60 mb-4">
            Create pricing zones to organize your service areas
          </p>
        </div>
      )}
    </div>
  );
}
