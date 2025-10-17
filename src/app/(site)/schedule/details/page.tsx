"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useBooking, ServiceCategory } from "@/contexts/BookingContext";

const SERVICE_OPTIONS = {
  servicing: {
    label: "Servicing / Repair",
    description: "Diagnose and fix issues with your existing HVAC system",
    services: [
      "Furnace repair",
      "AC repair",
      "Thermostat issues",
      "Air quality problems",
      "Strange noises or smells",
      "System not heating/cooling",
    ],
  },
  maintenance: {
    label: "Maintenance",
    description: "Seasonal tune-ups and preventive care to keep your system running efficiently",
    services: [
      "Seasonal clean & check",
      "Filter replacement",
      "Duct cleaning",
      "Coil cleaning",
      "System inspection",
      "Performance optimization",
    ],
  },
  installation: {
    label: "Installation",
    description: "New system installation or replacement of existing equipment",
    services: [
      "Furnace installation",
      "AC installation",
      "Mini-split installation",
      "Humidifier installation",
      "Thermostat installation",
      "Complete system replacement",
    ],
  },
  other: {
    label: "Other",
    description: "Custom service request or something not listed above",
    services: [],
  },
};

export default function DetailsPage() {
  const router = useRouter();
  const { formData, updateFormData } = useBooking();

  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | undefined>(
    formData.serviceCategory
  );
  const [selectedServices, setSelectedServices] = useState<string[]>(
    formData.selectedServices || []
  );
  const [otherDescription, setOtherDescription] = useState(
    formData.otherServiceDescription || ""
  );

  const handleCategorySelect = (category: ServiceCategory) => {
    setSelectedCategory(category);
    // Clear services when switching categories
    if (category !== selectedCategory) {
      setSelectedServices([]);
      setOtherDescription("");
    }
  };

  const toggleService = (service: string) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const handleContinue = () => {
    if (!selectedCategory) {
      alert("Please select a service category");
      return;
    }

    if (selectedCategory === "other" && !otherDescription.trim()) {
      alert("Please describe the service you need");
      return;
    }

    if (selectedCategory !== "other" && selectedServices.length === 0) {
      alert("Please select at least one service");
      return;
    }

    updateFormData({
      serviceCategory: selectedCategory,
      selectedServices,
      otherServiceDescription: otherDescription,
    });

    router.push("/schedule/customer");
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress indicator */}
      <div className="glass rounded-xl2 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-accent">Step 1 of 6</span>
          <span className="opacity-70">Service Details</span>
        </div>
        <div className="mt-2 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-accent rounded-full" style={{ width: "16.67%" }} />
        </div>
      </div>

      {/* Header */}
      <div className="glass rounded-xl2 p-6">
        <h1 className="text-2xl md:text-3xl font-semibold">What service do you need?</h1>
        <p className="mt-2 opacity-70">
          Select a service category and tell us what you need help with.
        </p>
      </div>

      {/* Service category selection */}
      <div className="glass rounded-xl2 p-6 space-y-4">
        <h2 className="text-xl font-semibold">Service Category</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {(Object.keys(SERVICE_OPTIONS) as ServiceCategory[]).map((category) => {
            const option = SERVICE_OPTIONS[category];
            const isSelected = selectedCategory === category;

            return (
              <button
                key={category}
                onClick={() => handleCategorySelect(category)}
                className={`text-left p-4 rounded-xl2 border-2 transition ${
                  isSelected
                    ? "border-accent bg-accent/10"
                    : "border-white/10 hover:border-white/30"
                }`}
              >
                <h3 className="font-semibold text-lg">{option.label}</h3>
                <p className="mt-1 text-sm text-white/70">{option.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Service options (when category is selected) */}
      {selectedCategory && selectedCategory !== "other" && (
        <div className="glass rounded-xl2 p-6 space-y-4">
          <h2 className="text-xl font-semibold">What specifically do you need?</h2>
          <p className="text-sm text-white/70">Select all that apply</p>
          <div className="space-y-2">
            {SERVICE_OPTIONS[selectedCategory].services.map((service) => {
              const isSelected = selectedServices.includes(service);

              return (
                <label
                  key={service}
                  className={`flex items-center gap-3 p-4 rounded-xl cursor-pointer border transition ${
                    isSelected
                      ? "border-accent bg-accent/10"
                      : "border-white/10 hover:border-white/30"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleService(service)}
                    className="w-5 h-5 rounded border-white/20 bg-white/10 text-accent focus:ring-accent focus:ring-offset-0"
                  />
                  <span className="flex-1">{service}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Other description */}
      {selectedCategory === "other" && (
        <div className="glass rounded-xl2 p-6 space-y-4">
          <h2 className="text-xl font-semibold">Describe the service you need</h2>
          <textarea
            value={otherDescription}
            onChange={(e) => setOtherDescription(e.target.value)}
            placeholder="Please provide details about what you need help with..."
            className="w-full min-h-[150px] px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent resize-y"
          />
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="btn btn-outline btn-md">
          Cancel
        </Link>
        <button onClick={handleContinue} className="btn btn-primary btn-md">
          Continue
        </button>
      </div>
    </div>
  );
}
