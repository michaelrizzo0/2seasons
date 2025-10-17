"use client";

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useBooking } from "@/contexts/BookingContext";

function ConfirmContent() {
  const router = useRouter();
  const { formData, resetFormData } = useBooking();

  const [equipmentDetails, setEquipmentDetails] = useState(formData.equipmentDetails || "");
  const [specialInstructions, setSpecialInstructions] = useState(
    formData.specialInstructions || ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError("");

    try {
      // Calculate scheduled_start and scheduled_end based on time slot
      const scheduledDate = new Date(formData.scheduledDate + "T00:00:00");
      let scheduled_start: string;
      let scheduled_end: string;

      switch (formData.timeSlot) {
        case "morning":
          scheduledDate.setHours(8, 0, 0);
          scheduled_start = scheduledDate.toISOString();
          scheduledDate.setHours(12, 0, 0);
          scheduled_end = scheduledDate.toISOString();
          break;
        case "afternoon":
          scheduledDate.setHours(12, 0, 0);
          scheduled_start = scheduledDate.toISOString();
          scheduledDate.setHours(17, 0, 0);
          scheduled_end = scheduledDate.toISOString();
          break;
        case "evening":
          scheduledDate.setHours(17, 0, 0);
          scheduled_start = scheduledDate.toISOString();
          scheduledDate.setHours(19, 0, 0);
          scheduled_end = scheduledDate.toISOString();
          break;
        default:
          throw new Error("Invalid time slot");
      }

      // Prepare booking payload
      const payload = {
        customer_id: formData.customerId,
        service_category: formData.serviceCategory,
        service_details: formData.selectedServices.join(", ") || formData.otherServiceDescription,
        scheduled_start,
        scheduled_end,
        is_emergency: formData.isEmergency || false,
        address: {
          line1: formData.addressLine1,
          line2: formData.addressLine2 || null,
          city: formData.city,
          state: formData.state,
          zip: formData.zip,
          latitude: formData.latitude,
          longitude: formData.longitude,
        },
        equipment_details: equipmentDetails || null,
        special_instructions: specialInstructions || null,
        requires_travel_fee: formData.requiresTravelFee || false,
        travel_fee_amount: formData.travelFeeAmount || 0,
        marketing_opt_in: formData.marketingOptIn || false,
        sms_opt_in: formData.smsOptIn || false,
      };

      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to create booking");
      }

      // Success! Reset form and redirect to success page
      resetFormData();
      router.push(`/schedule/success?bookingId=${data.bookingId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit booking");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format service details for display
  const serviceDetails =
    formData.serviceCategory === "other"
      ? formData.otherServiceDescription
      : formData.selectedServices.join(", ");

  // Format date
  const formattedDate = formData.scheduledDate
    ? new Date(formData.scheduledDate + "T00:00:00").toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "";

  const timeSlotLabel = {
    morning: "Morning (8:00 AM - 12:00 PM)",
    afternoon: "Afternoon (12:00 PM - 5:00 PM)",
    evening: "Evening (5:00 PM - 7:00 PM)",
  }[formData.timeSlot || "morning"];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress indicator */}
      <div className="glass rounded-xl2 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-accent">Step 6 of 6</span>
          <span className="text-white/70">Review & Confirm</span>
        </div>
        <div className="mt-2 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-accent rounded-full" style={{ width: "100%" }} />
        </div>
      </div>

      {/* Header */}
      <div className="glass rounded-xl2 p-6">
        <h1 className="text-2xl md:text-3xl font-semibold">Review your booking</h1>
        <p className="mt-2 text-white/70">
          Please review your appointment details before submitting.
        </p>
      </div>

      {/* Booking summary */}
      <div className="glass rounded-xl2 p-6 space-y-6">
        {/* Service Details */}
        <div>
          <h2 className="text-lg font-semibold mb-3">Service Details</h2>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-white/70">Category:</span>
              <span className="font-medium capitalize">{formData.serviceCategory}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/70">Services:</span>
              <span className="font-medium text-right max-w-xs">{serviceDetails}</span>
            </div>
            {formData.isEmergency && (
              <div className="flex justify-between">
                <span className="text-white/70">Priority:</span>
                <span className="font-medium text-red-400">Emergency Service</span>
              </div>
            )}
          </div>
        </div>

        {/* Schedule */}
        <div className="border-t border-white/10 pt-6">
          <h2 className="text-lg font-semibold mb-3">Schedule</h2>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-white/70">Date:</span>
              <span className="font-medium">{formattedDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/70">Time:</span>
              <span className="font-medium">{timeSlotLabel}</span>
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="border-t border-white/10 pt-6">
          <h2 className="text-lg font-semibold mb-3">Service Address</h2>
          <div className="text-white/80">
            {formData.addressLine1}
            {formData.addressLine2 && (
              <>
                <br />
                {formData.addressLine2}
              </>
            )}
            <br />
            {formData.city}, {formData.state} {formData.zip}
          </div>
          {formData.requiresTravelFee && formData.travelFeeAmount && formData.travelFeeAmount > 0 && (
            <div className="mt-2 text-sm text-white/70">
              Travel fee: ${formData.travelFeeAmount.toFixed(2)}
            </div>
          )}
        </div>

        {/* Contact */}
        <div className="border-t border-white/10 pt-6">
          <h2 className="text-lg font-semibold mb-3">Contact Information</h2>
          <div className="space-y-1 text-white/80">
            {formData.phone && <div>Phone: {formData.phone}</div>}
            {formData.email && <div>Email: {formData.email}</div>}
          </div>
        </div>
      </div>

      {/* Additional details */}
      <div className="glass rounded-xl2 p-6 space-y-4">
        <h2 className="text-lg font-semibold">Additional Information (Optional)</h2>

        <div>
          <label className="block text-sm font-medium mb-2">Equipment Details</label>
          <textarea
            value={equipmentDetails}
            onChange={(e) => setEquipmentDetails(e.target.value)}
            placeholder="Brand, model, age of your HVAC system..."
            className="w-full min-h-[100px] px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent resize-y"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Special Instructions</label>
          <textarea
            value={specialInstructions}
            onChange={(e) => setSpecialInstructions(e.target.value)}
            placeholder="Gate codes, parking instructions, pet information, etc..."
            className="w-full min-h-[100px] px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent resize-y"
          />
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
          {error}
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between gap-4">
        <Link href="/schedule/schedule" className="btn btn-outline btn-md">
          Back
        </Link>
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="btn btn-primary btn-md"
        >
          {isSubmitting ? "Submitting..." : "Confirm Booking"}
        </button>
      </div>
    </div>
  );
}

export default function ConfirmPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-6 py-8">Loading...</div>}>
      <ConfirmContent />
    </Suspense>
  );
}
