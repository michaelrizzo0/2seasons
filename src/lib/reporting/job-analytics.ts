/**
 * Job Completion and Efficiency Analytics
 * Tracks job completion rates, first-time fix rates, and operational efficiency
 */

import { logger } from '@/lib/logger';
import { differenceInMinutes, differenceInHours, format, startOfDay, endOfDay } from 'date-fns';

export interface JobData {
  id: string;
  customerId: string;
  customerName: string;
  serviceType: string;
  priority: 'routine' | 'standard' | 'high' | 'emergency';
  scheduledDate: Date;
  scheduledDuration: number; // minutes
  technicianId: string;
  technicianName: string;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled' | 'rescheduled';
  completedDate?: Date;
  actualDuration?: number; // minutes
  travelTime?: number; // minutes
  partsUsed: Array<{
    partId: string;
    partName: string;
    quantity: number;
    cost: number;
  }>;
  laborCost: number;
  totalCost: number;
  revenue: number;
  firstTimeFixAttempt: boolean;
  requiresFollowUp: boolean;
  followUpReason?: string;
  customerSatisfactionScore?: number; // 1-5
  issues?: string[];
  notes?: string;
}

export interface JobCompletionMetrics {
  totalJobs: number;
  completedJobs: number;
  cancelledJobs: number;
  rescheduledJobs: number;
  completionRate: number; // Percentage
  averageCompletionTime: number; // minutes
  onTimeCompletionRate: number; // Percentage
  firstTimeFixRate: number; // Percentage
  followUpRate: number; // Percentage
  averageCustomerSatisfaction: number; // 1-5
  efficiency: {
    rating: 'excellent' | 'good' | 'fair' | 'poor';
    score: number; // 0-100
  };
}

export interface TechnicianEfficiency {
  technicianId: string;
  technicianName: string;
  totalJobs: number;
  completedJobs: number;
  completionRate: number;
  averageJobDuration: number; // minutes
  onTimeRate: number;
  firstTimeFixRate: number;
  averageTravelTime: number;
  totalRevenue: number;
  revenuePerHour: number;
  customerSatisfaction: number;
  productivityScore: number; // 0-100
  efficiency: 'excellent' | 'good' | 'fair' | 'poor';
  strengths: string[];
  improvementAreas: string[];
}

export interface ServiceTypeMetrics {
  serviceType: string;
  totalJobs: number;
  averageDuration: number;
  averageRevenue: number;
  averageCost: number;
  profitMargin: number;
  firstTimeFixRate: number;
  customerSatisfaction: number;
  demandTrend: 'increasing' | 'stable' | 'decreasing';
  seasonalPeak?: string; // Month name
}

export interface DailyEfficiency {
  date: Date;
  totalJobs: number;
  completedJobs: number;
  totalRevenue: number;
  totalCost: number;
  profit: number;
  averageJobsPerTechnician: number;
  utilizationRate: number; // Percentage of scheduled time used
  efficiency: number; // 0-100
}

/**
 * Calculate overall job completion metrics
 */
export function calculateJobCompletionMetrics(jobs: JobData[]): JobCompletionMetrics {
  const totalJobs = jobs.length;
  const completedJobs = jobs.filter((j) => j.status === 'completed').length;
  const cancelledJobs = jobs.filter((j) => j.status === 'cancelled').length;
  const rescheduledJobs = jobs.filter((j) => j.status === 'rescheduled').length;

  const completionRate =
    totalJobs > 0 ? (completedJobs / (totalJobs - cancelledJobs)) * 100 : 0;

  // Calculate average completion time
  const completedJobsData = jobs.filter(
    (j) => j.status === 'completed' && j.actualDuration
  );
  const totalDuration = completedJobsData.reduce(
    (sum, j) => sum + (j.actualDuration || 0),
    0
  );
  const averageCompletionTime =
    completedJobsData.length > 0 ? totalDuration / completedJobsData.length : 0;

  // On-time completion rate
  const onTimeJobs = completedJobsData.filter(
    (j) => (j.actualDuration || 0) <= j.scheduledDuration * 1.1 // 10% tolerance
  ).length;
  const onTimeCompletionRate =
    completedJobsData.length > 0 ? (onTimeJobs / completedJobsData.length) * 100 : 0;

  // First-time fix rate
  const firstTimeFixJobs = completedJobsData.filter(
    (j) => j.firstTimeFixAttempt && !j.requiresFollowUp
  ).length;
  const firstTimeFixRate =
    completedJobsData.length > 0
      ? (firstTimeFixJobs / completedJobsData.length) * 100
      : 0;

  // Follow-up rate
  const followUpJobs = completedJobsData.filter((j) => j.requiresFollowUp).length;
  const followUpRate =
    completedJobsData.length > 0 ? (followUpJobs / completedJobsData.length) * 100 : 0;

  // Average customer satisfaction
  const jobsWithSatisfaction = completedJobsData.filter(
    (j) => j.customerSatisfactionScore !== undefined
  );
  const totalSatisfaction = jobsWithSatisfaction.reduce(
    (sum, j) => sum + (j.customerSatisfactionScore || 0),
    0
  );
  const averageCustomerSatisfaction =
    jobsWithSatisfaction.length > 0
      ? totalSatisfaction / jobsWithSatisfaction.length
      : 0;

  // Calculate efficiency score
  let efficiencyScore = 0;
  efficiencyScore += completionRate * 0.3; // 30% weight
  efficiencyScore += onTimeCompletionRate * 0.25; // 25% weight
  efficiencyScore += firstTimeFixRate * 0.25; // 25% weight
  efficiencyScore += (averageCustomerSatisfaction / 5) * 100 * 0.2; // 20% weight
  efficiencyScore = Math.round(efficiencyScore);

  const efficiencyRating =
    efficiencyScore >= 85
      ? 'excellent'
      : efficiencyScore >= 70
      ? 'good'
      : efficiencyScore >= 50
      ? 'fair'
      : 'poor';

  return {
    totalJobs,
    completedJobs,
    cancelledJobs,
    rescheduledJobs,
    completionRate: Math.round(completionRate * 100) / 100,
    averageCompletionTime: Math.round(averageCompletionTime),
    onTimeCompletionRate: Math.round(onTimeCompletionRate * 100) / 100,
    firstTimeFixRate: Math.round(firstTimeFixRate * 100) / 100,
    followUpRate: Math.round(followUpRate * 100) / 100,
    averageCustomerSatisfaction: Math.round(averageCustomerSatisfaction * 100) / 100,
    efficiency: {
      rating: efficiencyRating,
      score: efficiencyScore,
    },
  };
}

/**
 * Calculate technician efficiency metrics
 */
export function calculateTechnicianEfficiency(
  technicianId: string,
  technicianName: string,
  jobs: JobData[]
): TechnicianEfficiency {
  const techJobs = jobs.filter((j) => j.technicianId === technicianId);
  const totalJobs = techJobs.length;
  const completedJobs = techJobs.filter((j) => j.status === 'completed');
  const completionRate =
    totalJobs > 0 ? (completedJobs.length / totalJobs) * 100 : 0;

  // Average job duration
  const jobsWithDuration = completedJobs.filter((j) => j.actualDuration);
  const totalDuration = jobsWithDuration.reduce(
    (sum, j) => sum + (j.actualDuration || 0),
    0
  );
  const averageJobDuration =
    jobsWithDuration.length > 0 ? totalDuration / jobsWithDuration.length : 0;

  // On-time rate
  const onTimeJobs = jobsWithDuration.filter(
    (j) => (j.actualDuration || 0) <= j.scheduledDuration * 1.1
  ).length;
  const onTimeRate =
    jobsWithDuration.length > 0 ? (onTimeJobs / jobsWithDuration.length) * 100 : 0;

  // First-time fix rate
  const firstTimeFixJobs = completedJobs.filter(
    (j) => j.firstTimeFixAttempt && !j.requiresFollowUp
  ).length;
  const firstTimeFixRate =
    completedJobs.length > 0 ? (firstTimeFixJobs / completedJobs.length) * 100 : 0;

  // Average travel time
  const jobsWithTravel = completedJobs.filter((j) => j.travelTime);
  const totalTravelTime = jobsWithTravel.reduce(
    (sum, j) => sum + (j.travelTime || 0),
    0
  );
  const averageTravelTime =
    jobsWithTravel.length > 0 ? totalTravelTime / jobsWithTravel.length : 0;

  // Revenue metrics
  const totalRevenue = completedJobs.reduce((sum, j) => sum + j.revenue, 0);
  const totalHours = totalDuration / 60;
  const revenuePerHour = totalHours > 0 ? totalRevenue / totalHours : 0;

  // Customer satisfaction
  const jobsWithSatisfaction = completedJobs.filter(
    (j) => j.customerSatisfactionScore !== undefined
  );
  const totalSatisfaction = jobsWithSatisfaction.reduce(
    (sum, j) => sum + (j.customerSatisfactionScore || 0),
    0
  );
  const customerSatisfaction =
    jobsWithSatisfaction.length > 0
      ? totalSatisfaction / jobsWithSatisfaction.length
      : 0;

  // Productivity score
  let productivityScore = 0;
  productivityScore += completionRate * 0.2; // 20% weight
  productivityScore += onTimeRate * 0.2; // 20% weight
  productivityScore += firstTimeFixRate * 0.3; // 30% weight
  productivityScore += (customerSatisfaction / 5) * 100 * 0.2; // 20% weight
  productivityScore += Math.min(100, revenuePerHour / 2) * 0.1; // 10% weight
  productivityScore = Math.round(productivityScore);

  const efficiency =
    productivityScore >= 85
      ? 'excellent'
      : productivityScore >= 70
      ? 'good'
      : productivityScore >= 50
      ? 'fair'
      : 'poor';

  // Identify strengths and improvement areas
  const strengths: string[] = [];
  const improvementAreas: string[] = [];

  if (firstTimeFixRate >= 90) {
    strengths.push('Excellent first-time fix rate');
  } else if (firstTimeFixRate < 70) {
    improvementAreas.push('Improve first-time fix rate');
  }

  if (onTimeRate >= 85) {
    strengths.push('Consistently on-time');
  } else if (onTimeRate < 70) {
    improvementAreas.push('Time management');
  }

  if (customerSatisfaction >= 4.5) {
    strengths.push('Outstanding customer satisfaction');
  } else if (customerSatisfaction < 4.0) {
    improvementAreas.push('Customer service skills');
  }

  if (revenuePerHour >= 150) {
    strengths.push('High revenue generation');
  } else if (revenuePerHour < 100) {
    improvementAreas.push('Revenue optimization');
  }

  if (averageTravelTime < 20) {
    strengths.push('Efficient routing');
  } else if (averageTravelTime > 40) {
    improvementAreas.push('Route optimization needed');
  }

  return {
    technicianId,
    technicianName,
    totalJobs,
    completedJobs: completedJobs.length,
    completionRate: Math.round(completionRate * 100) / 100,
    averageJobDuration: Math.round(averageJobDuration),
    onTimeRate: Math.round(onTimeRate * 100) / 100,
    firstTimeFixRate: Math.round(firstTimeFixRate * 100) / 100,
    averageTravelTime: Math.round(averageTravelTime),
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    revenuePerHour: Math.round(revenuePerHour * 100) / 100,
    customerSatisfaction: Math.round(customerSatisfaction * 100) / 100,
    productivityScore,
    efficiency,
    strengths,
    improvementAreas,
  };
}

/**
 * Analyze all technicians and rank by efficiency
 */
export function rankTechniciansByEfficiency(
  technicians: Array<{ id: string; name: string }>,
  jobs: JobData[]
): TechnicianEfficiency[] {
  const efficiencyData = technicians.map((tech) =>
    calculateTechnicianEfficiency(tech.id, tech.name, jobs)
  );

  return efficiencyData.sort((a, b) => b.productivityScore - a.productivityScore);
}

/**
 * Calculate service type performance metrics
 */
export function analyzeServiceTypePerformance(jobs: JobData[]): ServiceTypeMetrics[] {
  const serviceTypeMap = new Map<string, JobData[]>();

  // Group jobs by service type
  jobs.forEach((job) => {
    const type = job.serviceType;
    if (!serviceTypeMap.has(type)) {
      serviceTypeMap.set(type, []);
    }
    serviceTypeMap.get(type)!.push(job);
  });

  const metrics: ServiceTypeMetrics[] = [];

  serviceTypeMap.forEach((serviceJobs, serviceType) => {
    const totalJobs = serviceJobs.length;
    const completedJobs = serviceJobs.filter((j) => j.status === 'completed');

    // Average duration
    const jobsWithDuration = completedJobs.filter((j) => j.actualDuration);
    const totalDuration = jobsWithDuration.reduce(
      (sum, j) => sum + (j.actualDuration || 0),
      0
    );
    const averageDuration =
      jobsWithDuration.length > 0 ? totalDuration / jobsWithDuration.length : 0;

    // Financial metrics
    const totalRevenue = completedJobs.reduce((sum, j) => sum + j.revenue, 0);
    const totalCost = completedJobs.reduce((sum, j) => sum + j.totalCost, 0);
    const averageRevenue =
      completedJobs.length > 0 ? totalRevenue / completedJobs.length : 0;
    const averageCost = completedJobs.length > 0 ? totalCost / completedJobs.length : 0;
    const profitMargin = totalRevenue > 0 ? ((totalRevenue - totalCost) / totalRevenue) * 100 : 0;

    // First-time fix rate
    const firstTimeFixJobs = completedJobs.filter(
      (j) => j.firstTimeFixAttempt && !j.requiresFollowUp
    ).length;
    const firstTimeFixRate =
      completedJobs.length > 0 ? (firstTimeFixJobs / completedJobs.length) * 100 : 0;

    // Customer satisfaction
    const jobsWithSatisfaction = completedJobs.filter(
      (j) => j.customerSatisfactionScore !== undefined
    );
    const totalSatisfaction = jobsWithSatisfaction.reduce(
      (sum, j) => sum + (j.customerSatisfactionScore || 0),
      0
    );
    const customerSatisfaction =
      jobsWithSatisfaction.length > 0
        ? totalSatisfaction / jobsWithSatisfaction.length
        : 0;

    // Demand trend (last 30 days vs previous 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const recentJobs = serviceJobs.filter(
      (j) => j.scheduledDate >= thirtyDaysAgo
    ).length;
    const previousJobs = serviceJobs.filter(
      (j) => j.scheduledDate >= sixtyDaysAgo && j.scheduledDate < thirtyDaysAgo
    ).length;

    const demandTrend: 'increasing' | 'stable' | 'decreasing' =
      recentJobs > previousJobs * 1.15
        ? 'increasing'
        : recentJobs < previousJobs * 0.85
        ? 'decreasing'
        : 'stable';

    // Identify seasonal peak
    const monthCounts = new Map<string, number>();
    serviceJobs.forEach((job) => {
      const month = format(job.scheduledDate, 'MMMM');
      monthCounts.set(month, (monthCounts.get(month) || 0) + 1);
    });

    let seasonalPeak: string | undefined;
    let maxCount = 0;
    monthCounts.forEach((count, month) => {
      if (count > maxCount) {
        maxCount = count;
        seasonalPeak = month;
      }
    });

    metrics.push({
      serviceType,
      totalJobs,
      averageDuration: Math.round(averageDuration),
      averageRevenue: Math.round(averageRevenue * 100) / 100,
      averageCost: Math.round(averageCost * 100) / 100,
      profitMargin: Math.round(profitMargin * 100) / 100,
      firstTimeFixRate: Math.round(firstTimeFixRate * 100) / 100,
      customerSatisfaction: Math.round(customerSatisfaction * 100) / 100,
      demandTrend,
      seasonalPeak,
    });
  });

  return metrics.sort((a, b) => b.totalJobs - a.totalJobs);
}

/**
 * Calculate daily efficiency metrics
 */
export function calculateDailyEfficiency(
  jobs: JobData[],
  startDate: Date,
  endDate: Date,
  totalTechnicians: number
): DailyEfficiency[] {
  const dailyMetrics: DailyEfficiency[] = [];
  let currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    const dayStart = startOfDay(currentDate);
    const dayEnd = endOfDay(currentDate);

    const dayJobs = jobs.filter(
      (j) =>
        j.scheduledDate >= dayStart &&
        j.scheduledDate <= dayEnd &&
        j.status === 'completed'
    );

    const totalJobs = dayJobs.length;
    const completedJobs = dayJobs.filter((j) => j.status === 'completed').length;
    const totalRevenue = dayJobs.reduce((sum, j) => sum + j.revenue, 0);
    const totalCost = dayJobs.reduce((sum, j) => sum + j.totalCost, 0);
    const profit = totalRevenue - totalCost;

    const averageJobsPerTechnician =
      totalTechnicians > 0 ? totalJobs / totalTechnicians : 0;

    // Calculate utilization rate (assuming 8-hour workday)
    const totalWorkedMinutes = dayJobs.reduce(
      (sum, j) => sum + (j.actualDuration || 0) + (j.travelTime || 0),
      0
    );
    const totalAvailableMinutes = totalTechnicians * 8 * 60;
    const utilizationRate =
      totalAvailableMinutes > 0
        ? (totalWorkedMinutes / totalAvailableMinutes) * 100
        : 0;

    // Efficiency score
    let efficiency = 0;
    efficiency += Math.min(100, utilizationRate * 1.2); // 50% weight (cap at 100)
    efficiency += Math.min(100, averageJobsPerTechnician * 20); // 50% weight
    efficiency = Math.round(efficiency / 2);

    dailyMetrics.push({
      date: new Date(currentDate),
      totalJobs,
      completedJobs,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalCost: Math.round(totalCost * 100) / 100,
      profit: Math.round(profit * 100) / 100,
      averageJobsPerTechnician: Math.round(averageJobsPerTechnician * 100) / 100,
      utilizationRate: Math.round(utilizationRate * 100) / 100,
      efficiency,
    });

    currentDate.setDate(currentDate.getDate() + 1);
  }

  return dailyMetrics;
}

/**
 * Identify bottlenecks and improvement opportunities
 */
export function identifyBottlenecks(
  jobs: JobData[],
  technicianEfficiency: TechnicianEfficiency[]
): Array<{
  type: 'technician' | 'service-type' | 'scheduling' | 'parts' | 'follow-up';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  impact: string;
  recommendation: string;
  estimatedImprovement?: string;
}> {
  const bottlenecks: Array<{
    type: 'technician' | 'service-type' | 'scheduling' | 'parts' | 'follow-up';
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    impact: string;
    recommendation: string;
    estimatedImprovement?: string;
  }> = [];

  // Check for underperforming technicians
  const poorPerformers = technicianEfficiency.filter(
    (t) => t.efficiency === 'poor' || t.productivityScore < 50
  );

  if (poorPerformers.length > 0) {
    bottlenecks.push({
      type: 'technician',
      severity: poorPerformers.length > technicianEfficiency.length * 0.3 ? 'high' : 'medium',
      description: `${poorPerformers.length} technician(s) with poor efficiency ratings`,
      impact: `Reduced productivity and customer satisfaction`,
      recommendation: `Provide additional training, mentorship, or performance improvement plans`,
      estimatedImprovement: `Could improve overall efficiency by 15-25%`,
    });
  }

  // Check for high travel times
  const highTravelTechs = technicianEfficiency.filter(
    (t) => t.averageTravelTime > 40
  );

  if (highTravelTechs.length > 0) {
    bottlenecks.push({
      type: 'scheduling',
      severity: 'medium',
      description: `${highTravelTechs.length} technician(s) with high average travel time (>40 min)`,
      impact: `Wasted time and reduced daily job capacity`,
      recommendation: `Implement route optimization and zone-based scheduling`,
      estimatedImprovement: `Could save 20-30 minutes per job, adding 1-2 jobs per day per tech`,
    });
  }

  // Check for low first-time fix rate
  const completedJobs = jobs.filter((j) => j.status === 'completed');
  const ftfJobs = completedJobs.filter(
    (j) => j.firstTimeFixAttempt && !j.requiresFollowUp
  );
  const ftfRate = completedJobs.length > 0 ? (ftfJobs.length / completedJobs.length) * 100 : 0;

  if (ftfRate < 80) {
    bottlenecks.push({
      type: 'follow-up',
      severity: ftfRate < 70 ? 'high' : 'medium',
      description: `Low first-time fix rate: ${Math.round(ftfRate)}%`,
      impact: `Increased costs, customer dissatisfaction, and scheduling complexity`,
      recommendation: `Review parts inventory, improve diagnostics training, ensure proper equipment`,
      estimatedImprovement: `10% improvement in FTF rate could reduce callbacks by 50%`,
    });
  }

  // Check for parts-related issues
  const partsIssues = completedJobs.filter((j) =>
    j.issues?.some((issue) => issue.toLowerCase().includes('parts'))
  );

  if (partsIssues.length > completedJobs.length * 0.15) {
    bottlenecks.push({
      type: 'parts',
      severity: 'medium',
      description: `${partsIssues.length} jobs (${Math.round((partsIssues.length / completedJobs.length) * 100)}%) had parts-related issues`,
      impact: `Delayed completions and potential return visits`,
      recommendation: `Improve parts inventory management, implement predictive stocking`,
      estimatedImprovement: `Could reduce parts-related delays by 60-70%`,
    });
  }

  // Check for scheduling issues (cancelled/rescheduled)
  const cancelledRescheduled = jobs.filter(
    (j) => j.status === 'cancelled' || j.status === 'rescheduled'
  );

  if (cancelledRescheduled.length > jobs.length * 0.1) {
    bottlenecks.push({
      type: 'scheduling',
      severity: cancelledRescheduled.length > jobs.length * 0.2 ? 'high' : 'medium',
      description: `High cancellation/reschedule rate: ${Math.round((cancelledRescheduled.length / jobs.length) * 100)}%`,
      impact: `Wasted capacity and reduced revenue`,
      recommendation: `Implement reminder system, improve scheduling flexibility, analyze cancellation reasons`,
      estimatedImprovement: `Could recover 30-40% of cancelled appointments`,
    });
  }

  return bottlenecks.sort((a, b) => {
    const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
    return severityOrder[b.severity] - severityOrder[a.severity];
  });
}

/**
 * Export job analytics report
 */
export function exportJobAnalyticsReport(
  completionMetrics: JobCompletionMetrics,
  technicianEfficiency: TechnicianEfficiency[],
  serviceTypeMetrics: ServiceTypeMetrics[],
  format: 'csv' | 'json' = 'csv'
): string {
  if (format === 'json') {
    return JSON.stringify(
      {
        completionMetrics,
        technicianEfficiency,
        serviceTypeMetrics,
      },
      null,
      2
    );
  }

  // CSV format - create separate sections
  let csv = '# Job Completion Metrics\n';
  csv += 'Metric,Value\n';
  csv += `Total Jobs,${completionMetrics.totalJobs}\n`;
  csv += `Completed Jobs,${completionMetrics.completedJobs}\n`;
  csv += `Completion Rate,${completionMetrics.completionRate}%\n`;
  csv += `On-Time Rate,${completionMetrics.onTimeCompletionRate}%\n`;
  csv += `First-Time Fix Rate,${completionMetrics.firstTimeFixRate}%\n`;
  csv += `Customer Satisfaction,${completionMetrics.averageCustomerSatisfaction}/5\n\n`;

  csv += '# Technician Efficiency\n';
  csv += 'Technician,Completed Jobs,On-Time Rate,FTF Rate,Revenue/Hour,Efficiency\n';
  technicianEfficiency.forEach((tech) => {
    csv += `${tech.technicianName},${tech.completedJobs},${tech.onTimeRate}%,${tech.firstTimeFixRate}%,$${tech.revenuePerHour},${tech.efficiency}\n`;
  });

  csv += '\n# Service Type Performance\n';
  csv += 'Service Type,Total Jobs,Avg Duration (min),Avg Revenue,Profit Margin,FTF Rate\n';
  serviceTypeMetrics.forEach((service) => {
    csv += `${service.serviceType},${service.totalJobs},${service.averageDuration},$${service.averageRevenue},${service.profitMargin}%,${service.firstTimeFixRate}%\n`;
  });

  return csv;
}

export default {
  calculateJobCompletionMetrics,
  calculateTechnicianEfficiency,
  rankTechniciansByEfficiency,
  analyzeServiceTypePerformance,
  calculateDailyEfficiency,
  identifyBottlenecks,
  exportJobAnalyticsReport,
};
