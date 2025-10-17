"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useBooking } from "@/contexts/BookingContext";
import { logger } from '@/lib/logger';

export default function AddressPage() {
  const router = useRouter();
  const { formData, updateFormData } = useBooking();

  const [addressLine1, setAddressLine1] = useState(formData.addressLine1 || "");
  const [addressLine2, setAddressLine2] = useState(formData.addressLine2 || "");
  const [city, setCity] = useState(formData.city || "");
  const [state, setState] = useState(formData.state || "");
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);

  // Pre-fill city and state from ZIP validation if available
  useEffect(() => {
    if (formData.zip && !city) {
      // City and state should already be in formData from ZIP page
      // But we'll leave them editable
    }
  }, [formData.zip, city]);

  const handleAddressChange = async (value: string) => {
    setAddressLine1(value);
    setError("");

    // Auto-suggest addresses using Mapbox (debounced)
    if (value.length > 3 && formData.zip) {
      try {
        const res = await fetch(
          `/api/geocode/suggest?query=${encodeURIComponent(value)}&zip=${formData.zip}`
        );
        const data = await res.json();

        if (res.ok && data.suggestions) {
          setSuggestions(data.suggestions);
        }
      } catch (err) {
        logger.error({ error: err.message || err, stack: err.stack }, 'Failed to fetch address suggestions');
      }
    } else {
      setSuggestions([]);
    }
  };

  const handleSelectSuggestion = (suggestion: any) => {
    setAddressLine1(suggestion.address);
    setCity(suggestion.city || formData.city || "");
    setState(suggestion.state || formData.state || "");
    setSuggestions([]);
  };

  const handleContinue = async () => {
    if (!addressLine1.trim()) {
      setError("Please enter your street address");
      return;
    }

    if (!city.trim()) {
      setError("Please enter your city");
      return;
    }

    if (!state.trim()) {
      setError("Please enter your state");
      return;
    }

    setIsGeocoding(true);
    setError("");

    try {
      // Geocode the full address to get coordinates
      const fullAddress = `${addressLine1}, ${city}, ${state} ${formData.zip}`;
      const res = await fetch(
        `/api/geocode/forward?address=${encodeURIComponent(fullAddress)}`
      );
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to validate address");
      }

      if (!data.latitude || !data.longitude) {
        throw new Error("Could not find coordinates for this address");
      }

      // Store address data with coordinates
      updateFormData({
        addressLine1: addressLine1.trim(),
        addressLine2: addressLine2.trim(),
        city: city.trim(),
        state: state.trim(),
        latitude: data.latitude,
        longitude: data.longitude,
      });

      // Move to next step
      router.push("/schedule/schedule");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to validate address. Please check and try again."
      );
    } finally {
      setIsGeocoding(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress indicator */}
      <div className="glass rounded-xl2 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-accent">Step 4 of 6</span>
          <span className="text-white/70">Service Address</span>
        </div>
        <div className="mt-2 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-accent rounded-full" style={{ width: "66.67%" }} />
        </div>
      </div>

      {/* Header */}
      <div className="glass rounded-xl2 p-6">
        <h1 className="text-2xl md:text-3xl font-semibold">Where should we come?</h1>
        <p className="mt-2 text-white/70">
          Enter the address where you need service. We&apos;ll use this to schedule your appointment.
        </p>
      </div>

      {/* Address form */}
      <div className="glass rounded-xl2 p-6 space-y-4">
        <div className="relative">
          <label className="block text-sm font-medium mb-2">Street Address</label>
          <input
            type="text"
            value={addressLine1}
            onChange={(e) => handleAddressChange(e.target.value)}
            placeholder="123 Main Street"
            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
          />

          {/* Address suggestions dropdown */}
          {suggestions.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-background/95 backdrop-blur border border-white/10 rounded-xl shadow-lg max-h-60 overflow-y-auto">
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSelectSuggestion(suggestion)}
                  className="w-full px-4 py-3 text-left hover:bg-white/5 transition first:rounded-t-xl last:rounded-b-xl"
                >
                  <div className="font-medium">{suggestion.address}</div>
                  <div className="text-sm text-white/70">
                    {suggestion.city}, {suggestion.state}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Apartment, Suite, etc. (optional)
          </label>
          <input
            type="text"
            value={addressLine2}
            onChange={(e) => setAddressLine2(e.target.value)}
            placeholder="Apt 4B"
            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium mb-2">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Milwaukee"
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">State</label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value.toUpperCase().slice(0, 2))}
              placeholder="WI"
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent uppercase"
              maxLength={2}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">ZIP Code</label>
          <input
            type="text"
            value={formData.zip || ""}
            disabled
            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white/50 cursor-not-allowed"
          />
          <p className="mt-1 text-xs text-white/60">
            ZIP code validated in previous step
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between gap-4">
        <Link href="/schedule/zip" className="btn btn-outline">
          Back
        </Link>
        <button
          onClick={handleContinue}
          disabled={isGeocoding}
          className="btn btn-primary"
        >
          {isGeocoding ? "Validating..." : "Continue"}
        </button>
      </div>
    </div>
  );
}
