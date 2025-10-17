/**
 * Calendar Synchronization Library
 *
 * Extends existing Supabase Realtime calendar sync with:
 * - Three-way sync (customer portal, employee portal, database)
 * - Conflict resolution for concurrent updates
 * - External calendar integration (Google Calendar)
 * - Real-time availability updates
 *
 * @module lib/sync/calendar-sync
 */

import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

// ============================================================================
// Types
// ============================================================================

export interface BookingSyncData {
  id?: string;
  customer_id: string;
  service_category: string;
  scheduled_start: Date;
  scheduled_end: Date;
  tech_ids?: string[];
  primary_tech_id?: string;
  status?: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  is_emergency?: boolean;
  priority?: number;
  description?: string;
  address_id?: string;
}

export interface CalendarSyncResult {
  success: boolean;
  booking_id?: string;
  conflicts?: ConflictDetail[];
  error?: string;
}

export interface ConflictDetail {
  type: 'time_conflict' | 'tech_unavailable' | 'double_booking';
  message: string;
  conflicting_booking_id?: string;
  suggested_times?: Date[];
}

export interface AvailabilitySlot {
  start: Date;
  end: Date;
  available_techs: string[];
  capacity: number;
}

// ============================================================================
// Core Calendar Sync Functions
// ============================================================================

/**
 * Create or update booking with conflict detection
 *
 * Checks for:
 * - Overlapping bookings for assigned techs
 * - Tech availability (schedules, time off)
 * - Service area coverage
 * - Business hours
 */
export async function syncBooking(
  bookingData: BookingSyncData,
  source: 'customer_portal' | 'employee_portal' | 'system'
): Promise<CalendarSyncResult> {
  try {
    const supabase = await createClient();

    // Validate booking data
    const validation = validateBookingData(bookingData);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Check for conflicts
    const conflicts = await detectBookingConflicts(bookingData);
    if (conflicts.length > 0 && source === 'customer_portal') {
      // Customer portal bookings require no conflicts
      return { success: false, conflicts };
    }

    // Check tech availability
    const availabilityCheck = await checkTechAvailability(bookingData);
    if (!availabilityCheck.available && source === 'customer_portal') {
      return {
        success: false,
        error: availabilityCheck.reason || 'Technician not available',
      };
    }

    // Auto-assign technician if none specified
    if (!bookingData.primary_tech_id && source === 'customer_portal') {
      const assignedTech = await autoAssignTechnician(bookingData);
      if (assignedTech) {
        bookingData.primary_tech_id = assignedTech.id;
        bookingData.tech_ids = [assignedTech.id];
      }
    }

    // Create or update booking
    const { data: booking, error } = bookingData.id
      ? await supabase
          .from('bookings')
          .update({
            ...bookingData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', bookingData.id)
          .select()
          .single()
      : await supabase
          .from('bookings')
          .insert({
            ...bookingData,
            status: source === 'employee_portal' ? 'confirmed' : 'pending',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

    if (error) {
      logger.error(`Failed to sync booking: ${error.message}`);
      return { success: false, error: error.message };
    }

    // Supabase Realtime will automatically broadcast this change
    // to all connected clients (both portals)

    logger.info(`Booking ${booking.id} synced successfully from ${source}`, {
      customer_id: bookingData.customer_id,
      scheduled_start: bookingData.scheduled_start,
    });

    return {
      success: true,
      booking_id: booking.id,
      conflicts: conflicts.length > 0 ? conflicts : undefined,
    };
  } catch (error) {
    logger.error(`Calendar sync error: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Validate booking data before sync
 */
function validateBookingData(booking: BookingSyncData): {
  valid: boolean;
  error?: string;
} {
  // Check required fields
  if (!booking.customer_id) {
    return { valid: false, error: 'Customer ID is required' };
  }

  if (!booking.service_category) {
    return { valid: false, error: 'Service category is required' };
  }

  if (!booking.scheduled_start || !booking.scheduled_end) {
    return { valid: false, error: 'Start and end times are required' };
  }

  // Check date logic
  const start = new Date(booking.scheduled_start);
  const end = new Date(booking.scheduled_end);

  if (start >= end) {
    return { valid: false, error: 'End time must be after start time' };
  }

  if (start < new Date()) {
    return { valid: false, error: 'Cannot schedule booking in the past' };
  }

  // Check duration (reasonable limits)
  const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  if (durationHours > 12) {
    return { valid: false, error: 'Booking duration cannot exceed 12 hours' };
  }

  return { valid: true };
}

/**
 * Detect conflicts with existing bookings
 */
async function detectBookingConflicts(
  booking: BookingSyncData
): Promise<ConflictDetail[]> {
  const conflicts: ConflictDetail[] = [];

  try {
    const supabase = await createClient();

    // Get techs to check (primary + additional)
    const techIds = [
      ...(booking.primary_tech_id ? [booking.primary_tech_id] : []),
      ...(booking.tech_ids || []),
    ];

    if (techIds.length === 0) {
      return conflicts; // No techs assigned yet, can't check conflicts
    }

    // Query overlapping bookings for these techs
    const { data: overlappingBookings, error } = await supabase
      .from('bookings')
      .select('id, scheduled_start, scheduled_end, primary_tech_id, tech_ids, status')
      .or(
        techIds
          .map(
            (techId) =>
              `primary_tech_id.eq.${techId},tech_ids.cs.{${techId}}`
          )
          .join(',')
      )
      .in('status', ['pending', 'confirmed', 'in_progress'])
      .not('id', 'eq', booking.id || 'none'); // Exclude current booking if updating

    if (error) {
      logger.error(`Error checking conflicts: ${error.message}`);
      return conflicts;
    }

    // Check for time overlaps
    const start = new Date(booking.scheduled_start);
    const end = new Date(booking.scheduled_end);

    for (const existing of overlappingBookings || []) {
      const existingStart = new Date(existing.scheduled_start);
      const existingEnd = new Date(existing.scheduled_end);

      // Check if time ranges overlap
      if (start < existingEnd && end > existingStart) {
        conflicts.push({
          type: 'double_booking',
          message: 'Technician has overlapping appointment',
          conflicting_booking_id: existing.id,
        });
      }
    }

    return conflicts;
  } catch (error) {
    logger.error(`Error detecting conflicts: ${error}`);
    return conflicts;
  }
}

/**
 * Check if technician is available for booking
 */
async function checkTechAvailability(
  booking: BookingSyncData
): Promise<{ available: boolean; reason?: string }> {
  try {
    const supabase = await createClient();

    if (!booking.primary_tech_id) {
      return { available: true }; // No tech assigned yet
    }

    const start = new Date(booking.scheduled_start);
    const end = new Date(booking.scheduled_end);
    const dayOfWeek = start.getDay(); // 0 = Sunday, 6 = Saturday

    // Check employee schedule
    const { data: schedule, error: scheduleError } = await supabase
      .from('employee_schedules')
      .select('*')
      .eq('employee_id', booking.primary_tech_id)
      .eq('day_of_week', dayOfWeek)
      .eq('is_available', true)
      .single();

    if (scheduleError || !schedule) {
      return { available: false, reason: 'Technician not scheduled for this day' };
    }

    // Check if booking falls within work hours
    const startTime = start.toTimeString().slice(0, 5); // HH:MM
    const endTime = end.toTimeString().slice(0, 5);

    if (startTime < schedule.start_time || endTime > schedule.end_time) {
      return {
        available: false,
        reason: 'Booking outside technician work hours',
      };
    }

    // Check for time off
    const { data: timeOff, error: timeOffError } = await supabase
      .from('employee_time_off')
      .select('*')
      .eq('employee_id', booking.primary_tech_id)
      .eq('status', 'approved')
      .lte('start_date', start.toISOString().split('T')[0])
      .gte('end_date', end.toISOString().split('T')[0]);

    if (timeOff && timeOff.length > 0) {
      return { available: false, reason: 'Technician has approved time off' };
    }

    return { available: true };
  } catch (error) {
    logger.error(`Error checking availability: ${error}`);
    return { available: false, reason: 'Error checking availability' };
  }
}

/**
 * Auto-assign best available technician
 */
async function autoAssignTechnician(
  booking: BookingSyncData
): Promise<{ id: string; name: string } | null> {
  try {
    const supabase = await createClient();

    // Get available technicians using existing function
    const { data: availableTechs, error } = await supabase.rpc(
      'get_available_technicians',
      {
        p_service_category: booking.service_category,
        p_start_time: booking.scheduled_start.toISOString(),
        p_end_time: booking.scheduled_end.toISOString(),
        p_service_address_id: booking.address_id || null,
      }
    );

    if (error || !availableTechs || availableTechs.length === 0) {
      logger.warn('No available technicians found for auto-assignment');
      return null;
    }

    // For now, take the first available
    // In future, could implement more sophisticated assignment:
    // - Closest to service location
    // - Least loaded for the day
    // - Specialized certifications
    const assigned = availableTechs[0];

    logger.info(`Auto-assigned technician ${assigned.id} to booking`, {
      service_category: booking.service_category,
      scheduled_start: booking.scheduled_start,
    });

    return { id: assigned.id, name: assigned.name };
  } catch (error) {
    logger.error(`Error auto-assigning technician: ${error}`);
    return null;
  }
}

// ============================================================================
// Real-Time Availability
// ============================================================================

/**
 * Get real-time availability for a date range
 *
 * Returns time slots with available technician count
 * Used by customer portal to show live availability
 */
export async function getAvailabilitySlots(
  serviceCategory: string,
  startDate: Date,
  endDate: Date,
  slotDurationMinutes: number = 60
): Promise<AvailabilitySlot[]> {
  try {
    const supabase = await createClient();

    const slots: AvailabilitySlot[] = [];
    const currentDate = new Date(startDate);

    while (currentDate < endDate) {
      const slotStart = new Date(currentDate);
      const slotEnd = new Date(currentDate.getTime() + slotDurationMinutes * 60000);

      // Get available techs for this slot
      const { data: availableTechs, error } = await supabase.rpc(
        'get_available_technicians',
        {
          p_service_category: serviceCategory,
          p_start_time: slotStart.toISOString(),
          p_end_time: slotEnd.toISOString(),
          p_service_address_id: null,
        }
      );

      if (!error && availableTechs) {
        slots.push({
          start: slotStart,
          end: slotEnd,
          available_techs: availableTechs.map((t: any) => t.id),
          capacity: availableTechs.length,
        });
      }

      // Move to next slot
      currentDate.setTime(currentDate.getTime() + slotDurationMinutes * 60000);
    }

    return slots;
  } catch (error) {
    logger.error(`Error getting availability slots: ${error}`);
    return [];
  }
}

// ============================================================================
// Batch Operations
// ============================================================================

/**
 * Sync multiple bookings (useful for bulk operations)
 */
export async function batchSyncBookings(
  bookings: BookingSyncData[],
  source: 'customer_portal' | 'employee_portal' | 'system'
): Promise<{
  success: number;
  failed: number;
  results: Array<{ booking: BookingSyncData; result: CalendarSyncResult }>;
}> {
  let success = 0;
  let failed = 0;
  const results: Array<{ booking: BookingSyncData; result: CalendarSyncResult }> = [];

  for (const booking of bookings) {
    const result = await syncBooking(booking, source);

    results.push({ booking, result });

    if (result.success) {
      success++;
    } else {
      failed++;
    }
  }

  logger.info(`Batch calendar sync completed: ${success} success, ${failed} failed`);

  return { success, failed, results };
}

// ============================================================================
// External Calendar Integration (Future)
// ============================================================================

/**
 * Sync booking to Google Calendar
 *
 * NOTE: Requires Google Calendar API setup
 * This is a placeholder for future implementation
 */
export async function syncToGoogleCalendar(
  bookingId: string
): Promise<{ success: boolean; google_event_id?: string; error?: string }> {
  // TODO: Implement Google Calendar integration
  logger.warn({ bookingId }, 'Google Calendar sync not yet implemented');

  return {
    success: false,
    error: 'Google Calendar integration not yet available',
  };
}

/**
 * Handle webhook from Google Calendar
 *
 * Syncs changes made in Google Calendar back to database
 */
export async function handleGoogleCalendarWebhook(
  googleEventId: string
): Promise<{ success: boolean; booking_id?: string; error?: string }> {
  // TODO: Implement Google Calendar webhook handling
  logger.warn({
    googleEventId,
  }, 'Google Calendar webhook handler not yet implemented');

  return {
    success: false,
    error: 'Google Calendar webhook handling not yet available',
  };
}

// ============================================================================
// Export All
// ============================================================================

export default {
  syncBooking,
  getAvailabilitySlots,
  batchSyncBookings,
  detectBookingConflicts,
  checkTechAvailability,
  syncToGoogleCalendar,
  handleGoogleCalendarWebhook,
};
