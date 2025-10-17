"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { logger } from '@/lib/logger';

export type ServiceCategory = "servicing" | "maintenance" | "installation" | "other";

export interface BookingFormData {
  // Step 1: Service details
  serviceCategory?: ServiceCategory;
  selectedServices: string[];
  otherServiceDescription?: string;

  // Step 2: Customer info
  phone?: string;
  email?: string;
  customerId?: string;
  marketingOptIn?: boolean;
  smsOptIn?: boolean;

  // Step 3: ZIP validation
  zip?: string;
  requiresTravelFee?: boolean;
  travelFeeAmount?: number;

  // Step 4: Address
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  latitude?: number;
  longitude?: number;

  // Step 5: Schedule
  scheduledDate?: string;
  timeSlot?: "morning" | "afternoon" | "evening";
  isEmergency?: boolean;

  // Step 6: Additional info
  equipmentDetails?: string;
  specialInstructions?: string;
}

interface BookingContextType {
  formData: BookingFormData;
  updateFormData: (data: Partial<BookingFormData>) => void;
  resetFormData: () => void;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

const initialFormData: BookingFormData = {
  selectedServices: [],
  marketingOptIn: false,
  smsOptIn: false,
  isEmergency: false,
};

const STORAGE_KEY = "booking_draft";

export function BookingProvider({ children }: { children: ReactNode }) {
  const [formData, setFormData] = useState<BookingFormData>(initialFormData);
  const [isHydrated, setIsHydrated] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Don't restore sensitive data (customer ID, etc.)
        const { customerId, ...safeData } = parsed;
        setFormData((prev) => ({ ...prev, ...safeData }));
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load booking draft');
    }
    setIsHydrated(true);

    // Cleanup: Clear booking data when user leaves the scheduling platform
    return () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (error) {
        logger.error({ error: error.message || error, stack: error.stack }, 'Failed to clear booking draft on unmount');
      }
    };
  }, []);

  // Save to localStorage whenever formData changes
  useEffect(() => {
    if (!isHydrated) return;

    try {
      // Only save non-sensitive data
      const { customerId, ...safeData } = formData;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeData));
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to save booking draft');
    }
  }, [formData, isHydrated]);

  const updateFormData = (data: Partial<BookingFormData>) => {
    setFormData((prev) => ({ ...prev, ...data }));
  };

  const resetFormData = () => {
    setFormData(initialFormData);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to clear booking draft');
    }
  };

  return (
    <BookingContext.Provider value={{ formData, updateFormData, resetFormData }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error("useBooking must be used within BookingProvider");
  }
  return context;
}
