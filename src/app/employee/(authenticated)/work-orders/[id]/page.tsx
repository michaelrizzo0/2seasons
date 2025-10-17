"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface WorkOrderPart {
  id?: string;
  part_name: string;
  part_number?: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
}

interface WorkOrderLabor {
  id?: string;
  employee_id: string;
  hours_worked: number;
  hourly_rate: number;
  total_cost: number;
}

interface WorkOrderPhoto {
  id?: string;
  photo_url: string;
  caption?: string;
  uploaded_at?: string;
}

interface WorkOrder {
  id: string;
  job_number: string;
  status: string;
  start_time: string;
  end_time?: string;
  technician_notes?: string;
  customer_satisfaction_rating?: number;
  customer_signature_url?: string;
  parts?: WorkOrderPart[];
  labor?: WorkOrderLabor[];
  photos?: WorkOrderPhoto[];
  customer?: {
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
  };
  service_type?: string;
}

export default function WorkOrderDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { permissions, employee } = useEmployeeAuth();
  const { showToast } = useToast();

  const [workOrder, setWorkOrder] = useState<WorkOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  // Form state
  const [status, setStatus] = useState<string>("in_progress");
  const [technicianNotes, setTechnicianNotes] = useState("");
  const [rating, setRating] = useState<number>(0);
  const [parts, setParts] = useState<WorkOrderPart[]>([]);
  const [labor, setLabor] = useState<WorkOrderLabor[]>([]);

  useEffect(() => {
    loadWorkOrder();
  }, [params.id]);

  async function loadWorkOrder() {
    try {
      const response = await fetch(`/api/employee/work-orders/${params.id}`);
      if (response.ok) {
        const data = await response.json();
        setWorkOrder(data.workOrder);
        setStatus(data.workOrder.status);
        setTechnicianNotes(data.workOrder.technician_notes || "");
        setRating(data.workOrder.customer_satisfaction_rating || 0);
        setParts(data.workOrder.parts || []);
        setLabor(data.workOrder.labor || []);
      } else {
        showToast("Work order not found", "error");
        router.push("/employee/work-orders");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load work order');
      showToast("Failed to load work order", "error");
    } finally {
      setIsLoading(false);
    }
  }

  const addPart = () => {
    setParts([
      ...parts,
      {
        part_name: "",
        part_number: "",
        quantity: 1,
        unit_cost: 0,
        total_cost: 0,
      },
    ]);
  };

  const updatePart = (index: number, field: string, value: any) => {
    const newParts = [...parts];
    newParts[index] = { ...newParts[index], [field]: value };

    // Calculate total cost
    if (field === "quantity" || field === "unit_cost") {
      newParts[index].total_cost = newParts[index].quantity * newParts[index].unit_cost;
    }

    setParts(newParts);
  };

  const removePart = (index: number) => {
    setParts(parts.filter((_, i) => i !== index));
  };

  const addLabor = () => {
    if (!employee?.id) return;

    setLabor([
      ...labor,
      {
        employee_id: employee.id,
        hours_worked: 1,
        hourly_rate: 0,
        total_cost: 0,
      },
    ]);
  };

  const updateLabor = (index: number, field: string, value: any) => {
    const newLabor = [...labor];
    newLabor[index] = { ...newLabor[index], [field]: value };

    // Calculate total cost
    if (field === "hours_worked" || field === "hourly_rate") {
      newLabor[index].total_cost = newLabor[index].hours_worked * newLabor[index].hourly_rate;
    }

    setLabor(newLabor);
  };

  const removeLabor = (index: number) => {
    setLabor(labor.filter((_, i) => i !== index));
  };

  const calculateTotalCost = () => {
    const partsCost = parts.reduce((sum, part) => sum + part.total_cost, 0);
    const laborCost = labor.reduce((sum, l) => sum + l.total_cost, 0);
    return partsCost + laborCost;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!workOrder) return;

    const updateData = {
      status,
      technician_notes: technicianNotes,
      customer_satisfaction_rating: rating > 0 ? rating : null,
      end_time: status === "completed" ? new Date().toISOString() : null,
      parts,
      labor,
    };

    try {
      const response = await fetch(`/api/employee/work-orders/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        showToast("Work order updated successfully", "success");
        setIsEditing(false);
        loadWorkOrder();
      } else {
        throw new Error("Failed to update work order");
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to update work order');
      showToast("Failed to update work order", "error");
    }
  };

  if (!permissions?.calendar_access || permissions.calendar_access === "none") {
    return (
      <div className="glass rounded-xl2 p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
        <p className="text-white/60">You don't have permission to view work orders.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!workOrder) {
    return (
      <div className="glass rounded-xl2 p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Work Order Not Found</h2>
        <Link href="/employee/work-orders" className="btn btn-primary mt-4">
          Back to Work Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Work Order {workOrder.job_number}</h1>
          <p className="text-white/60 mt-1">Started {formatDate(workOrder.start_time)}</p>
        </div>
        <div className="flex items-center gap-3">
          {!isEditing && permissions.calendar_access !== "read" && (
            <button onClick={() => setIsEditing(true)} className="btn btn-primary">
              Edit Job
            </button>
          )}
          <Link href="/employee/work-orders" className="btn btn-outline">
            Back
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Job Details */}
        <div className="glass rounded-xl2 p-6">
          <h2 className="text-xl font-semibold mb-4">Job Information</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Info */}
            <div>
              <div className="text-sm text-white/60 mb-1">Customer</div>
              {workOrder.customer ? (
                <div>
                  <div className="font-medium">
                    {workOrder.customer.first_name} {workOrder.customer.last_name}
                  </div>
                  {workOrder.customer.email && (
                    <div className="text-sm text-white/70">{workOrder.customer.email}</div>
                  )}
                  {workOrder.customer.phone && (
                    <div className="text-sm text-white/70">{workOrder.customer.phone}</div>
                  )}
                </div>
              ) : (
                <div className="text-white/40">Unknown</div>
              )}
            </div>

            {/* Service Type */}
            <div>
              <div className="text-sm text-white/60 mb-1">Service Type</div>
              <div className="font-medium">{workOrder.service_type || "N/A"}</div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm text-white/60 mb-2">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={!isEditing}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition disabled:opacity-50"
              >
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {/* Customer Satisfaction */}
            {(isEditing || rating > 0) && (
              <div>
                <label className="block text-sm text-white/60 mb-2">Customer Satisfaction</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => isEditing && setRating(star)}
                      disabled={!isEditing}
                      className={`text-2xl transition ${
                        star <= rating ? "text-yellow-400" : "text-white/20"
                      } ${isEditing ? "hover:scale-110" : ""}`}
                    >
                      {star <= rating ? "" : ""}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Technician Notes */}
          <div className="mt-4">
            <label className="block text-sm text-white/60 mb-2">Technician Notes</label>
            <textarea
              value={technicianNotes}
              onChange={(e) => setTechnicianNotes(e.target.value)}
              disabled={!isEditing}
              rows={4}
              placeholder="Add notes about the job..."
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition resize-none disabled:opacity-50"
            />
          </div>
        </div>

        {/* Parts Used */}
        <div className="glass rounded-xl2 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Parts Used</h2>
            {isEditing && (
              <button type="button" onClick={addPart} className="btn btn-outline btn-sm">
                + Add Part
              </button>
            )}
          </div>

          {parts.length === 0 ? (
            <div className="text-center py-8 text-white/40">No parts added yet</div>
          ) : (
            <div className="space-y-4">
              {parts.map((part, index) => (
                <div key={index} className="p-4 bg-white/5 rounded-xl">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium mb-1">Part Name *</label>
                      <input
                        type="text"
                        value={part.part_name}
                        onChange={(e) => updatePart(index, "part_name", e.target.value)}
                        disabled={!isEditing}
                        placeholder="Part name..."
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm disabled:opacity-50"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Part #</label>
                      <input
                        type="text"
                        value={part.part_number || ""}
                        onChange={(e) => updatePart(index, "part_number", e.target.value)}
                        disabled={!isEditing}
                        placeholder="Optional..."
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Qty *</label>
                      <input
                        type="number"
                        value={part.quantity}
                        onChange={(e) => updatePart(index, "quantity", parseFloat(e.target.value) || 1)}
                        disabled={!isEditing}
                        min="1"
                        step="1"
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm disabled:opacity-50"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Unit Cost *</label>
                      <input
                        type="number"
                        value={part.unit_cost}
                        onChange={(e) => updatePart(index, "unit_cost", parseFloat(e.target.value) || 0)}
                        disabled={!isEditing}
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm disabled:opacity-50"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
                    <div className="text-sm text-white/60">
                      Total: {formatCurrency(part.total_cost)}
                    </div>
                    {isEditing && parts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => removePart(index)}
                        className="text-red-400 hover:text-red-300 text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Labor Hours */}
        <div className="glass rounded-xl2 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Labor Hours</h2>
            {isEditing && (
              <button type="button" onClick={addLabor} className="btn btn-outline btn-sm">
                + Add Labor
              </button>
            )}
          </div>

          {labor.length === 0 ? (
            <div className="text-center py-8 text-white/40">No labor entries yet</div>
          ) : (
            <div className="space-y-4">
              {labor.map((entry, index) => (
                <div key={index} className="p-4 bg-white/5 rounded-xl">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">Hours Worked *</label>
                      <input
                        type="number"
                        value={entry.hours_worked}
                        onChange={(e) => updateLabor(index, "hours_worked", parseFloat(e.target.value) || 1)}
                        disabled={!isEditing}
                        min="0.1"
                        step="0.1"
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm disabled:opacity-50"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Hourly Rate *</label>
                      <input
                        type="number"
                        value={entry.hourly_rate}
                        onChange={(e) => updateLabor(index, "hourly_rate", parseFloat(e.target.value) || 0)}
                        disabled={!isEditing}
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition text-sm disabled:opacity-50"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Total</label>
                      <div className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm font-medium">
                        {formatCurrency(entry.total_cost)}
                      </div>
                    </div>
                  </div>

                  {isEditing && labor.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-white/10 text-right">
                      <button
                        type="button"
                        onClick={() => removeLabor(index)}
                        className="text-red-400 hover:text-red-300 text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Total Cost Summary */}
        <div className="glass rounded-xl2 p-6">
          <h2 className="text-xl font-semibold mb-4">Cost Summary</h2>
          <div className="space-y-2">
            <div className="flex justify-between text-white/80">
              <span>Parts:</span>
              <span>{formatCurrency(parts.reduce((sum, p) => sum + p.total_cost, 0))}</span>
            </div>
            <div className="flex justify-between text-white/80">
              <span>Labor:</span>
              <span>{formatCurrency(labor.reduce((sum, l) => sum + l.total_cost, 0))}</span>
            </div>
            <div className="flex justify-between text-xl font-bold pt-2 border-t border-white/20">
              <span>Total Cost:</span>
              <span>{formatCurrency(calculateTotalCost())}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        {isEditing && (
          <div className="flex gap-4">
            <button type="submit" className="btn btn-primary flex-1">
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                loadWorkOrder();
              }}
              className="btn btn-outline"
            >
              Cancel
            </button>
          </div>
        )}
      </form>

      {/* Photos Section */}
      {workOrder.photos && workOrder.photos.length > 0 && (
        <div className="glass rounded-xl2 p-6">
          <h2 className="text-xl font-semibold mb-4">Photos</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {workOrder.photos.map((photo, index) => (
              <div key={photo.id || index} className="relative aspect-square bg-white/5 rounded-xl overflow-hidden">
                <img
                  src={photo.photo_url}
                  alt={photo.caption || `Photo ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                {photo.caption && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-2 text-xs">
                    {photo.caption}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
