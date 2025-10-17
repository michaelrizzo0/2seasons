"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { formatPhone, formatDate, formatCurrency } from "@/lib/format";
import { StatusBadge, EquipmentBadge, EmptyState, LoadingSpinner, InfoCard, MessageBox } from "@/components/ui";
import { logger } from '@/lib/logger';

interface ClientNote {
  id: string;
  note: string;
  created_at: string;
  created_by: string;
  created_by_name?: string;
}

interface Customer {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  customer_since: string;
  notes?: string;
  tags: string[];
  opted_in_sms: boolean;
  opted_in_email: boolean;
  addresses: any[];
  equipment: any[];
  work_history: any[];
  client_notes?: ClientNote[];
  invoices?: any[];
}

export default function ClientProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { permissions } = useEmployeeAuth();
  const { showToast } = useToast();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "equipment" | "history" | "invoices" | "timeline">("overview");
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Customer>>({});

  // Notes state
  const [newNote, setNewNote] = useState("");
  const [isAddingNote, setIsAddingNote] = useState(false);

  // Equipment state
  const [isAddingEquipment, setIsAddingEquipment] = useState(false);
  const [newEquipment, setNewEquipment] = useState({
    equipment_type: "furnace",
    brand: "",
    model_number: "",
    serial_number: "",
    installation_date: "",
    warranty_end: "",
    filter_size: "",
    notes: ""
  });

  const canWrite = permissions?.client_database_access === "write" || permissions?.client_database_access === "admin";
  const canDelete = permissions?.can_delete_records;

  useEffect(() => {
    loadCustomer();
  }, [params.id]);

  async function loadCustomer() {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/employee/clients/${params.id}`);

      if (!response.ok) {
        throw new Error("Failed to load client");
      }

      const data = await response.json();
      setCustomer(data);
      setEditForm(data);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load client');
      showToast("Failed to load client", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const handleSave = async () => {
    try {
      const response = await fetch(`/api/employee/clients/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });

      if (!response.ok) {
        throw new Error("Failed to update client");
      }

      showToast("Client updated successfully", "success");
      setIsEditing(false);
      loadCustomer();
    } catch (error) {
      showToast("Failed to update client", "error");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this client? This action cannot be undone.")) {
      return;
    }

    try {
      const response = await fetch(`/api/employee/clients/${params.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete client");
      }

      showToast("Client deleted successfully", "success");
      router.push("/employee/clients");
    } catch (error) {
      showToast("Failed to delete client", "error");
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;

    setIsAddingNote(true);
    try {
      const response = await fetch(`/api/employee/clients/${params.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: newNote }),
      });

      if (!response.ok) {
        throw new Error("Failed to add note");
      }

      showToast("Note added successfully", "success");
      setNewNote("");
      loadCustomer();
    } catch (error) {
      showToast("Failed to add note", "error");
    } finally {
      setIsAddingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm("Are you sure you want to delete this note?")) {
      return;
    }

    try {
      const response = await fetch(`/api/employee/clients/${params.id}/notes/${noteId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete note");
      }

      showToast("Note deleted successfully", "success");
      loadCustomer();
    } catch (error) {
      showToast("Failed to delete note", "error");
    }
  };

  const handleAddEquipment = async () => {
    if (!newEquipment.brand || !newEquipment.model_number) {
      showToast("Brand and model number are required", "error");
      return;
    }

    setIsAddingEquipment(true);
    try {
      const response = await fetch(`/api/employee/clients/${params.id}/equipment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newEquipment),
      });

      if (!response.ok) {
        throw new Error("Failed to add equipment");
      }

      showToast("Equipment added successfully", "success");
      setNewEquipment({
        equipment_type: "furnace",
        brand: "",
        model_number: "",
        serial_number: "",
        installation_date: "",
        warranty_end: "",
        filter_size: "",
        notes: ""
      });
      loadCustomer();
    } catch (error) {
      showToast("Failed to add equipment", "error");
    } finally {
      setIsAddingEquipment(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" label="Loading client profile..." />
      </div>
    );
  }

  if (!customer) {
    return (
      <EmptyState
        icon="👤"
        title="Client not found"
        description="The client you're looking for doesn't exist"
        action={{
          label: "Back to Clients",
          onClick: () => router.push("/employee/clients")
        }}
      />
    );
  }

  const initials = `${customer.first_name[0]}${customer.last_name[0]}`.toUpperCase();

  // Calculate stats
  const totalSpent = customer.work_history?.reduce((sum, work) => sum + (work.amount || 0), 0) || 0;
  const completedJobs = customer.work_history?.filter(w => w.payment_status === "paid").length || 0;
  const equipmentCount = customer.equipment?.length || 0;
  const unpaidInvoices = customer.work_history?.filter(w => w.payment_status === "unpaid").length || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Link href="/employee/clients" className="btn btn-outline">
            ← Back
          </Link>
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-2xl font-semibold">
            {initials}
          </div>
          <div>
            <h1 className="text-3xl font-semibold">
              {customer.first_name} {customer.last_name}
            </h1>
            <p className="text-white/60 mt-1">
              Customer since {formatDate(customer.customer_since)}
            </p>
          </div>
        </div>

        {canWrite && !isEditing && (
          <div className="flex gap-2">
            <button onClick={() => setIsEditing(true)} className="btn btn-primary">
              Edit Client
            </button>
            {canDelete && (
              <button onClick={handleDelete} className="btn btn-outline text-red-400 border-red-400 hover:bg-red-400/10">
                Delete
              </button>
            )}
          </div>
        )}

        {isEditing && (
          <div className="flex gap-2">
            <button onClick={() => setIsEditing(false)} className="btn btn-outline">
              Cancel
            </button>
            <button onClick={handleSave} className="btn btn-primary">
              Save Changes
            </button>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <InfoCard
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          value={formatCurrency(totalSpent)}
          label="Total Spent"
          color="green"
        />

        <InfoCard
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          }
          value={completedJobs}
          label="Completed Jobs"
          color="blue"
        />

        <InfoCard
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          }
          value={equipmentCount}
          label="Equipment"
          color="purple"
        />

        <InfoCard
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
            </svg>
          }
          value={unpaidInvoices}
          label="Unpaid Invoices"
          color={unpaidInvoices > 0 ? "orange" : "green"}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10 overflow-x-auto">
        {[
          { id: "overview", label: "Overview", icon: "📋" },
          { id: "equipment", label: "Equipment", icon: "🔧" },
          { id: "history", label: "Work History", icon: "📝" },
          { id: "invoices", label: "Invoices", icon: "💰" },
          { id: "timeline", label: "Timeline", icon: "⏱️" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-6 py-3 font-medium transition border-b-2 whitespace-nowrap flex items-center gap-2 ${
              activeTab === tab.id
                ? "border-blue-500 text-white"
                : "border-transparent text-white/60 hover:text-white"
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Contact Information */}
          <div className="glass rounded-xl2 p-6 space-y-4">
            <h2 className="text-xl font-semibold mb-4">Contact Information</h2>

            {isEditing ? (
              <>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-white/90">First Name</label>
                  <input
                    type="text"
                    value={editForm.first_name || ""}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-white/90">Last Name</label>
                  <input
                    type="text"
                    value={editForm.last_name || ""}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-white/90">Email</label>
                  <input
                    type="email"
                    value={editForm.email || ""}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-white/90">Phone</label>
                  <input
                    type="tel"
                    value={editForm.phone || ""}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editForm.opted_in_email || false}
                      onChange={(e) => setEditForm({ ...editForm, opted_in_email: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Email notifications</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editForm.opted_in_sms || false}
                      onChange={(e) => setEditForm({ ...editForm, opted_in_sms: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">SMS notifications</span>
                  </label>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between py-3 border-b border-white/5">
                  <span className="text-white/60">Email</span>
                  <span className="font-medium">{customer.email || "Not provided"}</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-white/5">
                  <span className="text-white/60">Phone</span>
                  <span className="font-medium">{customer.phone ? formatPhone(customer.phone) : "Not provided"}</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-white/5">
                  <span className="text-white/60">Email Notifications</span>
                  <span className={customer.opted_in_email ? "text-green-400" : "text-red-400"}>
                    {customer.opted_in_email ? "✓ Enabled" : "✕ Disabled"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-white/60">SMS Notifications</span>
                  <span className={customer.opted_in_sms ? "text-green-400" : "text-red-400"}>
                    {customer.opted_in_sms ? "✓ Enabled" : "✕ Disabled"}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Addresses */}
          <div className="glass rounded-xl2 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Addresses</h2>
              {canWrite && (
                <button className="btn btn-outline btn--sm">+ Add</button>
              )}
            </div>

            {!customer.addresses || customer.addresses.length === 0 ? (
              <EmptyState
                icon="📍"
                title="No addresses"
                description="Add service addresses for this client"
              />
            ) : (
              <div className="space-y-3">
                {customer.addresses.map((address) => (
                  <div key={address.id} className="glass rounded-xl p-4">
                    {address.is_primary && (
                      <span className="inline-block px-2 py-1 bg-blue-500/20 text-blue-300 text-xs rounded mb-2">
                        Primary
                      </span>
                    )}
                    <p className="font-medium">{address.line1}</p>
                    {address.line2 && <p className="text-sm text-white/70">{address.line2}</p>}
                    <p className="text-sm text-white/70">
                      {address.city}, {address.state} {address.zip}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notes Section - Enhanced */}
          <div className="glass rounded-xl2 p-6 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Notes</h2>
              <span className="text-sm text-white/60">
                {customer.client_notes?.length || 0} notes
              </span>
            </div>

            {canWrite && (
              <div className="mb-6">
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  rows={3}
                  placeholder="Add a new note about this client..."
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition resize-none"
                />
                <div className="flex justify-end mt-2">
                  <button
                    onClick={handleAddNote}
                    disabled={!newNote.trim() || isAddingNote}
                    className="btn btn-primary btn--sm"
                  >
                    {isAddingNote ? "Adding..." : "Add Note"}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {!customer.client_notes || customer.client_notes.length === 0 ? (
                <EmptyState
                  icon="📝"
                  title="No notes yet"
                  description="Add notes to track important information about this client"
                />
              ) : (
                customer.client_notes.map((note) => (
                  <div key={note.id} className="glass rounded-xl p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-white/90 flex-1 whitespace-pre-wrap">{note.note}</p>
                      {canWrite && (
                        <button
                          onClick={() => handleDeleteNote(note.id)}
                          className="text-red-400 hover:text-red-300 transition flex-shrink-0"
                          aria-label="Delete note"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-3 text-xs text-white/50">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>{note.created_by_name || "Unknown"}</span>
                      <span>•</span>
                      <span>{formatDate(note.created_at)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "equipment" && (
        <div className="space-y-6">
          {/* Add Equipment Form */}
          {canWrite && (
            <div className="glass rounded-xl2 p-6">
              <h3 className="text-lg font-semibold mb-4">Add New Equipment</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium">Equipment Type *</label>
                  <select
                    value={newEquipment.equipment_type}
                    onChange={(e) => setNewEquipment({ ...newEquipment, equipment_type: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  >
                    <option value="furnace" className="bg-gray-900">Furnace</option>
                    <option value="air_conditioner" className="bg-gray-900">Air Conditioner</option>
                    <option value="heat_pump" className="bg-gray-900">Heat Pump</option>
                    <option value="mini_split" className="bg-gray-900">Mini Split</option>
                    <option value="humidifier" className="bg-gray-900">Humidifier</option>
                    <option value="thermostat" className="bg-gray-900">Thermostat</option>
                    <option value="other" className="bg-gray-900">Other</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium">Brand *</label>
                  <input
                    type="text"
                    value={newEquipment.brand}
                    onChange={(e) => setNewEquipment({ ...newEquipment, brand: e.target.value })}
                    placeholder="e.g., Carrier, Trane, Lennox"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium">Model Number *</label>
                  <input
                    type="text"
                    value={newEquipment.model_number}
                    onChange={(e) => setNewEquipment({ ...newEquipment, model_number: e.target.value })}
                    placeholder="e.g., CA1836C1"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium">Serial Number</label>
                  <input
                    type="text"
                    value={newEquipment.serial_number}
                    onChange={(e) => setNewEquipment({ ...newEquipment, serial_number: e.target.value })}
                    placeholder="Optional"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium">Installation Date</label>
                  <input
                    type="date"
                    value={newEquipment.installation_date}
                    onChange={(e) => setNewEquipment({ ...newEquipment, installation_date: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium">Warranty End Date</label>
                  <input
                    type="date"
                    value={newEquipment.warranty_end}
                    onChange={(e) => setNewEquipment({ ...newEquipment, warranty_end: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium">Filter Size</label>
                  <input
                    type="text"
                    value={newEquipment.filter_size}
                    onChange={(e) => setNewEquipment({ ...newEquipment, filter_size: e.target.value })}
                    placeholder="e.g., 16x25x1"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="block text-sm font-medium">Notes</label>
                  <input
                    type="text"
                    value={newEquipment.notes}
                    onChange={(e) => setNewEquipment({ ...newEquipment, notes: e.target.value })}
                    placeholder="Additional information"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    onClick={handleAddEquipment}
                    disabled={isAddingEquipment || !newEquipment.brand || !newEquipment.model_number}
                    className="btn btn-primary w-full disabled:opacity-50"
                  >
                    {isAddingEquipment ? "Adding..." : "+ Add Equipment"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Equipment List */}
          <div className="glass rounded-xl2 p-6">
            <h2 className="text-xl font-semibold mb-6">Client Equipment</h2>

          {!customer.equipment || customer.equipment.length === 0 ? (
            <EmptyState
              icon="🔧"
              title="No equipment on file"
              description="Add equipment above to track warranties and maintenance schedules"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {customer.equipment.map((item) => (
                <div key={item.id} className="glass rounded-xl p-5 space-y-3 hover-lift">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <EquipmentBadge type={item.equipment_type} />
                      <h3 className="font-semibold text-lg mt-2">
                        {item.brand}
                      </h3>
                      <p className="text-sm text-white/60">
                        {item.model_number}
                      </p>
                    </div>
                    {item.requires_maintenance && (
                      <StatusBadge status="in_progress" label="Maintenance" showDot />
                    )}
                  </div>

                  <div className="space-y-1.5 text-sm pt-3 border-t border-white/5">
                    {item.serial_number && (
                      <div className="flex items-center gap-2 text-white/70">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                        </svg>
                        <span className="font-mono text-xs">{item.serial_number}</span>
                      </div>
                    )}
                    {item.installation_date && (
                      <div className="flex items-center gap-2 text-white/70">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>Installed {formatDate(item.installation_date)}</span>
                      </div>
                    )}
                    {item.warranty_end && new Date(item.warranty_end) > new Date() && (
                      <div className="flex items-center gap-2 text-green-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        <span>Warranty until {formatDate(item.warranty_end)}</span>
                      </div>
                    )}
                    {item.filter_size && (
                      <div className="flex items-center gap-2 text-white/70">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                        </svg>
                        <span>Filter: {item.filter_size}</span>
                      </div>
                    )}
                  </div>

                  {item.notes && (
                    <p className="text-sm text-white/60 pt-3 border-t border-white/5 line-clamp-2">
                      {item.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
          </div>
        </div>
      )}

      {activeTab === "history" && (
        <div className="glass rounded-xl2 p-6">
          <h2 className="text-xl font-semibold mb-6">Work Order History</h2>

          {!customer.work_history || customer.work_history.length === 0 ? (
            <EmptyState
              icon="📋"
              title="No work history"
              description="Service records and work orders will appear here"
            />
          ) : (
            <div className="space-y-4">
              {customer.work_history.map((work) => (
                <div key={work.id} className="glass rounded-xl p-5 hover-lift">
                  <div className="flex items-start justify-between mb-3 flex-wrap gap-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg capitalize">
                        {work.service_type?.replace("_", " ") || "Service"}
                      </h3>
                      <p className="text-sm text-white/60 mt-1 flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        {formatDate(work.service_date)}
                      </p>
                    </div>
                    <StatusBadge
                      status={
                        work.payment_status === "paid" ? "completed" :
                        work.payment_status === "partial" ? "in_progress" :
                        "emergency"
                      }
                      label={work.payment_status}
                    />
                  </div>

                  {work.description && (
                    <p className="text-sm text-white/70 mb-3">{work.description}</p>
                  )}

                  {work.services_performed && work.services_performed.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {work.services_performed.map((service: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-blue-500/20 text-blue-300 text-xs rounded-lg">
                          {service}
                        </span>
                      ))}
                    </div>
                  )}

                  {work.amount && (
                    <div className="flex items-center justify-between pt-3 border-t border-white/5">
                      <span className="text-white/60 text-sm">Amount</span>
                      <span className="text-xl font-bold text-green-400">
                        {formatCurrency(work.amount)}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "invoices" && (
        <div className="glass rounded-xl2 p-6">
          <h2 className="text-xl font-semibold mb-6">Invoice History</h2>

          <EmptyState
            icon="💰"
            title="Invoice management coming soon"
            description="Full invoice and payment tracking will be available here"
          />
        </div>
      )}

      {activeTab === "timeline" && (
        <div className="glass rounded-xl2 p-6">
          <h2 className="text-xl font-semibold mb-6">Activity Timeline</h2>

          {/* Timeline showing all client interactions */}
          <div className="relative space-y-6 before:absolute before:left-6 before:top-0 before:bottom-0 before:w-0.5 before:bg-white/10">
            {/* Example timeline items - would be populated from combined data */}
            <div className="relative pl-12">
              <div className="absolute left-4 w-4 h-4 rounded-full bg-green-500 ring-4 ring-background"></div>
              <div className="glass rounded-xl p-4">
                <div className="flex items-center gap-2 mb-1">
                  <StatusBadge status="completed" showDot={false} />
                  <span className="text-sm text-white/60">{formatDate(new Date().toISOString())}</span>
                </div>
                <p className="text-white/90">Client profile created</p>
              </div>
            </div>

            {customer.work_history && customer.work_history.length > 0 && customer.work_history.slice(0, 5).map((work, index) => (
              <div key={work.id} className="relative pl-12">
                <div className={`absolute left-4 w-4 h-4 rounded-full ring-4 ring-background ${
                  work.payment_status === "paid" ? "bg-green-500" :
                  work.payment_status === "partial" ? "bg-yellow-500" :
                  "bg-red-500"
                }`}></div>
                <div className="glass rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <StatusBadge
                      status={
                        work.payment_status === "paid" ? "completed" :
                        work.payment_status === "partial" ? "in_progress" :
                        "emergency"
                      }
                      label={work.service_type?.replace("_", " ")}
                      showDot={false}
                    />
                    <span className="text-sm text-white/60">{formatDate(work.service_date)}</span>
                  </div>
                  <p className="text-white/90">{work.description || "Service completed"}</p>
                  {work.amount && (
                    <p className="text-sm text-green-400 mt-2 font-semibold">
                      {formatCurrency(work.amount)}
                    </p>
                  )}
                </div>
              </div>
            ))}

            {(!customer.work_history || customer.work_history.length === 0) && (
              <EmptyState
                icon="⏱️"
                title="No activity yet"
                description="Client activities and interactions will appear here"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
