/**
 * Comprehensive Business Analytics Module
 * Includes: Tax Reporting, Profitability Analysis, Technician Utilization,
 * Customer Acquisition Cost, Lifetime Value, and Seasonal Trend Analysis
 */

import { logger } from '@/lib/logger';
import { startOfMonth, endOfMonth, startOfYear, endOfYear, format, differenceInMonths } from 'date-fns';

// ============================================================================
// TAX REPORTING EXPORTS
// ============================================================================

export interface TaxReportData {
  period: {
    start: Date;
    end: Date;
    fiscalYear: number;
    quarter?: number;
  };
  revenue: {
    totalRevenue: number;
    taxableRevenue: number;
    nonTaxableRevenue: number;
    byServiceType: Record<string, number>;
    byPaymentMethod: Record<string, number>;
  };
  expenses: {
    totalExpenses: number;
    deductibleExpenses: number;
    byCategory: Record<string, number>;
    depreciation: number;
    payroll: number;
    vehicleExpenses: number;
    supplies: number;
    insurance: number;
    utilities: number;
  };
  payroll: {
    totalWages: number;
    employeeTaxes: number;
    benefits: number;
    contractorPayments: number;
  };
  salesTax: {
    totalCollected: number;
    byState: Record<string, number>;
    remittanceDue: number;
  };
  profitLoss: {
    grossProfit: number;
    netProfit: number;
    ebitda: number;
  };
  balanceSheet: {
    assets: number;
    liabilities: number;
    equity: number;
  };
}

export function generateTaxReport(
  transactions: any[],
  period: 'monthly' | 'quarterly' | 'annual',
  date: Date
): TaxReportData {
  logger.info({ period, date }, 'Generating tax report');

  let start, end, fiscalYear, quarter;

  switch (period) {
    case 'monthly':
      start = startOfMonth(date);
      end = endOfMonth(date);
      fiscalYear = date.getFullYear();
      break;
    case 'quarterly':
      quarter = Math.floor(date.getMonth() / 3) + 1;
      start = new Date(date.getFullYear(), (quarter - 1) * 3, 1);
      end = endOfMonth(new Date(date.getFullYear(), quarter * 3 - 1, 1));
      fiscalYear = date.getFullYear();
      break;
    case 'annual':
      start = startOfYear(date);
      end = endOfYear(date);
      fiscalYear = date.getFullYear();
      break;
  }

  // Revenue calculations
  const revenueTransactions = transactions.filter(
    (t) => t.type === 'income' && t.date >= start && t.date <= end
  );

  const totalRevenue = revenueTransactions.reduce((sum, t) => sum + t.amount, 0);

  const taxableRevenue = revenueTransactions
    .filter((t) => t.taxable !== false)
    .reduce((sum, t) => sum + t.amount, 0);

  const byServiceType: Record<string, number> = {};
  revenueTransactions.forEach((t) => {
    byServiceType[t.serviceType] = (byServiceType[t.serviceType] || 0) + t.amount;
  });

  // Expense calculations
  const expenseTransactions = transactions.filter(
    (t) => t.type === 'expense' && t.date >= start && t.date <= end
  );

  const totalExpenses = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);

  const deductibleExpenses = expenseTransactions
    .filter((t) => t.deductible !== false)
    .reduce((sum, t) => sum + t.amount, 0);

  const byCategory: Record<string, number> = {};
  expenseTransactions.forEach((t) => {
    byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
  });

  // Sales tax
  const salesTaxCollected = revenueTransactions.reduce(
    (sum, t) => sum + (t.salesTax || 0),
    0
  );

  return {
    period: { start, end, fiscalYear, quarter },
    revenue: {
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      taxableRevenue: Math.round(taxableRevenue * 100) / 100,
      nonTaxableRevenue: Math.round((totalRevenue - taxableRevenue) * 100) / 100,
      byServiceType,
      byPaymentMethod: {},
    },
    expenses: {
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      deductibleExpenses: Math.round(deductibleExpenses * 100) / 100,
      byCategory,
      depreciation: byCategory['depreciation'] || 0,
      payroll: byCategory['payroll'] || 0,
      vehicleExpenses: byCategory['vehicle'] || 0,
      supplies: byCategory['supplies'] || 0,
      insurance: byCategory['insurance'] || 0,
      utilities: byCategory['utilities'] || 0,
    },
    payroll: {
      totalWages: byCategory['payroll'] || 0,
      employeeTaxes: byCategory['payroll_taxes'] || 0,
      benefits: byCategory['benefits'] || 0,
      contractorPayments: byCategory['contractors'] || 0,
    },
    salesTax: {
      totalCollected: Math.round(salesTaxCollected * 100) / 100,
      byState: {},
      remittanceDue: Math.round(salesTaxCollected * 100) / 100,
    },
    profitLoss: {
      grossProfit: Math.round((totalRevenue - totalExpenses) * 100) / 100,
      netProfit: Math.round((taxableRevenue - deductibleExpenses) * 100) / 100,
      ebitda: Math.round((totalRevenue - totalExpenses) * 100) / 100,
    },
    balanceSheet: {
      assets: 0,
      liabilities: 0,
      equity: 0,
    },
  };
}

// ============================================================================
// PROFITABILITY ANALYSIS BY SERVICE TYPE
// ============================================================================

export interface ServiceProfitability {
  serviceType: string;
  revenue: number;
  directCosts: number;
  indirectCosts: number;
  totalCosts: number;
  grossProfit: number;
  netProfit: number;
  grossMargin: number; // Percentage
  netMargin: number; // Percentage
  jobCount: number;
  avgRevenuePerJob: number;
  avgProfitPerJob: number;
}

export function analyzeProfitabilityByServiceType(
  jobs: Array<{
    serviceType: string;
    revenue: number;
    laborCost: number;
    materialCost: number;
    equipmentCost: number;
    date: Date;
  }>,
  overheadAllocation: Record<string, number> // Overhead percentage by service type
): ServiceProfitability[] {
  logger.info({ jobs: jobs.length }, 'Analyzing profitability by service type');

  const serviceMap = new Map<string, typeof jobs>();

  jobs.forEach((job) => {
    const existing = serviceMap.get(job.serviceType) || [];
    existing.push(job);
    serviceMap.set(job.serviceType, existing);
  });

  const profitability: ServiceProfitability[] = [];

  serviceMap.forEach((jobs, serviceType) => {
    const revenue = jobs.reduce((sum, j) => sum + j.revenue, 0);
    const directCosts = jobs.reduce(
      (sum, j) => sum + j.laborCost + j.materialCost + j.equipmentCost,
      0
    );
    const indirectCosts = revenue * (overheadAllocation[serviceType] || 0.15);
    const totalCosts = directCosts + indirectCosts;
    const grossProfit = revenue - directCosts;
    const netProfit = revenue - totalCosts;

    profitability.push({
      serviceType,
      revenue: Math.round(revenue * 100) / 100,
      directCosts: Math.round(directCosts * 100) / 100,
      indirectCosts: Math.round(indirectCosts * 100) / 100,
      totalCosts: Math.round(totalCosts * 100) / 100,
      grossProfit: Math.round(grossProfit * 100) / 100,
      netProfit: Math.round(netProfit * 100) / 100,
      grossMargin: revenue > 0 ? Math.round((grossProfit / revenue) * 100) : 0,
      netMargin: revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0,
      jobCount: jobs.length,
      avgRevenuePerJob: Math.round((revenue / jobs.length) * 100) / 100,
      avgProfitPerJob: Math.round((netProfit / jobs.length) * 100) / 100,
    });
  });

  return profitability.sort((a, b) => b.netProfit - a.netProfit);
}

// ============================================================================
// TECHNICIAN UTILIZATION RATES
// ============================================================================

export interface TechnicianUtilization {
  technicianId: string;
  technicianName: string;
  period: { start: Date; end: Date };
  totalHoursAvailable: number;
  totalHoursWorked: number;
  billableHours: number;
  nonBillableHours: number;
  utilizationRate: number; // Percentage
  efficiencyRate: number; // Percentage (billable / worked)
  jobsCompleted: number;
  avgJobDuration: number;
  revenueGenerated: number;
  revenuePerHour: number;
  customerRating: number;
  productivity: 'excellent' | 'good' | 'fair' | 'poor';
}

export function calculateTechnicianUtilization(
  technicians: Array<{
    id: string;
    name: string;
    hoursAvailable: number;
  }>,
  appointments: Array<{
    technicianId: string;
    date: Date;
    duration: number; // Minutes
    status: 'completed' | 'cancelled' | 'no_show';
    billable: boolean;
    revenue: number;
    customerRating?: number;
  }>,
  startDate: Date,
  endDate: Date
): TechnicianUtilization[] {
  logger.info({
    technicians: technicians.length,
    appointments: appointments.length,
  }, 'Calculating technician utilization');

  const utilization: TechnicianUtilization[] = [];

  technicians.forEach((tech) => {
    const techAppointments = appointments.filter(
      (apt) =>
        apt.technicianId === tech.id &&
        apt.status === 'completed' &&
        apt.date >= startDate &&
        apt.date <= endDate
    );

    const totalHoursWorked =
      techAppointments.reduce((sum, apt) => sum + apt.duration, 0) / 60;

    const billableHours =
      techAppointments
        .filter((apt) => apt.billable)
        .reduce((sum, apt) => sum + apt.duration, 0) / 60;

    const nonBillableHours = totalHoursWorked - billableHours;

    const utilizationRate =
      tech.hoursAvailable > 0
        ? (totalHoursWorked / tech.hoursAvailable) * 100
        : 0;

    const efficiencyRate =
      totalHoursWorked > 0 ? (billableHours / totalHoursWorked) * 100 : 0;

    const totalRevenue = techAppointments.reduce(
      (sum, apt) => sum + apt.revenue,
      0
    );

    const avgRating =
      techAppointments.filter((apt) => apt.customerRating).length > 0
        ? techAppointments.reduce(
            (sum, apt) => sum + (apt.customerRating || 0),
            0
          ) / techAppointments.filter((apt) => apt.customerRating).length
        : 0;

    const productivity: TechnicianUtilization['productivity'] =
      utilizationRate >= 85
        ? 'excellent'
        : utilizationRate >= 70
        ? 'good'
        : utilizationRate >= 50
        ? 'fair'
        : 'poor';

    utilization.push({
      technicianId: tech.id,
      technicianName: tech.name,
      period: { start: startDate, end: endDate },
      totalHoursAvailable: tech.hoursAvailable,
      totalHoursWorked: Math.round(totalHoursWorked * 10) / 10,
      billableHours: Math.round(billableHours * 10) / 10,
      nonBillableHours: Math.round(nonBillableHours * 10) / 10,
      utilizationRate: Math.round(utilizationRate),
      efficiencyRate: Math.round(efficiencyRate),
      jobsCompleted: techAppointments.length,
      avgJobDuration:
        techAppointments.length > 0
          ? Math.round(
              techAppointments.reduce((sum, apt) => sum + apt.duration, 0) /
                techAppointments.length
            )
          : 0,
      revenueGenerated: Math.round(totalRevenue * 100) / 100,
      revenuePerHour:
        billableHours > 0
          ? Math.round((totalRevenue / billableHours) * 100) / 100
          : 0,
      customerRating: Math.round(avgRating * 10) / 10,
      productivity,
    });
  });

  return utilization.sort((a, b) => b.utilizationRate - a.utilizationRate);
}

// ============================================================================
// CUSTOMER ACQUISITION COST (CAC)
// ============================================================================

export interface CustomerAcquisitionMetrics {
  period: { start: Date; end: Date };
  newCustomers: number;
  totalMarketingSpend: number;
  totalSalesExpenses: number;
  totalAcquisitionCost: number;
  cacPerCustomer: number;
  byChannel: Record<
    string,
    {
      customers: number;
      cost: number;
      cac: number;
      conversionRate: number;
    }
  >;
  paybackPeriod: number; // Months
  ltvcacRatio: number; // Lifetime Value / CAC ratio
}

export function calculateCustomerAcquisitionCost(
  newCustomers: Array<{
    id: string;
    acquisitionDate: Date;
    channel: string; // 'google_ads', 'facebook', 'referral', 'organic', etc.
    firstPurchaseRevenue: number;
  }>,
  marketingExpenses: Array<{
    date: Date;
    channel: string;
    amount: number;
  }>,
  averageLTV: number,
  startDate: Date,
  endDate: Date
): CustomerAcquisitionMetrics {
  logger.info({
    newCustomers: newCustomers.length,
  }, 'Calculating customer acquisition cost');

  const periodCustomers = newCustomers.filter(
    (c) => c.acquisitionDate >= startDate && c.acquisitionDate <= endDate
  );

  const periodExpenses = marketingExpenses.filter(
    (e) => e.date >= startDate && e.date <= endDate
  );

  const totalMarketingSpend = periodExpenses.reduce(
    (sum, e) => sum + e.amount,
    0
  );

  const totalSalesExpenses = totalMarketingSpend * 0.2; // Assume 20% for sales expenses
  const totalAcquisitionCost = totalMarketingSpend + totalSalesExpenses;

  const cacPerCustomer =
    periodCustomers.length > 0
      ? totalAcquisitionCost / periodCustomers.length
      : 0;

  // Calculate by channel
  const channelMap = new Map<string, typeof periodCustomers>();
  const channelExpenses = new Map<string, number>();

  periodCustomers.forEach((c) => {
    const existing = channelMap.get(c.channel) || [];
    existing.push(c);
    channelMap.set(c.channel, existing);
  });

  periodExpenses.forEach((e) => {
    channelExpenses.set(
      e.channel,
      (channelExpenses.get(e.channel) || 0) + e.amount
    );
  });

  const byChannel: CustomerAcquisitionMetrics['byChannel'] = {};

  channelMap.forEach((customers, channel) => {
    const cost = channelExpenses.get(channel) || 0;
    const cac = customers.length > 0 ? cost / customers.length : 0;
    const conversionRate = 0.05; // Would need impression/click data for accurate calculation

    byChannel[channel] = {
      customers: customers.length,
      cost: Math.round(cost * 100) / 100,
      cac: Math.round(cac * 100) / 100,
      conversionRate,
    };
  });

  // Payback period (months to recover CAC)
  const avgFirstPurchase =
    periodCustomers.reduce((sum, c) => sum + c.firstPurchaseRevenue, 0) /
    periodCustomers.length;

  const paybackPeriod =
    avgFirstPurchase > 0 ? Math.ceil(cacPerCustomer / avgFirstPurchase) : 0;

  // LTV/CAC ratio (should be 3:1 or higher for healthy business)
  const ltvcacRatio = cacPerCustomer > 0 ? averageLTV / cacPerCustomer : 0;

  return {
    period: { start: startDate, end: endDate },
    newCustomers: periodCustomers.length,
    totalMarketingSpend: Math.round(totalMarketingSpend * 100) / 100,
    totalSalesExpenses: Math.round(totalSalesExpenses * 100) / 100,
    totalAcquisitionCost: Math.round(totalAcquisitionCost * 100) / 100,
    cacPerCustomer: Math.round(cacPerCustomer * 100) / 100,
    byChannel,
    paybackPeriod,
    ltvcacRatio: Math.round(ltvcacRatio * 10) / 10,
  };
}

// ============================================================================
// CUSTOMER LIFETIME VALUE (LTV)
// ============================================================================

export interface CustomerLTVAnalysis {
  customerId: string;
  customerName: string;
  acquisitionDate: Date;
  tenureMonths: number;
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
  orderFrequency: number; // Orders per year
  predictedLTV: number;
  churnRisk: 'low' | 'medium' | 'high';
  segment: 'champion' | 'loyal' | 'at_risk' | 'lost';
}

export function calculateCustomerLTV(
  customers: Array<{
    id: string;
    name: string;
    acquisitionDate: Date;
    lastPurchaseDate: Date;
  }>,
  orders: Array<{
    customerId: string;
    date: Date;
    amount: number;
  }>
): CustomerLTVAnalysis[] {
  logger.info({
    customers: customers.length,
  }, 'Calculating customer lifetime value');

  const now = new Date();

  const analysis: CustomerLTVAnalysis[] = customers.map((customer) => {
    const customerOrders = orders.filter((o) => o.customerId === customer.id);

    const tenureMonths = differenceInMonths(now, customer.acquisitionDate);
    const totalRevenue = customerOrders.reduce((sum, o) => sum + o.amount, 0);
    const totalOrders = customerOrders.length;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Calculate order frequency (orders per year)
    const orderFrequency =
      tenureMonths > 0 ? (totalOrders / tenureMonths) * 12 : 0;

    // Predict LTV (simple model: avg order value × frequency × expected lifetime)
    const expectedLifetimeYears = 5; // Assume 5-year customer lifetime
    const predictedLTV = avgOrderValue * orderFrequency * expectedLifetimeYears;

    // Determine churn risk
    const daysSinceLastPurchase = differenceInMonths(
      now,
      customer.lastPurchaseDate
    );

    const churnRisk: CustomerLTVAnalysis['churnRisk'] =
      daysSinceLastPurchase > 12
        ? 'high'
        : daysSinceLastPurchase > 6
        ? 'medium'
        : 'low';

    // Segment customers (RFM-like segmentation)
    const segment: CustomerLTVAnalysis['segment'] =
      daysSinceLastPurchase <= 3 && totalRevenue > 5000
        ? 'champion'
        : daysSinceLastPurchase <= 6 && totalRevenue > 2000
        ? 'loyal'
        : daysSinceLastPurchase <= 12
        ? 'at_risk'
        : 'lost';

    return {
      customerId: customer.id,
      customerName: customer.name,
      acquisitionDate: customer.acquisitionDate,
      tenureMonths,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalOrders,
      avgOrderValue: Math.round(avgOrderValue * 100) / 100,
      orderFrequency: Math.round(orderFrequency * 10) / 10,
      predictedLTV: Math.round(predictedLTV * 100) / 100,
      churnRisk,
      segment,
    };
  });

  return analysis.sort((a, b) => b.predictedLTV - a.predictedLTV);
}

// ============================================================================
// SEASONAL TREND ANALYSIS
// ============================================================================

export interface SeasonalTrend {
  month: number; // 0-11
  monthName: string;
  avgRevenue: number;
  avgJobs: number;
  yearOverYearGrowth: number; // Percentage
  seasonalIndex: number; // 1.0 = average, >1 = above average, <1 = below average
  topServiceTypes: Array<{ type: string; revenue: number }>;
  demandForecast: number; // Predicted revenue for next occurrence
}

export function analyzeSeasonalTrends(
  historicalData: Array<{
    date: Date;
    revenue: number;
    serviceType: string;
  }>,
  yearsOfData: number = 3
): SeasonalTrend[] {
  logger.info({
    dataPoints: historicalData.length,
    years: yearsOfData,
  }, 'Analyzing seasonal trends');

  const monthlyData = new Map<number, typeof historicalData>();

  // Group by month
  historicalData.forEach((record) => {
    const month = record.date.getMonth();
    const existing = monthlyData.get(month) || [];
    existing.push(record);
    monthlyData.set(month, existing);
  });

  // Calculate overall average
  const totalRevenue = historicalData.reduce((sum, r) => sum + r.revenue, 0);
  const avgMonthlyRevenue = totalRevenue / 12;

  const trends: SeasonalTrend[] = [];

  for (let month = 0; month < 12; month++) {
    const monthData = monthlyData.get(month) || [];
    const monthName = format(new Date(2000, month, 1), 'MMMM');

    // Group by year for YoY calculation
    const yearlyRevenue = new Map<number, number>();
    monthData.forEach((record) => {
      const year = record.date.getFullYear();
      yearlyRevenue.set(
        year,
        (yearlyRevenue.get(year) || 0) + record.revenue
      );
    });

    const avgRevenue =
      monthData.reduce((sum, r) => sum + r.revenue, 0) / yearsOfData;

    const avgJobs = monthData.length / yearsOfData;

    // Calculate YoY growth
    const years = Array.from(yearlyRevenue.keys()).sort();
    let yoyGrowth = 0;

    if (years.length >= 2) {
      const lastYear = yearlyRevenue.get(years[years.length - 1]) || 0;
      const prevYear = yearlyRevenue.get(years[years.length - 2]) || 1;
      yoyGrowth = ((lastYear - prevYear) / prevYear) * 100;
    }

    // Seasonal index
    const seasonalIndex =
      avgMonthlyRevenue > 0 ? avgRevenue / avgMonthlyRevenue : 1.0;

    // Top service types for this month
    const serviceTypeMap = new Map<string, number>();
    monthData.forEach((record) => {
      serviceTypeMap.set(
        record.serviceType,
        (serviceTypeMap.get(record.serviceType) || 0) + record.revenue
      );
    });

    const topServiceTypes = Array.from(serviceTypeMap.entries())
      .map(([type, revenue]) => ({ type, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 3);

    // Simple forecast (avg × seasonal index × growth factor)
    const growthFactor = 1 + yoyGrowth / 100;
    const demandForecast = avgRevenue * growthFactor;

    trends.push({
      month,
      monthName,
      avgRevenue: Math.round(avgRevenue * 100) / 100,
      avgJobs: Math.round(avgJobs),
      yearOverYearGrowth: Math.round(yoyGrowth * 10) / 10,
      seasonalIndex: Math.round(seasonalIndex * 100) / 100,
      topServiceTypes,
      demandForecast: Math.round(demandForecast * 100) / 100,
    });
  }

  return trends;
}

export default {
  generateTaxReport,
  analyzeProfitabilityByServiceType,
  calculateTechnicianUtilization,
  calculateCustomerAcquisitionCost,
  calculateCustomerLTV,
  analyzeSeasonalTrends,
};
