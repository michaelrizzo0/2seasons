/**
 * Recurring Maintenance Scheduler
 * Automatically creates maintenance appointments based on schedules
 * Supports various recurrence patterns and customer preferences
 */

import { logger } from '@/lib/logger';
import { addDays, addWeeks, addMonths, addYears, isBefore, isAfter } from 'date-fns';

export interface RecurrencePattern {
  type: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'semiannual' | 'annual' | 'custom';
  interval: number; // e.g., every 2 weeks, every 3 months
  dayOfWeek?: number; // 0 = Sunday for weekly
  dayOfMonth?: number; // 1-31 for monthly
  monthOfYear?: number; // 1-12 for annual
  customDays?: number[]; // Custom days for advanced patterns
}

export interface MaintenanceSchedule {
  id: string;
  customerId: string;
  equipmentId: string;
  serviceType: 'preventive_maintenance' | 'inspection' | 'filter_replacement' | 'tune_up' | 'seasonal_check';
  recurrence: RecurrencePattern;
  startDate: Date;
  endDate?: Date; // Optional end date for schedule
  preferredTimeSlot?: {
    startTime: string; // HH:MM
    endTime: string; // HH:MM
  };
  preferredTechnicianId?: string;
  estimatedDuration: number; // Minutes
  priority: 'low' | 'medium' | 'high';
  notes?: string;
  active: boolean;
  lastGenerated?: Date; // Last time appointments were generated
  nextDue?: Date; // Next scheduled maintenance date
}

export interface GeneratedAppointment {
  scheduleId: string;
  customerId: string;
  equipmentId: string;
  serviceType: string;
  scheduledDate: Date;
  estimatedDuration: number;
  priority: string;
  notes: string;
  source: 'recurring_schedule';
}

/**
 * Calculate next occurrence date based on recurrence pattern
 */
export function calculateNextOccurrence(
  currentDate: Date,
  pattern: RecurrencePattern
): Date {
  switch (pattern.type) {
    case 'daily':
      return addDays(currentDate, pattern.interval);

    case 'weekly':
      let nextWeekly = addWeeks(currentDate, pattern.interval);

      // Adjust to specific day of week if specified
      if (pattern.dayOfWeek !== undefined) {
        const currentDay = nextWeekly.getDay();
        const targetDay = pattern.dayOfWeek;
        const daysToAdd = (targetDay - currentDay + 7) % 7;
        nextWeekly = addDays(nextWeekly, daysToAdd);
      }

      return nextWeekly;

    case 'monthly':
      let nextMonthly = addMonths(currentDate, pattern.interval);

      // Adjust to specific day of month if specified
      if (pattern.dayOfMonth !== undefined) {
        const targetDay = Math.min(
          pattern.dayOfMonth,
          new Date(nextMonthly.getFullYear(), nextMonthly.getMonth() + 1, 0).getDate()
        );
        nextMonthly = new Date(
          nextMonthly.getFullYear(),
          nextMonthly.getMonth(),
          targetDay,
          nextMonthly.getHours(),
          nextMonthly.getMinutes()
        );
      }

      return nextMonthly;

    case 'quarterly':
      return addMonths(currentDate, 3 * pattern.interval);

    case 'semiannual':
      return addMonths(currentDate, 6 * pattern.interval);

    case 'annual':
      let nextAnnual = addYears(currentDate, pattern.interval);

      // Adjust to specific month/day if specified
      if (pattern.monthOfYear !== undefined) {
        nextAnnual = new Date(
          nextAnnual.getFullYear(),
          pattern.monthOfYear - 1,
          pattern.dayOfMonth || currentDate.getDate(),
          nextAnnual.getHours(),
          nextAnnual.getMinutes()
        );
      }

      return nextAnnual;

    case 'custom':
      // Custom pattern using specified days
      if (pattern.customDays && pattern.customDays.length > 0) {
        return addDays(currentDate, pattern.customDays[0]);
      }
      return addDays(currentDate, pattern.interval);

    default:
      return addMonths(currentDate, pattern.interval);
  }
}

/**
 * Generate appointments for a schedule within a date range
 */
export function generateAppointments(
  schedule: MaintenanceSchedule,
  fromDate: Date,
  toDate: Date
): GeneratedAppointment[] {
  const appointments: GeneratedAppointment[] = [];

  if (!schedule.active) {
    return appointments;
  }

  let currentDate = new Date(schedule.lastGenerated || schedule.startDate);

  // If last generated is before the from date, start from fromDate
  if (isBefore(currentDate, fromDate)) {
    currentDate = new Date(fromDate);
  }

  // Generate appointments until toDate or schedule endDate
  while (isBefore(currentDate, toDate)) {
    // Check if past schedule end date
    if (schedule.endDate && isAfter(currentDate, schedule.endDate)) {
      break;
    }

    // Calculate next occurrence
    const nextDate = calculateNextOccurrence(currentDate, schedule.recurrence);

    // Check if within range
    if (isAfter(nextDate, toDate)) {
      break;
    }

    // Apply preferred time slot if specified
    let scheduledDate = nextDate;
    if (schedule.preferredTimeSlot) {
      const [hours, minutes] = schedule.preferredTimeSlot.startTime.split(':');
      scheduledDate = new Date(nextDate);
      scheduledDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    }

    // Create appointment
    appointments.push({
      scheduleId: schedule.id,
      customerId: schedule.customerId,
      equipmentId: schedule.equipmentId,
      serviceType: schedule.serviceType,
      scheduledDate,
      estimatedDuration: schedule.estimatedDuration,
      priority: schedule.priority,
      notes: schedule.notes || `Recurring ${schedule.serviceType}`,
      source: 'recurring_schedule',
    });

    currentDate = nextDate;
  }

  return appointments;
}

/**
 * Check which schedules need appointments generated
 */
export async function processSchedules(
  schedules: MaintenanceSchedule[],
  lookAheadDays: number = 90
): Promise<{
  generated: GeneratedAppointment[];
  schedulesProcessed: number;
  errors: Array<{ scheduleId: string; error: string }>;
}> {
  logger.info({
    schedules: schedules.length,
    lookAheadDays,
  }, 'Processing recurring maintenance schedules');

  const generated: GeneratedAppointment[] = [];
  const errors: Array<{ scheduleId: string; error: string }> = [];
  let schedulesProcessed = 0;

  const now = new Date();
  const futureDate = addDays(now, lookAheadDays);

  for (const schedule of schedules) {
    try {
      if (!schedule.active) {
        continue;
      }

      // Check if schedule is still valid
      if (schedule.endDate && isAfter(now, schedule.endDate)) {
        logger.info(`Schedule ${schedule.id} has ended`);
        continue;
      }

      // Generate appointments
      const appointments = generateAppointments(schedule, now, futureDate);

      if (appointments.length > 0) {
        generated.push(...appointments);
        schedulesProcessed++;

        logger.info(`Generated ${appointments.length} appointments for schedule ${schedule.id}`);
      }
    } catch (error) {
      logger.error(`Error processing schedule ${schedule.id}`, { error });
      errors.push({
        scheduleId: schedule.id,
        error: (error as Error).message,
      });
    }
  }

  logger.info({
    schedulesProcessed,
    appointmentsGenerated: generated.length,
    errors: errors.length,
  }, 'Schedule processing complete');

  return {
    generated,
    schedulesProcessed,
    errors,
  };
}

/**
 * Get maintenance schedule recommendations based on equipment
 */
export function getMaintenanceRecommendations(equipment: {
  type: string;
  manufacturer: string;
  model: string;
  installDate: Date;
  lastMaintenance?: Date;
}): RecurrencePattern {
  // Recommended maintenance schedules by equipment type
  const recommendations: Record<string, RecurrencePattern> = {
    hvac_system: {
      type: 'semiannual',
      interval: 1, // Every 6 months
      monthOfYear: 4, // April and October
    },
    furnace: {
      type: 'annual',
      interval: 1,
      monthOfYear: 9, // September (before winter)
    },
    air_conditioner: {
      type: 'annual',
      interval: 1,
      monthOfYear: 4, // April (before summer)
    },
    heat_pump: {
      type: 'semiannual',
      interval: 1,
    },
    air_filter: {
      type: 'monthly',
      interval: 3, // Every 3 months
    },
    thermostat: {
      type: 'annual',
      interval: 1,
    },
    humidifier: {
      type: 'annual',
      interval: 1,
      monthOfYear: 10, // October
    },
    dehumidifier: {
      type: 'annual',
      interval: 1,
      monthOfYear: 5, // May
    },
    ductwork: {
      type: 'annual',
      interval: 2, // Every 2 years
    },
    default: {
      type: 'annual',
      interval: 1,
    },
  };

  return recommendations[equipment.type] || recommendations.default;
}

/**
 * Create seasonal maintenance schedule
 * Automatically schedules maintenance before heating/cooling seasons
 */
export function createSeasonalSchedule(
  customerId: string,
  equipmentId: string,
  equipmentType: string
): MaintenanceSchedule {
  const now = new Date();

  // Heating equipment: service in fall
  // Cooling equipment: service in spring
  const isHeating = ['furnace', 'boiler', 'heat_pump'].includes(equipmentType);
  const month = isHeating ? 9 : 4; // September or April

  const schedule: MaintenanceSchedule = {
    id: `seasonal-${customerId}-${equipmentId}`,
    customerId,
    equipmentId,
    serviceType: 'seasonal_check',
    recurrence: {
      type: 'annual',
      interval: 1,
      monthOfYear: month,
      dayOfMonth: 1,
    },
    startDate: new Date(now.getFullYear(), month - 1, 1),
    estimatedDuration: 90, // 90 minutes
    priority: 'medium',
    notes: `Annual seasonal ${isHeating ? 'heating' : 'cooling'} system check`,
    active: true,
  };

  return schedule;
}

/**
 * Calculate optimal maintenance dates based on usage patterns
 */
export function optimizeMaintenanceTiming(
  usageHistory: Array<{
    date: Date;
    hoursRun: number;
    incidents: number;
  }>,
  currentSchedule: MaintenanceSchedule
): Date[] {
  // Analyze usage patterns
  const highUsageMonths: number[] = [];
  const monthlyUsage = new Map<number, number>();

  usageHistory.forEach((record) => {
    const month = record.date.getMonth();
    const current = monthlyUsage.get(month) || 0;
    monthlyUsage.set(month, current + record.hoursRun);
  });

  // Find months with above-average usage
  const values = Array.from(monthlyUsage.values());
  const avgUsage = values.reduce((sum, val) => sum + val, 0) / values.length;

  monthlyUsage.forEach((usage, month) => {
    if (usage > avgUsage * 1.2) {
      highUsageMonths.push(month);
    }
  });

  // Recommend maintenance before high usage periods
  const optimizedDates: Date[] = [];
  const currentYear = new Date().getFullYear();

  highUsageMonths.forEach((month) => {
    // Schedule maintenance 1 month before high usage
    const maintenanceMonth = month === 0 ? 11 : month - 1;
    optimizedDates.push(new Date(currentYear, maintenanceMonth, 1));
  });

  return optimizedDates;
}

/**
 * Check if maintenance is overdue
 */
export function isMaintenanceOverdue(
  lastMaintenance: Date,
  recurrence: RecurrencePattern,
  gracePeriodDays: number = 14
): boolean {
  const nextDue = calculateNextOccurrence(lastMaintenance, recurrence);
  const overdueDate = addDays(nextDue, gracePeriodDays);

  return isAfter(new Date(), overdueDate);
}

/**
 * Get upcoming maintenance appointments
 */
export function getUpcomingMaintenance(
  schedules: MaintenanceSchedule[],
  days: number = 30
): Array<{
  schedule: MaintenanceSchedule;
  nextDue: Date;
  daysUntilDue: number;
  isOverdue: boolean;
}> {
  const now = new Date();
  const upcoming: Array<{
    schedule: MaintenanceSchedule;
    nextDue: Date;
    daysUntilDue: number;
    isOverdue: boolean;
  }> = [];

  schedules.forEach((schedule) => {
    if (!schedule.active) return;

    const nextDue = schedule.nextDue || calculateNextOccurrence(
      schedule.lastGenerated || schedule.startDate,
      schedule.recurrence
    );

    const daysUntilDue = Math.floor(
      (nextDue.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysUntilDue <= days) {
      upcoming.push({
        schedule,
        nextDue,
        daysUntilDue,
        isOverdue: daysUntilDue < 0,
      });
    }
  });

  // Sort by next due date
  return upcoming.sort((a, b) => a.nextDue.getTime() - b.nextDue.getTime());
}

export default {
  calculateNextOccurrence,
  generateAppointments,
  processSchedules,
  getMaintenanceRecommendations,
  createSeasonalSchedule,
  optimizeMaintenanceTiming,
  isMaintenanceOverdue,
  getUpcomingMaintenance,
};
