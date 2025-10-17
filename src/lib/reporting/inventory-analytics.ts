/**
 * Inventory and Parts Analytics
 * Tracks parts usage, inventory levels, and purchase optimization
 */

import { logger } from '@/lib/logger';
import { differenceInDays, addDays, format } from 'date-fns';

export interface InventoryItem {
  id: string;
  partNumber: string;
  name: string;
  category: string;
  manufacturer: string;
  currentStock: number;
  minimumStock: number;
  maximumStock: number;
  reorderPoint: number;
  unitCost: number;
  retailPrice: number;
  location: string;
  lastRestocked?: Date;
  leadTimeDays: number;
}

export interface PartUsage {
  id: string;
  partId: string;
  jobId: string;
  date: Date;
  quantity: number;
  technicianId: string;
  customerId: string;
  serviceType: string;
  cost: number;
  revenue: number;
}

export interface PurchaseOrder {
  id: string;
  orderDate: Date;
  expectedDelivery: Date;
  actualDelivery?: Date;
  supplier: string;
  items: Array<{
    partId: string;
    quantity: number;
    unitCost: number;
    totalCost: number;
  }>;
  totalCost: number;
  status: 'pending' | 'ordered' | 'received' | 'cancelled';
}

export interface InventoryMetrics {
  totalItems: number;
  totalValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  overstockItems: number;
  inventoryTurnoverRate: number; // Times per year
  averageDaysToSell: number;
  stockoutRate: number; // Percentage
  carryingCost: number; // Annual cost
  inventoryHealth: 'excellent' | 'good' | 'fair' | 'poor';
  healthScore: number; // 0-100
}

export interface PartPerformance {
  partId: string;
  partNumber: string;
  name: string;
  category: string;
  usage: {
    totalUsed: number;
    averageMonthlyUsage: number;
    usageTrend: 'increasing' | 'stable' | 'decreasing';
  };
  inventory: {
    currentStock: number;
    daysOfSupply: number;
    turnoverRate: number;
    stockStatus: 'critical' | 'low' | 'optimal' | 'overstock';
  };
  financials: {
    totalCost: number;
    totalRevenue: number;
    profit: number;
    profitMargin: number;
    roi: number;
  };
  demand: {
    isHighDemand: boolean;
    isSeasonal: boolean;
    peakMonth?: string;
    forecastNextMonth: number;
  };
}

export interface ReorderRecommendation {
  partId: string;
  partNumber: string;
  name: string;
  currentStock: number;
  minimumStock: number;
  recommendedOrderQuantity: number;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  reason: string;
  estimatedStockoutDate?: Date;
  estimatedCost: number;
  suggestedSupplier?: string;
}

export interface SupplierPerformance {
  supplier: string;
  totalOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  onTimeDeliveryRate: number;
  averageLeadTime: number;
  rating: 'excellent' | 'good' | 'fair' | 'poor';
  recommendationScore: number; // 0-100
}

/**
 * Calculate comprehensive inventory metrics
 */
export function calculateInventoryMetrics(
  inventory: InventoryItem[],
  usage: PartUsage[],
  daysOfHistory: number = 365
): InventoryMetrics {
  const totalItems = inventory.length;
  const totalValue = inventory.reduce(
    (sum, item) => sum + item.currentStock * item.unitCost,
    0
  );

  // Stock level analysis
  const lowStockItems = inventory.filter(
    (item) => item.currentStock <= item.reorderPoint
  ).length;

  const outOfStockItems = inventory.filter((item) => item.currentStock === 0).length;

  const overstockItems = inventory.filter(
    (item) => item.currentStock > item.maximumStock
  ).length;

  // Calculate inventory turnover
  const totalCostOfGoodsSold = usage.reduce((sum, u) => sum + u.cost, 0);
  const inventoryTurnoverRate =
    totalValue > 0 ? (totalCostOfGoodsSold / totalValue) * (365 / daysOfHistory) : 0;
  const averageDaysToSell =
    inventoryTurnoverRate > 0 ? 365 / inventoryTurnoverRate : 365;

  // Calculate stockout rate
  const daysWithStockouts = calculateStockoutDays(inventory, usage);
  const stockoutRate = (daysWithStockouts / daysOfHistory) * 100;

  // Estimate carrying cost (25% of inventory value annually)
  const carryingCost = totalValue * 0.25;

  // Calculate health score
  let healthScore = 100;
  healthScore -= Math.min(30, (outOfStockItems / totalItems) * 100 * 3);
  healthScore -= Math.min(20, (lowStockItems / totalItems) * 100 * 2);
  healthScore -= Math.min(20, (overstockItems / totalItems) * 100 * 2);
  healthScore -= Math.min(15, stockoutRate * 1.5);
  healthScore -= Math.min(15, Math.abs(inventoryTurnoverRate - 6) * 2.5); // Target 6x/year
  healthScore = Math.max(0, Math.round(healthScore));

  const inventoryHealth =
    healthScore >= 85
      ? 'excellent'
      : healthScore >= 70
      ? 'good'
      : healthScore >= 50
      ? 'fair'
      : 'poor';

  return {
    totalItems,
    totalValue: Math.round(totalValue * 100) / 100,
    lowStockItems,
    outOfStockItems,
    overstockItems,
    inventoryTurnoverRate: Math.round(inventoryTurnoverRate * 100) / 100,
    averageDaysToSell: Math.round(averageDaysToSell),
    stockoutRate: Math.round(stockoutRate * 100) / 100,
    carryingCost: Math.round(carryingCost * 100) / 100,
    inventoryHealth,
    healthScore,
  };
}

/**
 * Calculate days with stockouts (simplified estimation)
 */
function calculateStockoutDays(
  inventory: InventoryItem[],
  usage: PartUsage[]
): number {
  // Simplified calculation: count current out-of-stock items
  // In production, track historical stockout events
  const outOfStockItems = inventory.filter((item) => item.currentStock === 0);

  // Estimate average stockout duration based on lead time
  const averageStockoutDays = outOfStockItems.reduce((sum, item) => {
    return sum + item.leadTimeDays;
  }, 0);

  return averageStockoutDays;
}

/**
 * Analyze individual part performance
 */
export function analyzePartPerformance(
  part: InventoryItem,
  usage: PartUsage[],
  daysOfHistory: number = 365
): PartPerformance {
  const partUsage = usage.filter((u) => u.partId === part.id);

  // Usage metrics
  const totalUsed = partUsage.reduce((sum, u) => sum + u.quantity, 0);
  const monthsOfHistory = daysOfHistory / 30;
  const averageMonthlyUsage =
    monthsOfHistory > 0 ? totalUsed / monthsOfHistory : 0;

  // Usage trend (last 3 months vs previous 3 months)
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const recentUsage = partUsage.filter((u) => u.date >= threeMonthsAgo).length;
  const previousUsage = partUsage.filter(
    (u) => u.date >= sixMonthsAgo && u.date < threeMonthsAgo
  ).length;

  const usageTrend: 'increasing' | 'stable' | 'decreasing' =
    recentUsage > previousUsage * 1.2
      ? 'increasing'
      : recentUsage < previousUsage * 0.8
      ? 'decreasing'
      : 'stable';

  // Inventory metrics
  const daysOfSupply =
    averageMonthlyUsage > 0
      ? (part.currentStock / (averageMonthlyUsage / 30))
      : 999;

  const turnoverRate =
    part.currentStock > 0 ? (totalUsed / part.currentStock) * (365 / daysOfHistory) : 0;

  const stockStatus: 'critical' | 'low' | 'optimal' | 'overstock' =
    part.currentStock === 0
      ? 'critical'
      : part.currentStock <= part.reorderPoint
      ? 'low'
      : part.currentStock > part.maximumStock
      ? 'overstock'
      : 'optimal';

  // Financial metrics
  const totalCost = partUsage.reduce((sum, u) => sum + u.cost, 0);
  const totalRevenue = partUsage.reduce((sum, u) => sum + u.revenue, 0);
  const profit = totalRevenue - totalCost;
  const profitMargin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;
  const investedCapital = part.currentStock * part.unitCost;
  const roi = investedCapital > 0 ? (profit / investedCapital) * 100 : 0;

  // Demand analysis
  const isHighDemand = averageMonthlyUsage > 10; // Configurable threshold

  // Check for seasonality (monthly usage variance)
  const monthlyUsage = new Map<string, number>();
  partUsage.forEach((u) => {
    const month = format(u.date, 'MMMM');
    monthlyUsage.set(month, (monthlyUsage.get(month) || 0) + u.quantity);
  });

  let peakMonth: string | undefined;
  let maxUsage = 0;
  monthlyUsage.forEach((usage, month) => {
    if (usage > maxUsage) {
      maxUsage = usage;
      peakMonth = month;
    }
  });

  const usageValues = Array.from(monthlyUsage.values());
  const avgMonthlyUsageValue =
    usageValues.reduce((sum, val) => sum + val, 0) / Math.max(usageValues.length, 1);
  const variance =
    usageValues.reduce((sum, val) => sum + Math.pow(val - avgMonthlyUsageValue, 2), 0) /
    Math.max(usageValues.length, 1);
  const stdDev = Math.sqrt(variance);
  const coefficientOfVariation = avgMonthlyUsageValue > 0 ? stdDev / avgMonthlyUsageValue : 0;

  const isSeasonal = coefficientOfVariation > 0.5; // High variance indicates seasonality

  // Forecast next month (simple moving average)
  const recentThreeMonthsUsage = partUsage.filter(
    (u) => u.date >= threeMonthsAgo
  );
  const recentTotalUsage = recentThreeMonthsUsage.reduce(
    (sum, u) => sum + u.quantity,
    0
  );
  const forecastNextMonth = recentTotalUsage / 3;

  return {
    partId: part.id,
    partNumber: part.partNumber,
    name: part.name,
    category: part.category,
    usage: {
      totalUsed,
      averageMonthlyUsage: Math.round(averageMonthlyUsage * 100) / 100,
      usageTrend,
    },
    inventory: {
      currentStock: part.currentStock,
      daysOfSupply: Math.round(daysOfSupply),
      turnoverRate: Math.round(turnoverRate * 100) / 100,
      stockStatus,
    },
    financials: {
      totalCost: Math.round(totalCost * 100) / 100,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      profit: Math.round(profit * 100) / 100,
      profitMargin: Math.round(profitMargin * 100) / 100,
      roi: Math.round(roi * 100) / 100,
    },
    demand: {
      isHighDemand,
      isSeasonal,
      peakMonth,
      forecastNextMonth: Math.round(forecastNextMonth),
    },
  };
}

/**
 * Generate reorder recommendations
 */
export function generateReorderRecommendations(
  inventory: InventoryItem[],
  usage: PartUsage[],
  leadTimeBuffer: number = 1.5 // Safety factor
): ReorderRecommendation[] {
  const recommendations: ReorderRecommendation[] = [];

  inventory.forEach((part) => {
    const partUsage = usage.filter((u) => u.partId === part.id);

    // Calculate average daily usage
    const totalDays = 90; // Last 90 days
    const recentUsage = partUsage.filter((u) => {
      const daysAgo = differenceInDays(new Date(), u.date);
      return daysAgo <= totalDays;
    });

    const totalQuantityUsed = recentUsage.reduce((sum, u) => sum + u.quantity, 0);
    const averageDailyUsage = totalDays > 0 ? totalQuantityUsed / totalDays : 0;

    // Check if reorder is needed
    const shouldReorder =
      part.currentStock <= part.reorderPoint || part.currentStock === 0;

    if (shouldReorder && averageDailyUsage > 0) {
      // Calculate days until stockout
      const daysUntilStockout =
        averageDailyUsage > 0 ? part.currentStock / averageDailyUsage : 999;

      const estimatedStockoutDate =
        daysUntilStockout < 999
          ? addDays(new Date(), Math.floor(daysUntilStockout))
          : undefined;

      // Calculate recommended order quantity
      // Use Economic Order Quantity (EOQ) concept simplified
      const leadTimeWithBuffer = part.leadTimeDays * leadTimeBuffer;
      const leadTimeDemand = averageDailyUsage * leadTimeWithBuffer;
      const safetyStock = part.minimumStock;
      const targetStock = part.maximumStock;

      const recommendedOrderQuantity = Math.max(
        0,
        Math.ceil(targetStock - part.currentStock + leadTimeDemand)
      );

      // Determine priority
      const priority: 'low' | 'medium' | 'high' | 'urgent' =
        part.currentStock === 0
          ? 'urgent'
          : daysUntilStockout <= part.leadTimeDays
          ? 'high'
          : daysUntilStockout <= part.leadTimeDays * 2
          ? 'medium'
          : 'low';

      // Generate reason
      let reason = '';
      if (part.currentStock === 0) {
        reason = 'Out of stock - urgent reorder required';
      } else if (daysUntilStockout <= part.leadTimeDays) {
        reason = `Stock will run out in ${Math.floor(daysUntilStockout)} days, before lead time`;
      } else if (part.currentStock <= part.reorderPoint) {
        reason = `Stock at reorder point (${part.reorderPoint} units)`;
      }

      const estimatedCost = recommendedOrderQuantity * part.unitCost;

      recommendations.push({
        partId: part.id,
        partNumber: part.partNumber,
        name: part.name,
        currentStock: part.currentStock,
        minimumStock: part.minimumStock,
        recommendedOrderQuantity,
        priority,
        reason,
        estimatedStockoutDate,
        estimatedCost: Math.round(estimatedCost * 100) / 100,
      });
    }
  });

  // Sort by priority
  const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
  return recommendations.sort(
    (a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]
  );
}

/**
 * Analyze supplier performance
 */
export function analyzeSupplierPerformance(
  purchaseOrders: PurchaseOrder[]
): SupplierPerformance[] {
  const supplierMap = new Map<string, PurchaseOrder[]>();

  // Group orders by supplier
  purchaseOrders.forEach((order) => {
    const supplier = order.supplier;
    if (!supplierMap.has(supplier)) {
      supplierMap.set(supplier, []);
    }
    supplierMap.get(supplier)!.push(order);
  });

  const performances: SupplierPerformance[] = [];

  supplierMap.forEach((orders, supplier) => {
    const totalOrders = orders.length;
    const totalSpent = orders.reduce((sum, order) => sum + order.totalCost, 0);
    const averageOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;

    // Calculate on-time delivery rate
    const receivedOrders = orders.filter((o) => o.status === 'received');
    const onTimeOrders = receivedOrders.filter(
      (o) =>
        o.actualDelivery &&
        o.actualDelivery <= o.expectedDelivery
    );
    const onTimeDeliveryRate =
      receivedOrders.length > 0
        ? (onTimeOrders.length / receivedOrders.length) * 100
        : 0;

    // Calculate average lead time
    const leadTimes = receivedOrders
      .filter((o) => o.actualDelivery)
      .map((o) =>
        differenceInDays(o.actualDelivery!, o.orderDate)
      );
    const averageLeadTime =
      leadTimes.length > 0
        ? leadTimes.reduce((sum, days) => sum + days, 0) / leadTimes.length
        : 0;

    // Calculate recommendation score
    let score = 100;
    score -= Math.min(40, (100 - onTimeDeliveryRate) * 0.6); // On-time delivery weight
    score -= Math.min(30, Math.max(0, averageLeadTime - 7) * 3); // Penalize long lead times
    score -= Math.min(20, Math.max(0, 100 - averageOrderValue / 10)); // Prefer suppliers with good order values
    score = Math.max(0, Math.round(score));

    const rating =
      score >= 85
        ? 'excellent'
        : score >= 70
        ? 'good'
        : score >= 50
        ? 'fair'
        : 'poor';

    performances.push({
      supplier,
      totalOrders,
      totalSpent: Math.round(totalSpent * 100) / 100,
      averageOrderValue: Math.round(averageOrderValue * 100) / 100,
      onTimeDeliveryRate: Math.round(onTimeDeliveryRate * 100) / 100,
      averageLeadTime: Math.round(averageLeadTime * 10) / 10,
      rating,
      recommendationScore: score,
    });
  });

  return performances.sort((a, b) => b.recommendationScore - a.recommendationScore);
}

/**
 * Identify slow-moving and obsolete inventory
 */
export function identifySlowMovingInventory(
  inventory: InventoryItem[],
  usage: PartUsage[],
  daysThreshold: number = 180
): Array<{
  partId: string;
  partNumber: string;
  name: string;
  currentStock: number;
  value: number;
  daysSinceLastUsed: number;
  status: 'slow-moving' | 'obsolete';
  recommendation: string;
}> {
  const slowMoving: Array<{
    partId: string;
    partNumber: string;
    name: string;
    currentStock: number;
    value: number;
    daysSinceLastUsed: number;
    status: 'slow-moving' | 'obsolete';
    recommendation: string;
  }> = [];

  const now = new Date();

  inventory.forEach((part) => {
    const partUsage = usage.filter((u) => u.partId === part.id);

    if (partUsage.length === 0) {
      // Never used
      slowMoving.push({
        partId: part.id,
        partNumber: part.partNumber,
        name: part.name,
        currentStock: part.currentStock,
        value: part.currentStock * part.unitCost,
        daysSinceLastUsed: 999,
        status: 'obsolete',
        recommendation: 'Consider liquidation or return to supplier',
      });
    } else {
      // Find last usage
      const lastUsage = partUsage.reduce((latest, u) =>
        u.date > latest.date ? u : latest
      );

      const daysSinceLastUsed = differenceInDays(now, lastUsage.date);

      if (daysSinceLastUsed > daysThreshold * 2) {
        slowMoving.push({
          partId: part.id,
          partNumber: part.partNumber,
          name: part.name,
          currentStock: part.currentStock,
          value: part.currentStock * part.unitCost,
          daysSinceLastUsed,
          status: 'obsolete',
          recommendation: 'No usage in over a year - discontinue stocking',
        });
      } else if (daysSinceLastUsed > daysThreshold) {
        slowMoving.push({
          partId: part.id,
          partNumber: part.partNumber,
          name: part.name,
          currentStock: part.currentStock,
          value: part.currentStock * part.unitCost,
          daysSinceLastUsed,
          status: 'slow-moving',
          recommendation: 'Reduce stock level to minimum',
        });
      }
    }
  });

  return slowMoving.sort((a, b) => b.value - a.value);
}

/**
 * Calculate ABC analysis (Pareto principle)
 */
export function performABCAnalysis(
  inventory: InventoryItem[],
  usage: PartUsage[]
): Array<{
  partId: string;
  partNumber: string;
  name: string;
  annualUsageValue: number;
  percentOfTotal: number;
  cumulativePercent: number;
  classification: 'A' | 'B' | 'C';
  managementStrategy: string;
}> {
  // Calculate annual usage value for each part
  const partValues = inventory.map((part) => {
    const partUsage = usage.filter((u) => u.partId === part.id);
    const annualUsageValue = partUsage.reduce((sum, u) => sum + u.cost, 0);

    return {
      partId: part.id,
      partNumber: part.partNumber,
      name: part.name,
      annualUsageValue,
    };
  });

  // Sort by value (descending)
  partValues.sort((a, b) => b.annualUsageValue - a.annualUsageValue);

  const totalValue = partValues.reduce((sum, p) => sum + p.annualUsageValue, 0);

  // Calculate cumulative percentages and classify
  let cumulativeValue = 0;
  return partValues.map((part) => {
    cumulativeValue += part.annualUsageValue;
    const percentOfTotal = totalValue > 0 ? (part.annualUsageValue / totalValue) * 100 : 0;
    const cumulativePercent = totalValue > 0 ? (cumulativeValue / totalValue) * 100 : 0;

    // ABC Classification
    // A items: Top 20% by value (typically 70-80% of total value)
    // B items: Next 30% (typically 15-25% of total value)
    // C items: Bottom 50% (typically 5% of total value)
    let classification: 'A' | 'B' | 'C';
    let managementStrategy: string;

    if (cumulativePercent <= 80) {
      classification = 'A';
      managementStrategy = 'Tight control, frequent review, accurate forecasting';
    } else if (cumulativePercent <= 95) {
      classification = 'B';
      managementStrategy = 'Moderate control, periodic review';
    } else {
      classification = 'C';
      managementStrategy = 'Simple controls, infrequent review, bulk ordering';
    }

    return {
      partId: part.partId,
      partNumber: part.partNumber,
      name: part.name,
      annualUsageValue: Math.round(part.annualUsageValue * 100) / 100,
      percentOfTotal: Math.round(percentOfTotal * 100) / 100,
      cumulativePercent: Math.round(cumulativePercent * 100) / 100,
      classification,
      managementStrategy,
    };
  });
}

/**
 * Export inventory analytics report
 */
export function exportInventoryReport(
  metrics: InventoryMetrics,
  partPerformance: PartPerformance[],
  reorderRecommendations: ReorderRecommendation[],
  format: 'csv' | 'json' = 'csv'
): string {
  if (format === 'json') {
    return JSON.stringify(
      {
        metrics,
        partPerformance,
        reorderRecommendations,
      },
      null,
      2
    );
  }

  // CSV format
  let csv = '# Inventory Metrics\n';
  csv += 'Metric,Value\n';
  csv += `Total Items,${metrics.totalItems}\n`;
  csv += `Total Value,$${metrics.totalValue}\n`;
  csv += `Low Stock Items,${metrics.lowStockItems}\n`;
  csv += `Out of Stock,${metrics.outOfStockItems}\n`;
  csv += `Turnover Rate,${metrics.inventoryTurnoverRate}x/year\n`;
  csv += `Health Score,${metrics.healthScore}/100\n\n`;

  csv += '# Reorder Recommendations\n';
  csv += 'Part Number,Name,Current Stock,Order Qty,Priority,Estimated Cost\n';
  reorderRecommendations.forEach((rec) => {
    csv += `${rec.partNumber},${rec.name},${rec.currentStock},${rec.recommendedOrderQuantity},${rec.priority},$${rec.estimatedCost}\n`;
  });

  csv += '\n# Top Parts Performance\n';
  csv += 'Part Number,Name,Monthly Usage,Turnover,Profit Margin,Stock Status\n';
  partPerformance.slice(0, 20).forEach((part) => {
    csv += `${part.partNumber},${part.name},${part.usage.averageMonthlyUsage},${part.inventory.turnoverRate}x,${part.financials.profitMargin}%,${part.inventory.stockStatus}\n`;
  });

  return csv;
}

export default {
  calculateInventoryMetrics,
  analyzePartPerformance,
  generateReorderRecommendations,
  analyzeSupplierPerformance,
  identifySlowMovingInventory,
  performABCAnalysis,
  exportInventoryReport,
};
