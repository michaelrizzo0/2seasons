/**
 * Equipment Performance Reporting
 * Tracks equipment reliability, maintenance costs, and lifecycle analytics
 */

import { logger } from '@/lib/logger';
import { differenceInDays, differenceInMonths, format } from 'date-fns';

export interface EquipmentPerformanceData {
  equipmentId: string;
  equipmentType: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  installDate: Date;
  warrantyExpiry?: Date;
  customerId: string;
  customerName: string;
  location: string;
}

export interface MaintenanceRecord {
  id: string;
  equipmentId: string;
  date: Date;
  type: 'preventive' | 'repair' | 'emergency' | 'inspection';
  description: string;
  technicianId: string;
  technicianName: string;
  laborCost: number;
  partsCost: number;
  totalCost: number;
  timeSpent: number; // minutes
  partsReplaced: string[];
  issues?: string[];
}

export interface EquipmentFailure {
  id: string;
  equipmentId: string;
  date: Date;
  failureType: string;
  severity: 'minor' | 'moderate' | 'major' | 'critical';
  downtime: number; // hours
  rootCause?: string;
  repairCost: number;
  customerImpact: 'none' | 'low' | 'medium' | 'high';
}

export interface EquipmentPerformanceMetrics {
  equipmentId: string;
  equipmentType: string;
  manufacturer: string;
  model: string;
  age: {
    days: number;
    months: number;
    years: number;
  };
  reliability: {
    mtbf: number; // Mean Time Between Failures (days)
    failureRate: number; // Failures per year
    uptime: number; // Percentage
    totalFailures: number;
  };
  maintenance: {
    totalCost: number;
    costPerMonth: number;
    preventiveCount: number;
    repairCount: number;
    emergencyCount: number;
    averageCostPerVisit: number;
    maintenanceFrequency: number; // Days between maintenance
  };
  efficiency: {
    rating: 'excellent' | 'good' | 'fair' | 'poor';
    score: number; // 0-100
    energyEfficiencyTrend: 'improving' | 'stable' | 'declining';
    performanceDegradation: number; // Percentage decline
  };
  warranty: {
    isUnderWarranty: boolean;
    daysRemaining: number;
    warrantyClaims: number;
    warrantySavings: number;
  };
  lifecycle: {
    phase: 'new' | 'mature' | 'aging' | 'end-of-life';
    remainingLifeEstimate: number; // Years
    replacementRecommended: boolean;
    replacementPriority: 'low' | 'medium' | 'high' | 'urgent';
  };
  financials: {
    totalInvestment: number; // Purchase + installation
    totalMaintenanceCost: number;
    totalCostOfOwnership: number;
    costPerYear: number;
    roi: number; // Return on investment percentage
  };
}

export interface ManufacturerAnalysis {
  manufacturer: string;
  equipmentCount: number;
  averageReliability: number;
  averageMaintenanceCost: number;
  averageMTBF: number;
  failureRate: number;
  rating: 'excellent' | 'good' | 'fair' | 'poor';
  recommendationScore: number; // 0-100
}

export interface EquipmentTypeAnalysis {
  equipmentType: string;
  totalUnits: number;
  averageAge: number;
  averageMaintenanceCost: number;
  averageMTBF: number;
  totalRevenue: number;
  profitMargin: number;
  demandTrend: 'increasing' | 'stable' | 'decreasing';
}

/**
 * Calculate comprehensive equipment performance metrics
 */
export function calculateEquipmentPerformance(
  equipment: EquipmentPerformanceData,
  maintenanceRecords: MaintenanceRecord[],
  failures: EquipmentFailure[],
  purchasePrice: number = 0
): EquipmentPerformanceMetrics {
  const now = new Date();
  const ageInDays = differenceInDays(now, equipment.installDate);
  const ageInMonths = differenceInMonths(now, equipment.installDate);
  const ageInYears = ageInDays / 365;

  // Reliability metrics
  const totalFailures = failures.length;
  const mtbf = totalFailures > 0 ? ageInDays / totalFailures : ageInDays;
  const failureRate = totalFailures / Math.max(ageInYears, 0.1);
  const totalDowntime = failures.reduce((sum, f) => sum + f.downtime, 0);
  const totalOperationalHours = ageInDays * 24;
  const uptime = ((totalOperationalHours - totalDowntime) / totalOperationalHours) * 100;

  // Maintenance metrics
  const totalMaintenanceCost = maintenanceRecords.reduce(
    (sum, r) => sum + r.totalCost,
    0
  );
  const costPerMonth = ageInMonths > 0 ? totalMaintenanceCost / ageInMonths : 0;
  const preventiveCount = maintenanceRecords.filter(
    (r) => r.type === 'preventive'
  ).length;
  const repairCount = maintenanceRecords.filter((r) => r.type === 'repair').length;
  const emergencyCount = maintenanceRecords.filter(
    (r) => r.type === 'emergency'
  ).length;
  const averageCostPerVisit =
    maintenanceRecords.length > 0
      ? totalMaintenanceCost / maintenanceRecords.length
      : 0;

  // Calculate maintenance frequency
  const sortedMaintenance = [...maintenanceRecords].sort(
    (a, b) => a.date.getTime() - b.date.getTime()
  );
  const maintenanceIntervals =
    sortedMaintenance.length > 1
      ? sortedMaintenance.slice(1).map((record, i) => {
          return differenceInDays(record.date, sortedMaintenance[i].date);
        })
      : [];
  const maintenanceFrequency =
    maintenanceIntervals.length > 0
      ? maintenanceIntervals.reduce((sum, days) => sum + days, 0) /
        maintenanceIntervals.length
      : 0;

  // Efficiency rating
  let efficiencyScore = 100;
  efficiencyScore -= Math.min(30, failureRate * 5); // Penalize for failures
  efficiencyScore -= Math.min(20, (emergencyCount / Math.max(ageInYears, 1)) * 5);
  efficiencyScore -= Math.min(20, Math.max(0, 100 - uptime) * 2);
  efficiencyScore = Math.max(0, Math.round(efficiencyScore));

  const efficiencyRating =
    efficiencyScore >= 85
      ? 'excellent'
      : efficiencyScore >= 70
      ? 'good'
      : efficiencyScore >= 50
      ? 'fair'
      : 'poor';

  // Analyze performance trend (last 6 months vs previous 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

  const recentFailures = failures.filter((f) => f.date >= sixMonthsAgo).length;
  const previousFailures = failures.filter(
    (f) => f.date >= twelveMonthsAgo && f.date < sixMonthsAgo
  ).length;

  let energyEfficiencyTrend: 'improving' | 'stable' | 'declining' = 'stable';
  if (recentFailures > previousFailures * 1.2) {
    energyEfficiencyTrend = 'declining';
  } else if (recentFailures < previousFailures * 0.8) {
    energyEfficiencyTrend = 'improving';
  }

  const performanceDegradation =
    previousFailures > 0
      ? Math.round(((recentFailures - previousFailures) / previousFailures) * 100)
      : 0;

  // Warranty analysis
  const isUnderWarranty = equipment.warrantyExpiry
    ? equipment.warrantyExpiry > now
    : false;
  const daysRemaining = equipment.warrantyExpiry
    ? Math.max(0, differenceInDays(equipment.warrantyExpiry, now))
    : 0;

  const warrantyClaims = isUnderWarranty
    ? failures.filter((f) => f.date <= (equipment.warrantyExpiry || new Date()))
        .length
    : 0;
  const warrantySavings = isUnderWarranty
    ? failures
        .filter((f) => f.date <= (equipment.warrantyExpiry || new Date()))
        .reduce((sum, f) => sum + f.repairCost, 0)
    : 0;

  // Lifecycle analysis
  const expectedLifespan = getExpectedLifespan(equipment.equipmentType);
  const lifecyclePhase: 'new' | 'mature' | 'aging' | 'end-of-life' =
    ageInYears < 3
      ? 'new'
      : ageInYears < expectedLifespan * 0.6
      ? 'mature'
      : ageInYears < expectedLifespan * 0.9
      ? 'aging'
      : 'end-of-life';

  const remainingLifeEstimate = Math.max(0, expectedLifespan - ageInYears);

  // Replacement recommendation logic
  const replacementRecommended =
    lifecyclePhase === 'end-of-life' ||
    (lifecyclePhase === 'aging' &&
      (efficiencyRating === 'poor' || failureRate > 3)) ||
    (costPerMonth > purchasePrice / expectedLifespan / 12 && ageInYears > 5);

  const replacementPriority: 'low' | 'medium' | 'high' | 'urgent' =
    lifecyclePhase === 'end-of-life' || failureRate > 5
      ? 'urgent'
      : replacementRecommended && efficiencyRating === 'poor'
      ? 'high'
      : replacementRecommended
      ? 'medium'
      : 'low';

  // Financial analysis
  const totalInvestment = purchasePrice;
  const totalCostOfOwnership = totalInvestment + totalMaintenanceCost;
  const costPerYear = ageInYears > 0 ? totalCostOfOwnership / ageInYears : 0;

  // Simplified ROI calculation (energy savings + reduced downtime)
  const estimatedAnnualSavings = purchasePrice * 0.15; // 15% annual savings estimate
  const roi =
    totalInvestment > 0
      ? ((estimatedAnnualSavings * ageInYears - totalMaintenanceCost) /
          totalInvestment) *
        100
      : 0;

  return {
    equipmentId: equipment.equipmentId,
    equipmentType: equipment.equipmentType,
    manufacturer: equipment.manufacturer,
    model: equipment.model,
    age: {
      days: ageInDays,
      months: ageInMonths,
      years: Math.round(ageInYears * 10) / 10,
    },
    reliability: {
      mtbf: Math.round(mtbf),
      failureRate: Math.round(failureRate * 10) / 10,
      uptime: Math.round(uptime * 100) / 100,
      totalFailures,
    },
    maintenance: {
      totalCost: Math.round(totalMaintenanceCost * 100) / 100,
      costPerMonth: Math.round(costPerMonth * 100) / 100,
      preventiveCount,
      repairCount,
      emergencyCount,
      averageCostPerVisit: Math.round(averageCostPerVisit * 100) / 100,
      maintenanceFrequency: Math.round(maintenanceFrequency),
    },
    efficiency: {
      rating: efficiencyRating,
      score: efficiencyScore,
      energyEfficiencyTrend,
      performanceDegradation,
    },
    warranty: {
      isUnderWarranty,
      daysRemaining,
      warrantyClaims,
      warrantySavings: Math.round(warrantySavings * 100) / 100,
    },
    lifecycle: {
      phase: lifecyclePhase,
      remainingLifeEstimate: Math.round(remainingLifeEstimate * 10) / 10,
      replacementRecommended,
      replacementPriority,
    },
    financials: {
      totalInvestment: Math.round(totalInvestment * 100) / 100,
      totalMaintenanceCost: Math.round(totalMaintenanceCost * 100) / 100,
      totalCostOfOwnership: Math.round(totalCostOfOwnership * 100) / 100,
      costPerYear: Math.round(costPerYear * 100) / 100,
      roi: Math.round(roi * 100) / 100,
    },
  };
}

/**
 * Get expected lifespan for equipment type (in years)
 */
function getExpectedLifespan(equipmentType: string): number {
  const lifespans: Record<string, number> = {
    'central-ac': 15,
    'heat-pump': 15,
    'gas-furnace': 20,
    'electric-furnace': 20,
    'boiler': 15,
    'ductless-mini-split': 20,
    'water-heater': 10,
    'thermostat': 10,
    'air-handler': 15,
  };

  return lifespans[equipmentType.toLowerCase()] || 15;
}

/**
 * Analyze manufacturer reliability across all equipment
 */
export function analyzeManufacturerPerformance(
  allEquipment: EquipmentPerformanceData[],
  allMaintenance: MaintenanceRecord[],
  allFailures: EquipmentFailure[]
): ManufacturerAnalysis[] {
  const manufacturerMap = new Map<string, EquipmentPerformanceData[]>();

  // Group equipment by manufacturer
  allEquipment.forEach((equipment) => {
    const manufacturer = equipment.manufacturer;
    if (!manufacturerMap.has(manufacturer)) {
      manufacturerMap.set(manufacturer, []);
    }
    manufacturerMap.get(manufacturer)!.push(equipment);
  });

  const analyses: ManufacturerAnalysis[] = [];

  manufacturerMap.forEach((equipment, manufacturer) => {
    const equipmentIds = equipment.map((e) => e.equipmentId);

    // Calculate aggregate metrics
    const manufacturerMaintenance = allMaintenance.filter((m) =>
      equipmentIds.includes(m.equipmentId)
    );
    const manufacturerFailures = allFailures.filter((f) =>
      equipmentIds.includes(f.equipmentId)
    );

    const totalMaintenanceCost = manufacturerMaintenance.reduce(
      (sum, m) => sum + m.totalCost,
      0
    );
    const averageMaintenanceCost =
      equipment.length > 0 ? totalMaintenanceCost / equipment.length : 0;

    const totalAge = equipment.reduce((sum, e) => {
      return sum + differenceInDays(new Date(), e.installDate);
    }, 0);

    const totalFailures = manufacturerFailures.length;
    const averageMTBF =
      totalFailures > 0 ? totalAge / totalFailures : totalAge / equipment.length;
    const failureRate = totalFailures / (totalAge / 365);

    // Calculate reliability score (0-100)
    let reliabilityScore = 100;
    reliabilityScore -= Math.min(40, failureRate * 10);
    reliabilityScore -= Math.min(30, averageMaintenanceCost / 100);
    reliabilityScore = Math.max(0, Math.round(reliabilityScore));

    const rating =
      reliabilityScore >= 85
        ? 'excellent'
        : reliabilityScore >= 70
        ? 'good'
        : reliabilityScore >= 50
        ? 'fair'
        : 'poor';

    analyses.push({
      manufacturer,
      equipmentCount: equipment.length,
      averageReliability: reliabilityScore,
      averageMaintenanceCost: Math.round(averageMaintenanceCost * 100) / 100,
      averageMTBF: Math.round(averageMTBF),
      failureRate: Math.round(failureRate * 100) / 100,
      rating,
      recommendationScore: reliabilityScore,
    });
  });

  // Sort by recommendation score
  return analyses.sort((a, b) => b.recommendationScore - a.recommendationScore);
}

/**
 * Analyze equipment type performance and profitability
 */
export function analyzeEquipmentTypePerformance(
  allEquipment: EquipmentPerformanceData[],
  allMaintenance: MaintenanceRecord[],
  allFailures: EquipmentFailure[]
): EquipmentTypeAnalysis[] {
  const typeMap = new Map<string, EquipmentPerformanceData[]>();

  // Group equipment by type
  allEquipment.forEach((equipment) => {
    const type = equipment.equipmentType;
    if (!typeMap.has(type)) {
      typeMap.set(type, []);
    }
    typeMap.get(type)!.push(equipment);
  });

  const analyses: EquipmentTypeAnalysis[] = [];

  typeMap.forEach((equipment, equipmentType) => {
    const equipmentIds = equipment.map((e) => e.equipmentId);

    // Calculate metrics
    const typeMaintenance = allMaintenance.filter((m) =>
      equipmentIds.includes(m.equipmentId)
    );
    const typeFailures = allFailures.filter((f) =>
      equipmentIds.includes(f.equipmentId)
    );

    const totalAge = equipment.reduce((sum, e) => {
      return sum + differenceInDays(new Date(), e.installDate);
    }, 0);
    const averageAge = equipment.length > 0 ? totalAge / equipment.length / 365 : 0;

    const totalMaintenanceCost = typeMaintenance.reduce(
      (sum, m) => sum + m.totalCost,
      0
    );
    const averageMaintenanceCost =
      equipment.length > 0 ? totalMaintenanceCost / equipment.length : 0;

    const totalFailures = typeFailures.length;
    const averageMTBF =
      totalFailures > 0 ? totalAge / totalFailures : totalAge / equipment.length;

    // Calculate revenue (total maintenance revenue)
    const totalRevenue = typeMaintenance.reduce((sum, m) => {
      return sum + m.totalCost * 1.4; // 40% markup
    }, 0);

    const profitMargin = totalRevenue > 0 ? ((totalRevenue - totalMaintenanceCost) / totalRevenue) * 100 : 0;

    // Analyze demand trend (recent installations vs older)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const recentInstalls = equipment.filter(
      (e) => e.installDate >= sixMonthsAgo
    ).length;
    const previousInstalls = equipment.filter(
      (e) => e.installDate >= twelveMonthsAgo && e.installDate < sixMonthsAgo
    ).length;

    const demandTrend: 'increasing' | 'stable' | 'decreasing' =
      recentInstalls > previousInstalls * 1.2
        ? 'increasing'
        : recentInstalls < previousInstalls * 0.8
        ? 'decreasing'
        : 'stable';

    analyses.push({
      equipmentType,
      totalUnits: equipment.length,
      averageAge: Math.round(averageAge * 10) / 10,
      averageMaintenanceCost: Math.round(averageMaintenanceCost * 100) / 100,
      averageMTBF: Math.round(averageMTBF),
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      profitMargin: Math.round(profitMargin * 100) / 100,
      demandTrend,
    });
  });

  return analyses.sort((a, b) => b.totalRevenue - a.totalRevenue);
}

/**
 * Generate equipment replacement recommendations
 */
export function generateReplacementRecommendations(
  performanceMetrics: EquipmentPerformanceMetrics[]
): Array<{
  equipmentId: string;
  equipmentType: string;
  manufacturer: string;
  model: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  reason: string[];
  estimatedCost: number;
  potentialSavings: number;
  paybackPeriod: number; // months
}> {
  return performanceMetrics
    .filter((m) => m.lifecycle.replacementRecommended)
    .map((metrics) => {
      const reasons: string[] = [];

      if (metrics.lifecycle.phase === 'end-of-life') {
        reasons.push('Equipment has reached end of expected lifespan');
      }

      if (metrics.reliability.failureRate > 3) {
        reasons.push(
          `High failure rate: ${metrics.reliability.failureRate} failures/year`
        );
      }

      if (metrics.efficiency.rating === 'poor') {
        reasons.push(`Poor efficiency rating: ${metrics.efficiency.score}/100`);
      }

      if (
        metrics.maintenance.costPerMonth >
        metrics.financials.totalInvestment / 180
      ) {
        reasons.push(
          `High maintenance costs: $${metrics.maintenance.costPerMonth}/month`
        );
      }

      if (metrics.efficiency.energyEfficiencyTrend === 'declining') {
        reasons.push('Energy efficiency declining over time');
      }

      // Estimate replacement cost (typical equipment + installation)
      const estimatedCost = getTypicalReplacementCost(metrics.equipmentType);

      // Calculate potential savings (reduced maintenance + energy efficiency)
      const annualMaintenanceSavings = metrics.maintenance.costPerMonth * 12 * 0.6; // 60% reduction
      const annualEnergySavings = estimatedCost * 0.15; // 15% energy savings
      const potentialSavings = annualMaintenanceSavings + annualEnergySavings;

      // Calculate payback period
      const paybackPeriod =
        potentialSavings > 0
          ? Math.round((estimatedCost / potentialSavings) * 12)
          : 999;

      return {
        equipmentId: metrics.equipmentId,
        equipmentType: metrics.equipmentType,
        manufacturer: metrics.manufacturer,
        model: metrics.model,
        priority: metrics.lifecycle.replacementPriority,
        reason: reasons,
        estimatedCost: Math.round(estimatedCost * 100) / 100,
        potentialSavings: Math.round(potentialSavings * 100) / 100,
        paybackPeriod,
      };
    })
    .sort((a, b) => {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
}

/**
 * Get typical replacement cost for equipment type
 */
function getTypicalReplacementCost(equipmentType: string): number {
  const costs: Record<string, number> = {
    'central-ac': 5500,
    'heat-pump': 6500,
    'gas-furnace': 4500,
    'electric-furnace': 3500,
    'boiler': 7500,
    'ductless-mini-split': 4000,
    'water-heater': 1500,
    'thermostat': 300,
    'air-handler': 2500,
  };

  return costs[equipmentType.toLowerCase()] || 5000;
}

/**
 * Export equipment performance report
 */
export function exportEquipmentPerformanceReport(
  metrics: EquipmentPerformanceMetrics[],
  format: 'csv' | 'json' = 'csv'
): string {
  if (format === 'json') {
    return JSON.stringify(metrics, null, 2);
  }

  // CSV format
  const headers = [
    'Equipment ID',
    'Type',
    'Manufacturer',
    'Model',
    'Age (Years)',
    'MTBF (Days)',
    'Failure Rate',
    'Uptime %',
    'Total Maintenance Cost',
    'Cost/Month',
    'Efficiency Rating',
    'Efficiency Score',
    'Lifecycle Phase',
    'Replacement Recommended',
    'Replacement Priority',
    'Total Cost of Ownership',
  ];

  const rows = metrics.map((m) => [
    m.equipmentId,
    m.equipmentType,
    m.manufacturer,
    m.model,
    m.age.years,
    m.reliability.mtbf,
    m.reliability.failureRate,
    m.reliability.uptime,
    m.maintenance.totalCost,
    m.maintenance.costPerMonth,
    m.efficiency.rating,
    m.efficiency.score,
    m.lifecycle.phase,
    m.lifecycle.replacementRecommended ? 'Yes' : 'No',
    m.lifecycle.replacementPriority,
    m.financials.totalCostOfOwnership,
  ]);

  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
}

export default {
  calculateEquipmentPerformance,
  analyzeManufacturerPerformance,
  analyzeEquipmentTypePerformance,
  generateReplacementRecommendations,
  exportEquipmentPerformanceReport,
};
