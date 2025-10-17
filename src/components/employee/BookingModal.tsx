"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface Customer {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
}

interface Address {
  id: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zip: string;
  lat?: number;
  lng?: number;
}

interface Booking {
  id?: string;
  customer_id: string;
  address_id?: string;
  service_category: string;
  subservices?: string[];
  description?: string;
  scheduled_start: string;
  scheduled_end: string;
  tech_ids: string[];
  primary_tech_id?: string;
  is_emergency: boolean;
  priority?: number;
  estimated_cost?: number;
  internal_notes?: string;
  customer_notes?: string;
  status?: string;
  customer?: Customer;
  address?: Address;
}

interface Technician {
  id: string;
  first_name: string;
  last_name: string;
}

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking?: Booking | null;
  initialStart?: Date;
  initialEnd?: Date;
  onSave?: () => void;
}

const SERVICE_CATEGORIES = [
  { value: "heating", label: "Heating" },
  { value: "cooling", label: "Cooling" },
  { value: "mini_split", label: "Mini Split" },
  { value: "humidifier", label: "Humidifier" },
  { value: "maintenance", label: "Maintenance" },
  { value: "installation", label: "Installation" },
  { value: "other", label: "Other" },
];

export function BookingModal({
  isOpen,
  onClose,
  booking,
  initialStart,
  initialEnd,
  onSave,
}: BookingModalProps) {
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [formData, setFormData] = useState<Partial<Booking>>({
    service_category: "maintenance",
    subservices: [],
    tech_ids: [],
    is_emergency: false,
    priority: 5,
  });

  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerAddresses, setCustomerAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Availability checking
  const [availability, setAvailability] = useState<{
    available: boolean;
    conflicts: string[];
    available_techs: string[];
    suggested_times: Array<{ start: string; end: string }>;
    rules?: any;
  } | null>(null);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);

  const canEdit =
    permissions?.calendar_access === "write" || permissions?.calendar_access === "admin";
  const isViewOnly = !canEdit || Boolean(booking && booking.status === "completed");

  // Load technicians
  useEffect(() => {
    async function loadTechnicians() {
      try {
        const response = await fetch("/api/employee/technicians");
        if (response.ok) {
          const data = await response.json();
          setTechnicians(data);
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load technicians');
      }
    }

    if (isOpen) {
      loadTechnicians();
    }
  }, [isOpen]);

  // Search customers
  useEffect(() => {
    async function searchCustomers() {
      if (searchQuery.length < 2) {
        setCustomers([]);
        return;
      }

      try {
        const response = await fetch(
          `/api/employee/customers/search?q=${encodeURIComponent(searchQuery)}`
        );
        if (response.ok) {
          const data = await response.json();
          setCustomers(data);
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to search customers');
      }
    }

    const debounce = setTimeout(searchCustomers, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  // Load customer addresses when customer is selected
  useEffect(() => {
    async function loadAddresses() {
      if (!selectedCustomer) return;

      try {
        const response = await fetch(`/api/employee/customers/${selectedCustomer.id}/addresses`);
        if (response.ok) {
          const data = await response.json();
          setCustomerAddresses(data);
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load addresses');
      }
    }

    loadAddresses();
  }, [selectedCustomer]);

  // Initialize form data
  useEffect(() => {
    if (booking) {
      setFormData(booking);
      if (booking.customer) {
        setSelectedCustomer(booking.customer as Customer);
        setSearchQuery(`${booking.customer.first_name} ${booking.customer.last_name}`);
      }
    } else if (initialStart && initialEnd) {
      setFormData((prev) => ({
        ...prev,
        scheduled_start: initialStart.toISOString(),
        scheduled_end: initialEnd.toISOString(),
      }));
    }
  }, [booking, initialStart, initialEnd]);

  // Check availability when service, date, or techs change
  useEffect(() => {
    async function checkAvailability() {
      if (
        !formData.service_category ||
        !formData.scheduled_start ||
        !formData.scheduled_end ||
        isViewOnly
      ) {
        setAvailability(null);
        return;
      }

      setIsCheckingAvailability(true);

      try {
        const params = new URLSearchParams({
          service_category: formData.service_category,
          start: formData.scheduled_start,
          end: formData.scheduled_end,
        });

        // If techs are selected, check their availability
        if (formData.tech_ids && formData.tech_ids.length > 0) {
          params.append("tech_ids", formData.tech_ids.join(","));
        }

        const response = await fetch(`/api/employee/availability?${params}`);

        if (response.ok) {
          const data = await response.json();
          setAvailability(data);
        } else {
          logger.error("Failed to check availability");
          setAvailability(null);
        }
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Availability check error');
        setAvailability(null);
      } finally {
        setIsCheckingAvailability(false);
      }
    }

    // Debounce the availability check
    const debounce = setTimeout(checkAvailability, 500);
    return () => clearTimeout(debounce);
  }, [
    formData.service_category,
    formData.scheduled_start,
    formData.scheduled_end,
    formData.tech_ids,
    isViewOnly,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.customer_id) {
      showToast("Please select a customer", "error");
      return;
    }

    if (!formData.scheduled_start || !formData.scheduled_end) {
      showToast("Please select start and end times", "error");
      return;
    }

    setIsLoading(true);

    try {
      const url = booking?.id
        ? `/api/employee/bookings/${booking.id}`
        : "/api/employee/bookings";

      const method = booking?.id ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to save booking");
      }

      showToast(
        booking?.id ? "Booking updated successfully" : "Booking created successfully",
        "success"
      );

      if (onSave) {
        onSave();
      }

      onClose();
    } catch (error: any) {
      showToast(error.message || "Failed to save booking", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!booking?.id) return;

    if (!confirm("Are you sure you want to cancel this booking?")) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`/api/employee/bookings/${booking.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to cancel booking");
      }

      showToast("Booking cancelled successfully", "success");

      if (onSave) {
        onSave();
      }

      onClose();
    } catch (error: any) {
      showToast(error.message || "Failed to cancel booking", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const selectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setFormData((prev) => ({ ...prev, customer_id: customer.id }));
    setSearchQuery(`${customer.first_name} ${customer.last_name}`);
    setCustomers([]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass rounded-xl2 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 glass border-b border-white/10 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">
            {booking?.id ? "Edit Booking" : "New Booking"}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/10 transition flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Customer Search */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Customer *</label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, phone, or email..."
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                disabled={isViewOnly}
              />

              {/* Customer Search Results */}
              {customers.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 glass rounded-xl border border-white/10 shadow-2xl max-h-60 overflow-y-auto z-10">
                  {customers.map((customer) => (
                    <button
                      key={customer.id}
                      type="button"
                      onClick={() => selectCustomer(customer)}
                      className="w-full px-4 py-3 text-left hover:bg-white/5 transition border-b border-white/5 last:border-0"
                    >
                      <p className="font-medium">
                        {customer.first_name} {customer.last_name}
                      </p>
                      <p className="text-sm text-white/60">
                        {customer.email || customer.phone}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedCustomer && (
              <div className="glass rounded-xl p-3 flex items-center justify-between">
                <Link
                  href={`/employee/clients/${selectedCustomer.id}`}
                  target="_blank"
                  className="flex-1 hover:bg-white/5 -m-3 p-3 rounded-xl transition"
                >
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-blue-400 hover:text-blue-300 transition">
                      {selectedCustomer.first_name} {selectedCustomer.last_name}
                    </p>
                    <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </div>
                  <p className="text-sm text-white/60 mt-1">
                    {selectedCustomer.email || selectedCustomer.phone}
                  </p>
                </Link>
                {!isViewOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCustomer(null);
                      setFormData((prev) => ({ ...prev, customer_id: undefined }));
                      setSearchQuery("");
                    }}
                    className="text-red-400 hover:text-red-300 text-sm ml-3"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Address Selection */}
          {selectedCustomer && customerAddresses.length > 0 && (
            <div className="space-y-2">
              <label className="block text-sm font-medium">Service Address</label>
              <select
                value={formData.address_id || ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, address_id: e.target.value }))
                }
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                disabled={isViewOnly}
              >
                <option value="">Select address</option>
                {customerAddresses.map((address) => (
                  <option key={address.id} value={address.id}>
                    {address.line1}, {address.city}, {address.state} {address.zip}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {/* Start Time */}
            <div className="space-y-2">
              <label className="block text-sm font-medium">Start Time *</label>
              <input
                type="datetime-local"
                value={
                  formData.scheduled_start
                    ? new Date(formData.scheduled_start).toISOString().slice(0, 16)
                    : ""
                }
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    scheduled_start: new Date(e.target.value).toISOString(),
                  }))
                }
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                disabled={isViewOnly}
                required
              />
            </div>

            {/* End Time */}
            <div className="space-y-2">
              <label className="block text-sm font-medium">End Time *</label>
              <input
                type="datetime-local"
                value={
                  formData.scheduled_end
                    ? new Date(formData.scheduled_end).toISOString().slice(0, 16)
                    : ""
                }
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    scheduled_end: new Date(e.target.value).toISOString(),
                  }))
                }
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                disabled={isViewOnly}
                required
              />
            </div>
          </div>

          {/* Service Category with Emergency Checkbox */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Service Type *</label>
            <div className="flex items-center gap-3">
              <select
                value={formData.service_category || ""}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, service_category: e.target.value as any }))
                }
                className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                disabled={isViewOnly}
                required
              >
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>

              {/* Emergency Checkbox */}
              <label className="flex items-center gap-2 px-4 py-3 glass rounded-xl cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={formData.is_emergency || false}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, is_emergency: e.target.checked }))
                  }
                  disabled={isViewOnly}
                  className="rounded"
                />
                <span className="text-sm font-medium">Emergency</span>
              </label>
            </div>
          </div>

          {/* Availability Indicator */}
          {!isViewOnly && formData.scheduled_start && formData.scheduled_end && (
            <div className="space-y-2">
              {isCheckingAvailability ? (
                <div className="glass rounded-xl p-4 flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span className="text-sm text-white/70">Checking availability...</span>
                </div>
              ) : availability ? (
                <div
                  className={`rounded-xl p-4 border-2 ${
                    availability.available
                      ? "bg-green-500/10 border-green-500/50"
                      : "bg-yellow-500/10 border-yellow-500/50"
                  }`}
                >
                  {/* Status */}
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl">
                      {availability.available ? "✓" : "⚠️"}
                    </span>
                    <span className="font-semibold">
                      {availability.available
                        ? "Time slot is available"
                        : "Time slot has conflicts"}
                    </span>
                  </div>

                  {/* Rules Info */}
                  {availability.rules && (
                    <div className="text-sm text-white/70 mb-3">
                      <p>
                        Service requires {availability.rules.min_techs_required} technician(s)
                        {availability.rules.requires_certified_tech && " (certified)"}
                      </p>
                      <p>
                        Default duration: {availability.rules.default_duration_minutes} minutes
                      </p>
                    </div>
                  )}

                  {/* Available Techs */}
                  {availability.available_techs.length > 0 && (
                    <div className="mb-3">
                      <p className="text-sm font-medium mb-2">
                        Available Technicians ({availability.available_techs.length}):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {technicians
                          .filter((t) => availability.available_techs.includes(t.id))
                          .map((tech) => (
                            <span
                              key={tech.id}
                              className="px-2 py-1 bg-white/10 rounded-lg text-xs"
                            >
                              {tech.first_name} {tech.last_name}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Conflicts */}
                  {availability.conflicts.length > 0 && (
                    <div className="mb-3">
                      <p className="text-sm font-medium mb-2 text-yellow-400">Conflicts:</p>
                      <ul className="list-disc list-inside text-sm text-white/80 space-y-1">
                        {availability.conflicts.map((conflict, idx) => (
                          <li key={idx}>{conflict}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Suggested Times */}
                  {availability.suggested_times.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">Suggested alternative times:</p>
                      <div className="space-y-2">
                        {availability.suggested_times.map((suggestion, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setFormData((prev) => ({
                                ...prev,
                                scheduled_start: suggestion.start,
                                scheduled_end: suggestion.end,
                              }));
                            }}
                            className="w-full px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm text-left transition"
                          >
                            {new Date(suggestion.start).toLocaleString()} -{" "}
                            {new Date(suggestion.end).toLocaleTimeString()}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Technicians */}
          <div className="space-y-2">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium">Assign Technicians</label>
              {!isViewOnly &&
                availability &&
                availability.available_techs.length > 0 &&
                (!formData.tech_ids || formData.tech_ids.length === 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({
                        ...prev,
                        tech_ids: availability.available_techs.slice(
                          0,
                          availability.rules?.max_techs_allowed || 2
                        ),
                      }));
                    }}
                    className="text-sm text-blue-400 hover:text-blue-300 transition"
                  >
                    Auto-assign available techs
                  </button>
                )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
              {technicians.map((tech) => (
                <label
                  key={tech.id}
                  className="flex items-center gap-2 px-3 py-2 glass rounded-xl cursor-pointer hover:bg-white/5 transition"
                >
                  <input
                    type="checkbox"
                    checked={formData.tech_ids?.includes(tech.id) || false}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setFormData((prev) => ({
                        ...prev,
                        tech_ids: checked
                          ? [...(prev.tech_ids || []), tech.id]
                          : (prev.tech_ids || []).filter((id) => id !== tech.id),
                      }));
                    }}
                    disabled={isViewOnly}
                    className="rounded"
                  />
                  <span className="text-sm">
                    {tech.first_name} {tech.last_name}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Description</label>
            <textarea
              value={formData.description || ""}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Service details..."
              rows={3}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition resize-none"
              disabled={isViewOnly}
            />
          </div>

          {/* Estimated Cost */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Estimated Cost</label>
            <input
              type="number"
              value={formData.estimated_cost || ""}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  estimated_cost: parseFloat(e.target.value),
                }))
              }
              placeholder="0.00"
              step="0.01"
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
              disabled={isViewOnly}
            />
          </div>

          {/* Internal Notes */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Internal Notes</label>
            <textarea
              value={formData.internal_notes || ""}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, internal_notes: e.target.value }))
              }
              placeholder="Notes visible to staff only..."
              rows={2}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition resize-none"
              disabled={isViewOnly}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t border-white/10">
            {!isViewOnly && booking?.id && permissions?.can_delete_records && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isLoading}
                className="btn btn-outline text-red-400 border-red-400 hover:bg-red-400/10"
              >
                Cancel Booking
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="btn btn-outline"
            >
              {isViewOnly ? "Close" : "Cancel"}
            </button>

            {!isViewOnly && (
              <button
                type="submit"
                disabled={isLoading}
                className="btn btn-primary disabled:opacity-50"
              >
                {isLoading ? "Saving..." : booking?.id ? "Update" : "Create"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
