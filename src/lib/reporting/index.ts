/**
 * Comprehensive Reporting System Index
 * Central export for all reporting and analytics modules
 */

// Financial Reporting
export * from './cash-flow';
export * from './ar-aging';

// Business Analytics
export * from './business-analytics';

// Equipment & Asset Management
export * from './equipment-performance';

// Operations Analytics
export * from './job-analytics';

// Inventory & Parts Management
export * from './inventory-analytics';

// Re-export defaults
export { default as CashFlowReporting } from './cash-flow';
export { default as ARAgingReporting } from './ar-aging';
export { default as BusinessAnalytics } from './business-analytics';
export { default as EquipmentPerformance } from './equipment-performance';
export { default as JobAnalytics } from './job-analytics';
export { default as InventoryAnalytics } from './inventory-analytics';

/**
 * Master reporting dashboard data aggregator
 */
export interface DashboardMetrics {
  // Financial Summary
  financial: {
    cashOnHand: number;
    projectedCashFlow30Days: number;
    totalOutstandingAR: number;
    dso: number; // Days Sales Outstanding
    monthlyRevenue: number;
    monthlyProfit: number;
    profitMargin: number;
    ltvcacRatio: number;
  };

  // Operations Summary
  operations: {
    totalJobsThisMonth: number;
    completionRate: number;
    firstTimeFixRate: number;
    onTimeRate: number;
    averageCustomerSatisfaction: number;
    technicianUtilization: number;
  };

  // Equipment Summary
  equipment: {
    totalUnitsManaged: number;
    replacementRecommendations: number;
    averageEquipmentReliability: number;
    maintenanceCostTrend: 'increasing' | 'stable' | 'decreasing';
  };

  // Inventory Summary
  inventory: {
    totalInventoryValue: number;
    lowStockItems: number;
    outOfStockItems: number;
    inventoryTurnoverRate: number;
    reorderRecommendations: number;
  };

  // Alerts & Notifications
  alerts: Array<{
    type: 'financial' | 'operations' | 'equipment' | 'inventory';
    severity: 'low' | 'medium' | 'high' | 'critical';
    title: string;
    message: string;
    actionRequired: boolean;
    link?: string;
  }>;

  // Trends
  trends: {
    revenue: Array<{ date: Date; value: number }>;
    jobs: Array<{ date: Date; count: number }>;
    customerSatisfaction: Array<{ date: Date; score: number }>;
  };
}

/**
 * Report export formats
 */
export type ReportFormat = 'csv' | 'json' | 'pdf' | 'xlsx';

/**
 * Report scheduling configuration
 */
export interface ReportSchedule {
  reportType: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual';
  recipients: string[];
  format: ReportFormat;
  includeCharts: boolean;
  customFilters?: Record<string, any>;
}

/**
 * Available report types
 */
export const REPORT_TYPES = {
  // Financial
  CASH_FLOW_PROJECTION: 'cash_flow_projection',
  AR_AGING: 'ar_aging',
  TAX_REPORT: 'tax_report',
  PROFITABILITY_BY_SERVICE: 'profitability_by_service',

  // Customer Analytics
  CUSTOMER_LTV: 'customer_ltv',
  CUSTOMER_ACQUISITION_COST: 'customer_acquisition_cost',
  SEASONAL_TRENDS: 'seasonal_trends',

  // Equipment
  EQUIPMENT_PERFORMANCE: 'equipment_performance',
  MANUFACTURER_ANALYSIS: 'manufacturer_analysis',
  REPLACEMENT_RECOMMENDATIONS: 'replacement_recommendations',

  // Operations
  JOB_COMPLETION: 'job_completion',
  TECHNICIAN_EFFICIENCY: 'technician_efficiency',
  SERVICE_TYPE_PERFORMANCE: 'service_type_performance',
  DAILY_EFFICIENCY: 'daily_efficiency',
  BOTTLENECK_ANALYSIS: 'bottleneck_analysis',

  // Inventory
  INVENTORY_METRICS: 'inventory_metrics',
  PART_PERFORMANCE: 'part_performance',
  REORDER_RECOMMENDATIONS: 'reorder_recommendations',
  SUPPLIER_PERFORMANCE: 'supplier_performance',
  ABC_ANALYSIS: 'abc_analysis',
  SLOW_MOVING_INVENTORY: 'slow_moving_inventory',

  // Utilization
  TECHNICIAN_UTILIZATION: 'technician_utilization',
} as const;

/**
 * Report metadata
 */
export const REPORT_METADATA: Record<
  string,
  {
    name: string;
    description: string;
    category: 'financial' | 'customer' | 'equipment' | 'operations' | 'inventory';
    refreshInterval: number; // minutes
    estimatedGenerationTime: number; // seconds
  }
> = {
  [REPORT_TYPES.CASH_FLOW_PROJECTION]: {
    name: 'Cash Flow Projection',
    description: 'Forecasts cash flow with best/worst/expected scenarios',
    category: 'financial',
    refreshInterval: 60,
    estimatedGenerationTime: 3,
  },
  [REPORT_TYPES.AR_AGING]: {
    name: 'Accounts Receivable Aging',
    description: 'Outstanding invoices by aging bucket with collection actions',
    category: 'financial',
    refreshInterval: 30,
    estimatedGenerationTime: 2,
  },
  [REPORT_TYPES.TAX_REPORT]: {
    name: 'Tax Report',
    description: 'Revenue, expenses, and tax calculations by period',
    category: 'financial',
    refreshInterval: 1440, // Daily
    estimatedGenerationTime: 5,
  },
  [REPORT_TYPES.CUSTOMER_LTV]: {
    name: 'Customer Lifetime Value',
    description: 'Predicted customer value with RFM segmentation',
    category: 'customer',
    refreshInterval: 1440,
    estimatedGenerationTime: 10,
  },
  [REPORT_TYPES.EQUIPMENT_PERFORMANCE]: {
    name: 'Equipment Performance',
    description: 'Reliability, maintenance costs, and lifecycle analysis',
    category: 'equipment',
    refreshInterval: 120,
    estimatedGenerationTime: 8,
  },
  [REPORT_TYPES.JOB_COMPLETION]: {
    name: 'Job Completion Analysis',
    description: 'Completion rates, first-time fix, and efficiency metrics',
    category: 'operations',
    refreshInterval: 60,
    estimatedGenerationTime: 4,
  },
  [REPORT_TYPES.TECHNICIAN_EFFICIENCY]: {
    name: 'Technician Efficiency',
    description: 'Performance metrics and productivity scores by technician',
    category: 'operations',
    refreshInterval: 60,
    estimatedGenerationTime: 5,
  },
  [REPORT_TYPES.INVENTORY_METRICS]: {
    name: 'Inventory Metrics',
    description: 'Stock levels, turnover rates, and inventory health',
    category: 'inventory',
    refreshInterval: 120,
    estimatedGenerationTime: 3,
  },
  [REPORT_TYPES.REORDER_RECOMMENDATIONS]: {
    name: 'Reorder Recommendations',
    description: 'Parts requiring reorder with priority and quantity',
    category: 'inventory',
    refreshInterval: 60,
    estimatedGenerationTime: 2,
  },
};

/**
 * Quick access to most commonly used reports
 */
export const COMMON_REPORTS = [
  REPORT_TYPES.CASH_FLOW_PROJECTION,
  REPORT_TYPES.AR_AGING,
  REPORT_TYPES.JOB_COMPLETION,
  REPORT_TYPES.TECHNICIAN_EFFICIENCY,
  REPORT_TYPES.INVENTORY_METRICS,
] as const;

/**
 * Executive dashboard KPIs
 */
export const EXECUTIVE_KPIS = [
  'monthlyRevenue',
  'profitMargin',
  'cashOnHand',
  'dso',
  'completionRate',
  'firstTimeFixRate',
  'customerSatisfaction',
  'technicianUtilization',
] as const;

/**
 * Manager dashboard KPIs
 */
export const MANAGER_KPIS = [
  'totalJobsThisMonth',
  'completionRate',
  'onTimeRate',
  'firstTimeFixRate',
  'averageCustomerSatisfaction',
  'lowStockItems',
  'reorderRecommendations',
  'replacementRecommendations',
] as const;

export default {
  REPORT_TYPES,
  REPORT_METADATA,
  COMMON_REPORTS,
  EXECUTIVE_KPIS,
  MANAGER_KPIS,
};
