import { logger } from '@/lib/logger';
// Analytics and tracking utilities
// Replace with your actual analytics service (Google Analytics, Mixpanel, etc.)

type EventName =
  | "booking_started"
  | "booking_step_completed"
  | "booking_completed"
  | "booking_abandoned"
  | "otp_requested"
  | "otp_verified"
  | "zip_validated"
  | "service_selected";

interface EventProperties {
  [key: string]: string | number | boolean | undefined;
}

class Analytics {
  private isEnabled: boolean;

  constructor() {
    // Check if analytics is enabled and configured
    this.isEnabled =
      typeof window !== "undefined" &&
      process.env.NODE_ENV === "production";
  }

  /**
   * Track a custom event
   */
  track(eventName: EventName, properties?: EventProperties) {
    if (!this.isEnabled) {
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: properties }, '[Analytics] ${eventName}'); };
      return;
    }

    try {
      // Example: Google Analytics 4
      if (typeof window !== "undefined" && (window as any).gtag) {
        (window as any).gtag("event", eventName, properties);
      }

      // Example: Mixpanel
      if (typeof window !== "undefined" && (window as any).mixpanel) {
        (window as any).mixpanel.track(eventName, properties);
      }

      // Example: Facebook Pixel
      if (typeof window !== "undefined" && (window as any).fbq) {
        (window as any).fbq("trackCustom", eventName, properties);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Analytics tracking error');
    }
  }

  /**
   * Track page view
   */
  pageView(path: string, title?: string) {
    if (!this.isEnabled) {
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: title }, '[Analytics] Page view: ${path}'); };
      return;
    }

    try {
      if (typeof window !== "undefined" && (window as any).gtag) {
        (window as any).gtag("config", process.env.NEXT_PUBLIC_GA_ID, {
          page_path: path,
          page_title: title,
        });
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Analytics page view error');
    }
  }

  /**
   * Identify a user (after login/signup)
   */
  identify(userId: string, traits?: EventProperties) {
    if (!this.isEnabled) {
      if (process.env.NODE_ENV === 'development') { logger.debug({ data: traits }, '[Analytics] Identify: ${userId}'); };
      return;
    }

    try {
      if (typeof window !== "undefined" && (window as any).mixpanel) {
        (window as any).mixpanel.identify(userId);
        if (traits) {
          (window as any).mixpanel.people.set(traits);
        }
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Analytics identify error');
    }
  }

  /**
   * Track conversion/goal completion
   */
  conversion(value?: number, currency = "USD") {
    if (!this.isEnabled) {
      if (process.env.NODE_ENV === 'development') { logger.debug(`[Analytics] Conversion: ${value} ${currency}`); };
      return;
    }

    try {
      if (typeof window !== "undefined" && (window as any).gtag) {
        (window as any).gtag("event", "conversion", {
          value,
          currency,
        });
      }

      if (typeof window !== "undefined" && (window as any).fbq) {
        (window as any).fbq("track", "Purchase", { value, currency });
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Analytics conversion error');
    }
  }
}

export const analytics = new Analytics();

// Helper functions for common tracking scenarios
export const trackBookingStep = (step: number, stepName: string) => {
  analytics.track("booking_step_completed", {
    step,
    step_name: stepName,
    timestamp: Date.now(),
  });
};

export const trackServiceSelection = (
  category: string,
  services: string[]
) => {
  analytics.track("service_selected", {
    category,
    service_count: services.length,
    services: services.join(", "),
  });
};

export const trackBookingCompleted = (bookingId: string, value?: number) => {
  analytics.track("booking_completed", {
    booking_id: bookingId,
    value,
  });
  analytics.conversion(value);
};
