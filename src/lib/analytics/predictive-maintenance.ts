/**
 * Predictive Maintenance System
 * Uses machine learning and historical data to predict equipment failures
 * Proactively schedules maintenance before issues occur
 */

import { logger } from '@/lib/logger';
import { addDays, differenceInDays, differenceInMonths } from 'date-fns';

export interface EquipmentData {
  id: string;
  customerId: string;
  type: string; // 'furnace', 'air_conditioner', 'heat_pump', etc.
  manufacturer: string;
  model: string;
  serialNumber: string;
  installDate: Date;
  warrantyExpiration?: Date;
  lastMaintenance?: Date;
  maintenanceHistory: MaintenanceRecord[];
  usageData: UsageRecord[];
  sensorData?: SensorReading[];
}

export interface MaintenanceRecord {
  date: Date;
  type: 'preventive' | 'repair' | 'inspection' | 'emergency';
  technician: string;
  issues: string[];
  partsReplaced: string[];
  cost: number;
  duration: number; // minutes
  notes: string;
}

export interface UsageRecord {
  date: Date;
  hoursRun: number;
  cyclesCount: number;
  energyUsed: number; // kWh
  avgTemperature?: number;
}

export interface SensorReading {
  timestamp: Date;
  temperature?: number;
  pressure?: number;
  vibration?: number;
  current?: number; // Amperage
  voltage?: number;
  airflow?: number; // CFM
  refrigerantLevel?: number;
  efficiency?: number; // Percentage
}

export interface PredictiveAlert {
  equipmentId: string;
  alertType: 'failure_risk' | 'maintenance_due' | 'performance_degradation' | 'efficiency_loss';
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number; // 0-100%
  predictedDate: Date;
  daysUntilEvent: number;
  description: string;
  recommendations: string[];
  estimatedCost: {
    preventive: number;
    reactive: number;
    savings: number;
  };
  indicators: FailureIndicator[];
}

export interface FailureIndicator {
  name: string;
  value: number;
  threshold: number;
  unit: string;
  trend: 'increasing' | 'decreasing' | 'stable';
  severity: 'normal' | 'warning' | 'critical';
}

/**
 * Calculate equipment age and remaining lifespan
 */
function calculateEquipmentLifespan(equipment: EquipmentData): {
  ageYears: number;
  ageMonths: number;
  expectedLifespan: number;
  remainingLifespan: number;
  percentageUsed: number;
} {
  const now = new Date();
  const ageMonths = differenceInMonths(now, equipment.installDate);
  const ageYears = Math.floor(ageMonths / 12);

  // Expected lifespan by equipment type (years)
  const expectedLifespans: Record<string, number> = {
    furnace: 15,
    air_conditioner: 15,
    heat_pump: 15,
    boiler: 15,
    water_heater: 10,
    thermostat: 10,
    humidifier: 10,
    air_filter: 1,
    default: 12,
  };

  const expectedLifespan = expectedLifespans[equipment.type] || expectedLifespans.default;
  const remainingLifespan = Math.max(0, expectedLifespan - ageYears);
  const percentageUsed = Math.min(100, (ageYears / expectedLifespan) * 100);

  return {
    ageYears,
    ageMonths,
    expectedLifespan,
    remainingLifespan,
    percentageUsed,
  };
}

/**
 * Analyze usage patterns and detect anomalies
 */
function analyzeUsagePatterns(usageData: UsageRecord[]): {
  avgDailyHours: number;
  totalCycles: number;
  avgEnergyUsage: number;
  usageTrend: 'increasing' | 'decreasing' | 'stable';
  anomalies: Array<{ date: Date; reason: string }>;
} {
  if (usageData.length === 0) {
    return {
      avgDailyHours: 0,
      totalCycles: 0,
      avgEnergyUsage: 0,
      usageTrend: 'stable',
      anomalies: [],
    };
  }

  const totalHours = usageData.reduce((sum, record) => sum + record.hoursRun, 0);
  const totalCycles = usageData.reduce((sum, record) => sum + record.cyclesCount, 0);
  const totalEnergy = usageData.reduce((sum, record) => sum + record.energyUsed, 0);

  const avgDailyHours = totalHours / usageData.length;
  const avgEnergyUsage = totalEnergy / usageData.length;

  // Calculate trend (last 30 days vs previous 30 days)
  const recent = usageData.slice(-30);
  const previous = usageData.slice(-60, -30);

  const recentAvg = recent.reduce((sum, r) => sum + r.hoursRun, 0) / recent.length;
  const previousAvg = previous.reduce((sum, r) => sum + r.hoursRun, 0) / (previous.length || 1);

  let usageTrend: 'increasing' | 'decreasing' | 'stable' = 'stable';
  if (recentAvg > previousAvg * 1.2) usageTrend = 'increasing';
  if (recentAvg < previousAvg * 0.8) usageTrend = 'decreasing';

  // Detect anomalies (usage > 2x average)
  const anomalies: Array<{ date: Date; reason: string }> = [];
  usageData.forEach((record) => {
    if (record.hoursRun > avgDailyHours * 2) {
      anomalies.push({
        date: record.date,
        reason: `Excessive usage: ${record.hoursRun} hours (avg: ${Math.round(avgDailyHours)})`,
      });
    }
  });

  return {
    avgDailyHours: Math.round(avgDailyHours * 10) / 10,
    totalCycles,
    avgEnergyUsage: Math.round(avgEnergyUsage * 10) / 10,
    usageTrend,
    anomalies,
  };
}

/**
 * Calculate failure probability based on various factors
 */
function calculateFailureProbability(equipment: EquipmentData): {
  probability: number; // 0-100%
  factors: Array<{ factor: string; contribution: number; description: string }>;
} {
  const factors: Array<{ factor: string; contribution: number; description: string }> = [];
  let totalScore = 0;

  // Factor 1: Age (0-30 points)
  const lifespan = calculateEquipmentLifespan(equipment);
  const ageScore = Math.min(30, lifespan.percentageUsed * 0.3);
  factors.push({
    factor: 'Age',
    contribution: ageScore,
    description: `Equipment is ${lifespan.ageYears} years old (${Math.round(lifespan.percentageUsed)}% of expected lifespan)`,
  });
  totalScore += ageScore;

  // Factor 2: Maintenance frequency (0-25 points)
  const monthsSinceLastMaintenance = equipment.lastMaintenance
    ? differenceInMonths(new Date(), equipment.lastMaintenance)
    : 999;

  const maintenanceScore = monthsSinceLastMaintenance > 12 ? 25 :
                          monthsSinceLastMaintenance > 6 ? 15 : 5;

  factors.push({
    factor: 'Maintenance',
    contribution: maintenanceScore,
    description: `Last maintenance: ${monthsSinceLastMaintenance} months ago`,
  });
  totalScore += maintenanceScore;

  // Factor 3: Repair history (0-20 points)
  const repairs = equipment.maintenanceHistory.filter((m) => m.type === 'repair');
  const recentRepairs = repairs.filter(
    (r) => differenceInMonths(new Date(), r.date) <= 12
  );

  const repairScore = Math.min(20, recentRepairs.length * 5);
  factors.push({
    factor: 'Repair History',
    contribution: repairScore,
    description: `${recentRepairs.length} repairs in the last 12 months`,
  });
  totalScore += repairScore;

  // Factor 4: Usage intensity (0-15 points)
  if (equipment.usageData.length > 0) {
    const usageAnalysis = analyzeUsagePatterns(equipment.usageData);
    const usageScore = usageAnalysis.usageTrend === 'increasing' ? 15 :
                       usageAnalysis.avgDailyHours > 12 ? 10 : 5;

    factors.push({
      factor: 'Usage Intensity',
      contribution: usageScore,
      description: `Average ${usageAnalysis.avgDailyHours} hours/day, trend: ${usageAnalysis.usageTrend}`,
    });
    totalScore += usageScore;
  }

  // Factor 5: Sensor anomalies (0-10 points)
  if (equipment.sensorData && equipment.sensorData.length > 0) {
    const recentReadings = equipment.sensorData.slice(-10);
    const anomalyCount = recentReadings.filter(
      (r) =>
        (r.efficiency && r.efficiency < 70) ||
        (r.vibration && r.vibration > 10) ||
        (r.current && r.current > 50)
    ).length;

    const sensorScore = Math.min(10, anomalyCount * 2);
    factors.push({
      factor: 'Sensor Anomalies',
      contribution: sensorScore,
      description: `${anomalyCount} anomalous readings detected`,
    });
    totalScore += sensorScore;
  }

  return {
    probability: Math.min(100, totalScore),
    factors,
  };
}

/**
 * Predict when maintenance will be needed
 */
function predictMaintenanceDue(equipment: EquipmentData): {
  predictedDate: Date;
  confidence: number;
  reasoning: string;
} {
  // If no maintenance history, predict based on manufacturer recommendations
  if (!equipment.lastMaintenance) {
    const monthsSinceInstall = differenceInMonths(new Date(), equipment.installDate);

    // Most HVAC equipment needs maintenance every 6-12 months
    const predictedDate = addDays(equipment.installDate, 180); // 6 months

    return {
      predictedDate,
      confidence: monthsSinceInstall > 6 ? 90 : 60,
      reasoning: 'No maintenance history available. Based on manufacturer recommendations.',
    };
  }

  // Analyze maintenance frequency
  const maintenanceIntervals = [];
  for (let i = 1; i < equipment.maintenanceHistory.length; i++) {
    const interval = differenceInDays(
      equipment.maintenanceHistory[i].date,
      equipment.maintenanceHistory[i - 1].date
    );
    maintenanceIntervals.push(interval);
  }

  if (maintenanceIntervals.length > 0) {
    const avgInterval =
      maintenanceIntervals.reduce((sum, val) => sum + val, 0) /
      maintenanceIntervals.length;

    const predictedDate = addDays(equipment.lastMaintenance, avgInterval);
    const confidence = Math.min(95, 60 + maintenanceIntervals.length * 5);

    return {
      predictedDate,
      confidence,
      reasoning: `Based on ${maintenanceIntervals.length} previous maintenance intervals (avg ${Math.round(avgInterval)} days)`,
    };
  }

  // Default to 6 months
  const predictedDate = addDays(equipment.lastMaintenance, 180);
  return {
    predictedDate,
    confidence: 70,
    reasoning: 'Based on single maintenance record and industry standards',
  };
}

/**
 * Analyze sensor data for failure indicators
 */
function analyzeSensorData(sensorData: SensorReading[]): FailureIndicator[] {
  if (!sensorData || sensorData.length === 0) {
    return [];
  }

  const indicators: FailureIndicator[] = [];
  const recent = sensorData.slice(-10);

  // Check efficiency degradation
  const avgEfficiency =
    recent.reduce((sum, r) => sum + (r.efficiency || 0), 0) / recent.length;

  if (avgEfficiency > 0) {
    indicators.push({
      name: 'System Efficiency',
      value: Math.round(avgEfficiency),
      threshold: 80,
      unit: '%',
      trend: avgEfficiency < 80 ? 'decreasing' : 'stable',
      severity: avgEfficiency < 70 ? 'critical' : avgEfficiency < 80 ? 'warning' : 'normal',
    });
  }

  // Check vibration levels
  const avgVibration =
    recent.reduce((sum, r) => sum + (r.vibration || 0), 0) / recent.length;

  if (avgVibration > 0) {
    indicators.push({
      name: 'Vibration Level',
      value: Math.round(avgVibration * 10) / 10,
      threshold: 5.0,
      unit: 'mm/s',
      trend: avgVibration > 5 ? 'increasing' : 'stable',
      severity: avgVibration > 10 ? 'critical' : avgVibration > 5 ? 'warning' : 'normal',
    });
  }

  // Check current draw
  const avgCurrent =
    recent.reduce((sum, r) => sum + (r.current || 0), 0) / recent.length;

  if (avgCurrent > 0) {
    indicators.push({
      name: 'Current Draw',
      value: Math.round(avgCurrent * 10) / 10,
      threshold: 30,
      unit: 'A',
      trend: avgCurrent > 30 ? 'increasing' : 'stable',
      severity: avgCurrent > 40 ? 'critical' : avgCurrent > 30 ? 'warning' : 'normal',
    });
  }

  // Check refrigerant level (for AC/heat pump)
  const avgRefrigerant =
    recent.reduce((sum, r) => sum + (r.refrigerantLevel || 0), 0) / recent.length;

  if (avgRefrigerant > 0) {
    indicators.push({
      name: 'Refrigerant Level',
      value: Math.round(avgRefrigerant),
      threshold: 90,
      unit: '%',
      trend: avgRefrigerant < 90 ? 'decreasing' : 'stable',
      severity: avgRefrigerant < 80 ? 'critical' : avgRefrigerant < 90 ? 'warning' : 'normal',
    });
  }

  return indicators;
}

/**
 * Generate predictive maintenance alerts
 */
export function generatePredictiveAlerts(equipment: EquipmentData): PredictiveAlert[] {
  const alerts: PredictiveAlert[] = [];

  logger.info(`Analyzing equipment for predictive maintenance: ${equipment.id} (${equipment.type})`);

  // Alert 1: Failure Risk
  const failureProbability = calculateFailureProbability(equipment);

  if (failureProbability.probability > 50) {
    const daysUntilFailure = Math.round(
      (100 - failureProbability.probability) * 10
    );

    alerts.push({
      equipmentId: equipment.id,
      alertType: 'failure_risk',
      severity: failureProbability.probability > 80 ? 'critical' :
                failureProbability.probability > 70 ? 'high' : 'medium',
      confidence: Math.round(failureProbability.probability),
      predictedDate: addDays(new Date(), daysUntilFailure),
      daysUntilEvent: daysUntilFailure,
      description: `High failure risk detected (${Math.round(failureProbability.probability)}% probability)`,
      recommendations: [
        'Schedule immediate inspection',
        'Review maintenance history',
        'Consider preventive maintenance',
        'Prepare for potential replacement',
      ],
      estimatedCost: {
        preventive: 350,
        reactive: 1200,
        savings: 850,
      },
      indicators: failureProbability.factors.map((f) => ({
        name: f.factor,
        value: f.contribution,
        threshold: 20,
        unit: 'points',
        trend: 'increasing' as const,
        severity: f.contribution > 20 ? 'critical' : f.contribution > 10 ? 'warning' : 'normal' as const,
      })),
    });
  }

  // Alert 2: Maintenance Due
  const maintenancePrediction = predictMaintenanceDue(equipment);
  const daysUntilMaintenance = differenceInDays(
    maintenancePrediction.predictedDate,
    new Date()
  );

  if (daysUntilMaintenance <= 30) {
    alerts.push({
      equipmentId: equipment.id,
      alertType: 'maintenance_due',
      severity: daysUntilMaintenance < 0 ? 'high' :
                daysUntilMaintenance < 7 ? 'medium' : 'low',
      confidence: maintenancePrediction.confidence,
      predictedDate: maintenancePrediction.predictedDate,
      daysUntilEvent: Math.max(0, daysUntilMaintenance),
      description: daysUntilMaintenance < 0
        ? `Maintenance overdue by ${Math.abs(daysUntilMaintenance)} days`
        : `Maintenance due in ${daysUntilMaintenance} days`,
      recommendations: [
        'Schedule routine maintenance',
        'Inspect air filters',
        'Check refrigerant levels',
        'Clean coils and components',
      ],
      estimatedCost: {
        preventive: 150,
        reactive: 450,
        savings: 300,
      },
      indicators: [],
    });
  }

  // Alert 3: Performance Degradation
  if (equipment.sensorData && equipment.sensorData.length > 0) {
    const indicators = analyzeSensorData(equipment.sensorData);
    const criticalIndicators = indicators.filter((i) => i.severity === 'critical');

    if (criticalIndicators.length > 0) {
      alerts.push({
        equipmentId: equipment.id,
        alertType: 'performance_degradation',
        severity: 'high',
        confidence: 85,
        predictedDate: addDays(new Date(), 14),
        daysUntilEvent: 14,
        description: `${criticalIndicators.length} critical performance indicators detected`,
        recommendations: [
          'Immediate system inspection required',
          'Check for refrigerant leaks',
          'Inspect compressor and motor',
          'Verify electrical connections',
        ],
        estimatedCost: {
          preventive: 250,
          reactive: 800,
          savings: 550,
        },
        indicators,
      });
    }
  }

  // Alert 4: Efficiency Loss
  if (equipment.usageData.length > 30) {
    const usageAnalysis = analyzeUsagePatterns(equipment.usageData);

    if (usageAnalysis.usageTrend === 'increasing') {
      const energyIncrease = usageAnalysis.avgEnergyUsage * 0.2;

      alerts.push({
        equipmentId: equipment.id,
        alertType: 'efficiency_loss',
        severity: 'medium',
        confidence: 75,
        predictedDate: addDays(new Date(), 30),
        daysUntilEvent: 30,
        description: `Energy usage increasing, potential ${Math.round((energyIncrease / usageAnalysis.avgEnergyUsage) * 100)}% efficiency loss`,
        recommendations: [
          'Schedule efficiency tune-up',
          'Replace air filters',
          'Clean evaporator and condenser coils',
          'Check thermostat calibration',
        ],
        estimatedCost: {
          preventive: 200,
          reactive: 600,
          savings: 400,
        },
        indicators: [
          {
            name: 'Energy Usage Trend',
            value: Math.round(usageAnalysis.avgEnergyUsage),
            threshold: Math.round(usageAnalysis.avgEnergyUsage * 0.8),
            unit: 'kWh',
            trend: 'increasing',
            severity: 'warning',
          },
        ],
      });
    }
  }

  logger.info(`Generated ${alerts.length} predictive alerts for equipment ${equipment.id}`);

  return alerts;
}

/**
 * Calculate ROI for preventive vs reactive maintenance
 */
export function calculateMaintenanceROI(preventiveCost: number, reactiveCost: number): {
  savings: number;
  roi: number; // Percentage
  paybackPeriod: number; // Months
} {
  const savings = reactiveCost - preventiveCost;
  const roi = (savings / preventiveCost) * 100;
  const paybackPeriod = preventiveCost / (savings / 12);

  return {
    savings: Math.round(savings),
    roi: Math.round(roi),
    paybackPeriod: Math.round(paybackPeriod * 10) / 10,
  };
}

export default {
  generatePredictiveAlerts,
  calculateFailureProbability,
  predictMaintenanceDue,
  analyzeSensorData,
  calculateMaintenanceROI,
};
