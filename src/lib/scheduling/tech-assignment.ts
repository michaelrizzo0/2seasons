/**
 * Automatic Technician Assignment System
 * Intelligently assigns appointments to technicians based on:
 * - Proximity to job site
 * - Skill level match
 * - Current workload
 * - Equipment permissions
 * - Historical performance
 * - Availability and preferences
 */

import { logger } from '@/lib/logger';
import { calculateDistance, calculateTravelTime } from './route-optimizer';

export interface Technician {
  id: string;
  name: string;
  email: string;
  phone: string;
  currentLocation: {
    latitude: number;
    longitude: number;
    address: string;
  };
  homeLocation: {
    latitude: number;
    longitude: number;
    address: string;
  };
  skills: string[]; // e.g., ['hvac', 'refrigeration', 'electrical', 'plumbing']
  skillLevel: 'junior' | 'intermediate' | 'senior' | 'master';
  certifications: string[]; // e.g., ['EPA 608', 'NATE', 'OSHA 10']
  equipmentPermissions: string[]; // Equipment IDs tech is authorized to service
  availability: {
    dayOfWeek: number; // 0 = Sunday, 6 = Saturday
    startTime: string; // HH:MM
    endTime: string; // HH:MM
  }[];
  currentWorkload: {
    appointmentsToday: number;
    appointmentsThisWeek: number;
    hoursWorkedToday: number;
    hoursWorkedThisWeek: number;
  };
  performance: {
    averageRating: number; // 1-5
    completionRate: number; // 0-1
    averageServiceTime: number; // Minutes
    customerSatisfaction: number; // 0-1
    onTimeRate: number; // 0-1
  };
  preferences?: {
    maxDailyAppointments: number;
    maxDailyMiles: number;
    preferredServiceTypes: string[];
    avoidServiceTypes: string[];
  };
  status: 'available' | 'busy' | 'on_break' | 'offline' | 'emergency';
}

export interface Appointment {
  id: string;
  customerId: string;
  customerLocation: {
    latitude: number;
    longitude: number;
    address: string;
  };
  serviceType: string; // e.g., 'maintenance', 'repair', 'installation'
  requiredSkills: string[];
  requiredCertifications?: string[];
  equipmentId?: string;
  estimatedDuration: number; // Minutes
  priority: 'low' | 'medium' | 'high' | 'emergency';
  scheduledDate: Date;
  timeWindow?: {
    start: Date;
    end: Date;
  };
  specialRequirements?: string[];
}

export interface AssignmentScore {
  technicianId: string;
  totalScore: number;
  breakdown: {
    proximityScore: number;
    skillScore: number;
    workloadScore: number;
    performanceScore: number;
    availabilityScore: number;
    preferenceScore: number;
  };
  estimatedTravelTime: number; // Minutes
  estimatedDistance: number; // Miles
}

export interface AssignmentResult {
  appointment: Appointment;
  assignedTechnician: Technician | null;
  score: AssignmentScore | null;
  alternativeTechnicians: AssignmentScore[];
  reason: string;
}

/**
 * Calculate proximity score (0-100)
 * Higher score for closer technicians
 */
function calculateProximityScore(
  tech: Technician,
  appointment: Appointment
): { score: number; distance: number; travelTime: number } {
  const distance = calculateDistance(
    tech.currentLocation.latitude,
    tech.currentLocation.longitude,
    appointment.customerLocation.latitude,
    appointment.customerLocation.longitude
  );

  const travelTime = calculateTravelTime(distance);

  // Score decreases as distance increases
  // 100 for 0 miles, 0 for 50+ miles
  const score = Math.max(0, 100 - distance * 2);

  return { score, distance, travelTime };
}

/**
 * Calculate skill match score (0-100)
 * Checks if tech has required skills and appropriate level
 */
function calculateSkillScore(
  tech: Technician,
  appointment: Appointment
): number {
  // Check if tech has all required skills
  const hasRequiredSkills = appointment.requiredSkills.every((skill) =>
    tech.skills.includes(skill)
  );

  if (!hasRequiredSkills) {
    return 0; // Cannot perform job
  }

  // Check certifications if required
  if (appointment.requiredCertifications) {
    const hasRequiredCerts = appointment.requiredCertifications.every((cert) =>
      tech.certifications.includes(cert)
    );

    if (!hasRequiredCerts) {
      return 0; // Not certified
    }
  }

  // Check equipment permissions if applicable
  if (appointment.equipmentId) {
    if (!tech.equipmentPermissions.includes(appointment.equipmentId)) {
      return 0; // Not authorized for this equipment
    }
  }

  // Skill level multiplier
  const skillLevelMultiplier = {
    junior: 0.7,
    intermediate: 0.85,
    senior: 1.0,
    master: 1.0,
  };

  // Service type complexity
  const serviceComplexity = {
    maintenance: 0.5,
    repair: 0.75,
    installation: 1.0,
    emergency: 1.0,
  };

  const complexity =
    serviceComplexity[appointment.serviceType as keyof typeof serviceComplexity] ||
    0.5;
  const multiplier =
    skillLevelMultiplier[tech.skillLevel as keyof typeof skillLevelMultiplier];

  // Junior techs get lower scores for complex jobs
  if (complexity > multiplier) {
    return Math.round(multiplier * 100);
  }

  return 100;
}

/**
 * Calculate workload score (0-100)
 * Higher score for techs with lighter workload
 */
function calculateWorkloadScore(tech: Technician): number {
  const maxAppointmentsPerDay =
    tech.preferences?.maxDailyAppointments || 8;
  const maxHoursPerDay = 8;

  // Check current appointments
  const appointmentLoad =
    tech.currentWorkload.appointmentsToday / maxAppointmentsPerDay;

  // Check hours worked
  const hoursLoad = tech.currentWorkload.hoursWorkedToday / maxHoursPerDay;

  // Use the higher load factor
  const loadFactor = Math.max(appointmentLoad, hoursLoad);

  // Invert so lower workload = higher score
  const score = Math.max(0, (1 - loadFactor) * 100);

  return score;
}

/**
 * Calculate performance score (0-100)
 * Based on historical performance metrics
 */
function calculatePerformanceScore(tech: Technician): number {
  const {
    averageRating,
    completionRate,
    customerSatisfaction,
    onTimeRate,
  } = tech.performance;

  // Weighted average of performance metrics
  const score =
    averageRating * 20 + // Out of 5, so * 20 = 100
    completionRate * 30 + // 30% weight
    customerSatisfaction * 30 + // 30% weight
    onTimeRate * 20; // 20% weight

  return Math.round(score);
}

/**
 * Calculate availability score (0-100)
 * Checks if tech is available at scheduled time
 */
function calculateAvailabilityScore(
  tech: Technician,
  appointment: Appointment
): number {
  // Check status
  if (tech.status === 'offline' || tech.status === 'busy') {
    return 0;
  }

  if (tech.status === 'on_break') {
    return 30; // Can be called back if needed
  }

  // Check day/time availability
  const appointmentDate = new Date(appointment.scheduledDate);
  const dayOfWeek = appointmentDate.getDay();

  const availability = tech.availability.find(
    (avail) => avail.dayOfWeek === dayOfWeek
  );

  if (!availability) {
    return 0; // Not available on this day
  }

  // Check time window
  const appointmentTime = appointmentDate.toTimeString().slice(0, 5);

  if (
    appointmentTime >= availability.startTime &&
    appointmentTime <= availability.endTime
  ) {
    return tech.status === 'available' ? 100 : 80;
  }

  return 0; // Outside working hours
}

/**
 * Calculate preference score (0-100)
 * Based on tech's service type preferences
 */
function calculatePreferenceScore(
  tech: Technician,
  appointment: Appointment
): number {
  if (!tech.preferences) {
    return 50; // Neutral if no preferences set
  }

  const { preferredServiceTypes, avoidServiceTypes } = tech.preferences;

  // Check if service type is in avoid list
  if (avoidServiceTypes?.includes(appointment.serviceType)) {
    return 20; // Low score but not zero (can still assign if necessary)
  }

  // Check if service type is preferred
  if (preferredServiceTypes?.includes(appointment.serviceType)) {
    return 100;
  }

  return 50; // Neutral
}

/**
 * Calculate total assignment score
 */
function calculateTotalScore(
  tech: Technician,
  appointment: Appointment
): AssignmentScore {
  const proximity = calculateProximityScore(tech, appointment);
  const skill = calculateSkillScore(tech, appointment);
  const workload = calculateWorkloadScore(tech);
  const performance = calculatePerformanceScore(tech);
  const availability = calculateAvailabilityScore(tech, appointment);
  const preference = calculatePreferenceScore(tech, appointment);

  // Weighted total score
  // Weights adjusted based on importance
  const weights = {
    proximity: 0.25,
    skill: 0.30, // Most important - must be qualified
    workload: 0.15,
    performance: 0.15,
    availability: 0.10,
    preference: 0.05,
  };

  // Emergency appointments prioritize proximity and availability
  if (appointment.priority === 'emergency') {
    weights.proximity = 0.35;
    weights.availability = 0.25;
    weights.skill = 0.30;
    weights.workload = 0.05;
    weights.performance = 0.05;
    weights.preference = 0.0;
  }

  const totalScore =
    proximity.score * weights.proximity +
    skill * weights.skill +
    workload * weights.workload +
    performance * weights.performance +
    availability * weights.availability +
    preference * weights.preference;

  return {
    technicianId: tech.id,
    totalScore: Math.round(totalScore),
    breakdown: {
      proximityScore: Math.round(proximity.score),
      skillScore: Math.round(skill),
      workloadScore: Math.round(workload),
      performanceScore: Math.round(performance),
      availabilityScore: Math.round(availability),
      preferenceScore: Math.round(preference),
    },
    estimatedTravelTime: proximity.travelTime,
    estimatedDistance: proximity.distance,
  };
}

/**
 * Assign technician to appointment
 */
export async function assignTechnician(
  appointment: Appointment,
  availableTechnicians: Technician[]
): Promise<AssignmentResult> {
  logger.info({
    appointmentId: appointment.id,
    serviceType: appointment.serviceType,
    priority: appointment.priority,
    availableTechnicians: availableTechnicians.length,
  }, 'Starting technician assignment');

  // Calculate scores for all technicians
  const scores: AssignmentScore[] = availableTechnicians
    .map((tech) => calculateTotalScore(tech, appointment))
    .filter((score) => score.breakdown.skillScore > 0) // Must be qualified
    .sort((a, b) => b.totalScore - a.totalScore);

  if (scores.length === 0) {
    logger.warn({
      appointmentId: appointment.id,
      requiredSkills: appointment.requiredSkills,
    }, 'No qualified technicians found');

    return {
      appointment,
      assignedTechnician: null,
      score: null,
      alternativeTechnicians: [],
      reason: 'No qualified technicians available',
    };
  }

  // Get best match
  const bestScore = scores[0];
  const assignedTech = availableTechnicians.find(
    (t) => t.id === bestScore.technicianId
  )!;

  // Get alternatives (top 3)
  const alternatives = scores.slice(1, 4);

  logger.info({
    appointmentId: appointment.id,
    technicianId: assignedTech.id,
    score: bestScore.totalScore,
    distance: bestScore.estimatedDistance,
    travelTime: bestScore.estimatedTravelTime,
  }, 'Technician assigned');

  return {
    appointment,
    assignedTechnician: assignedTech,
    score: bestScore,
    alternativeTechnicians: alternatives,
    reason: `Best match with score ${bestScore.totalScore}/100`,
  };
}

/**
 * Batch assign multiple appointments
 * Considers overall optimization, not just individual assignments
 */
export async function batchAssignAppointments(
  appointments: Appointment[],
  availableTechnicians: Technician[]
): Promise<AssignmentResult[]> {
  logger.info({
    appointments: appointments.length,
    technicians: availableTechnicians.length,
  }, 'Starting batch assignment');

  const results: AssignmentResult[] = [];
  const techWorkload = new Map<string, number>();

  // Initialize workload tracking
  availableTechnicians.forEach((tech) => {
    techWorkload.set(tech.id, tech.currentWorkload.appointmentsToday);
  });

  // Sort appointments by priority
  const sortedAppointments = [...appointments].sort((a, b) => {
    const priorityValue = {
      emergency: 4,
      high: 3,
      medium: 2,
      low: 1,
    };
    return (
      priorityValue[b.priority] - priorityValue[a.priority] ||
      a.scheduledDate.getTime() - b.scheduledDate.getTime()
    );
  });

  // Assign each appointment
  for (const appointment of sortedAppointments) {
    // Update workload for tech availability
    const techsWithUpdatedWorkload = availableTechnicians.map((tech) => ({
      ...tech,
      currentWorkload: {
        ...tech.currentWorkload,
        appointmentsToday: techWorkload.get(tech.id) || 0,
      },
    }));

    const result = await assignTechnician(
      appointment,
      techsWithUpdatedWorkload
    );

    if (result.assignedTechnician) {
      // Update workload
      const currentLoad = techWorkload.get(result.assignedTechnician.id) || 0;
      techWorkload.set(result.assignedTechnician.id, currentLoad + 1);
    }

    results.push(result);
  }

  const assignedCount = results.filter(
    (r) => r.assignedTechnician !== null
  ).length;

  logger.info({
    total: appointments.length,
    assigned: assignedCount,
    unassigned: appointments.length - assignedCount,
  }, 'Batch assignment complete');

  return results;
}

/**
 * Re-assign appointment (for rescheduling or tech unavailability)
 */
export async function reassignAppointment(
  appointment: Appointment,
  currentTechnicianId: string,
  availableTechnicians: Technician[],
  reason: string
): Promise<AssignmentResult> {
  logger.info({
    appointmentId: appointment.id,
    currentTechnicianId,
    reason,
  }, 'Reassigning appointment');

  // Exclude current technician
  const alternativeTechs = availableTechnicians.filter(
    (t) => t.id !== currentTechnicianId
  );

  return assignTechnician(appointment, alternativeTechs);
}

/**
 * Find best technician for emergency appointment
 * Prioritizes proximity and immediate availability
 */
export async function assignEmergencyTechnician(
  appointment: Appointment,
  allTechnicians: Technician[]
): Promise<AssignmentResult> {
  logger.warn({
    appointmentId: appointment.id,
    location: appointment.customerLocation.address,
  }, 'Emergency assignment requested');

  // Filter for immediately available techs
  const availableTechs = allTechnicians.filter(
    (tech) => tech.status === 'available' || tech.status === 'on_break'
  );

  // Override appointment priority
  const emergencyAppointment = {
    ...appointment,
    priority: 'emergency' as const,
  };

  return assignTechnician(emergencyAppointment, availableTechs);
}

export default {
  assignTechnician,
  batchAssignAppointments,
  reassignAppointment,
  assignEmergencyTechnician,
};
