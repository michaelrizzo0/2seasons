/**
 * Cash Flow Projections System
 * Forecasts future cash flow based on historical data, scheduled invoices, and seasonal patterns
 */

import { logger } from '@/lib/logger';
import { addDays, addMonths, startOfMonth, endOfMonth, differenceInDays, format } from 'date-fns';

export interface CashFlowItem {
  date: Date;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
  source: 'actual' | 'projected' | 'recurring';
  confidence: number; // 0-100%
  invoiceId?: string;
  customerId?: string;
}

export interface CashFlowProjection {
  period: {
    start: Date;
    end: Date;
  };
  openingBalance: number;
  closingBalance: number;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  dailyBreakdown: DailyCashFlow[];
  monthlyBreakdown: MonthlyCashFlow[];
  projectedShortfalls: CashFlowAlert[];
  confidence: number;
}

export interface DailyCashFlow {
  date: Date;
  openingBalance: number;
  income: number;
  expenses: number;
  netFlow: number;
  closingBalance: number;
  items: CashFlowItem[];
}

export interface MonthlyCashFlow {
  month: Date;
  income: number;
  expenses: number;
  netFlow: number;
  averageDailyBalance: number;
  minimumBalance: number;
  maximumBalance: number;
}

export interface CashFlowAlert {
  date: Date;
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: 'shortfall' | 'negative_balance' | 'low_reserve';
  amount: number;
  description: string;
  recommendations: string[];
}

export interface HistoricalCashData {
  date: Date;
  income: number;
  expenses: number;
  balance: number;
}

export interface RecurringTransaction {
  id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual';
  dayOfMonth?: number; // For monthly
  dayOfWeek?: number; // For weekly
  startDate: Date;
  endDate?: Date;
  description: string;
}

/**
 * Calculate historical cash flow patterns
 */
function analyzeHistoricalPatterns(
  historicalData: HistoricalCashData[],
  months: number = 12
): {
  averageMonthlyIncome: number;
  averageMonthlyExpenses: number;
  seasonalFactors: Map<number, number>; // Month -> factor
  incomeVolatility: number;
  expenseVolatility: number;
} {
  const monthlyData = new Map<string, { income: number; expenses: number }>();

  historicalData.forEach((record) => {
    const monthKey = format(record.date, 'yyyy-MM');
    const existing = monthlyData.get(monthKey) || { income: 0, expenses: 0 };

    monthlyData.set(monthKey, {
      income: existing.income + record.income,
      expenses: existing.expenses + record.expenses,
    });
  });

  const monthlyValues = Array.from(monthlyData.values());

  // Calculate averages
  const averageMonthlyIncome =
    monthlyValues.reduce((sum, m) => sum + m.income, 0) / monthlyValues.length;

  const averageMonthlyExpenses =
    monthlyValues.reduce((sum, m) => sum + m.expenses, 0) / monthlyValues.length;

  // Calculate seasonal factors (by calendar month)
  const seasonalFactors = new Map<number, number>();
  const monthlyTotals = new Map<number, number[]>();

  historicalData.forEach((record) => {
    const month = record.date.getMonth();
    const existing = monthlyTotals.get(month) || [];
    existing.push(record.income);
    monthlyTotals.set(month, existing);
  });

  monthlyTotals.forEach((values, month) => {
    const avgForMonth = values.reduce((sum, val) => sum + val, 0) / values.length;
    const factor = avgForMonth / (averageMonthlyIncome / 30); // Daily average
    seasonalFactors.set(month, factor);
  });

  // Calculate volatility (standard deviation)
  const incomeValues = monthlyValues.map((m) => m.income);
  const incomeVolatility = calculateStandardDeviation(incomeValues);

  const expenseValues = monthlyValues.map((m) => m.expenses);
  const expenseVolatility = calculateStandardDeviation(expenseValues);

  return {
    averageMonthlyIncome,
    averageMonthlyExpenses,
    seasonalFactors,
    incomeVolatility,
    expenseVolatility,
  };
}

function calculateStandardDeviation(values: number[]): number {
  const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
  const squaredDiffs = values.map((val) => Math.pow(val - avg, 2));
  const variance =
    squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Project recurring transactions
 */
function projectRecurringTransactions(
  recurring: RecurringTransaction[],
  startDate: Date,
  endDate: Date
): CashFlowItem[] {
  const items: CashFlowItem[] = [];

  recurring.forEach((transaction) => {
    let currentDate = new Date(
      Math.max(transaction.startDate.getTime(), startDate.getTime())
    );

    while (currentDate <= endDate) {
      // Check if past end date of recurring transaction
      if (transaction.endDate && currentDate > transaction.endDate) {
        break;
      }

      items.push({
        date: new Date(currentDate),
        type: transaction.type,
        category: transaction.category,
        amount: transaction.amount,
        description: transaction.description,
        source: 'recurring',
        confidence: 95,
      });

      // Calculate next occurrence
      switch (transaction.frequency) {
        case 'daily':
          currentDate = addDays(currentDate, 1);
          break;
        case 'weekly':
          currentDate = addDays(currentDate, 7);
          break;
        case 'monthly':
          currentDate = addMonths(currentDate, 1);
          if (transaction.dayOfMonth) {
            currentDate.setDate(transaction.dayOfMonth);
          }
          break;
        case 'quarterly':
          currentDate = addMonths(currentDate, 3);
          break;
        case 'annual':
          currentDate = addMonths(currentDate, 12);
          break;
      }
    }
  });

  return items;
}

/**
 * Project future income from scheduled invoices
 */
function projectScheduledIncome(
  scheduledInvoices: Array<{
    id: string;
    customerId: string;
    dueDate: Date;
    amount: number;
    status: 'pending' | 'sent' | 'overdue';
    paymentProbability: number; // 0-1
  }>,
  startDate: Date,
  endDate: Date
): CashFlowItem[] {
  const items: CashFlowItem[] = [];

  scheduledInvoices.forEach((invoice) => {
    if (invoice.dueDate >= startDate && invoice.dueDate <= endDate) {
      // Adjust expected payment date based on status and probability
      let expectedDate = new Date(invoice.dueDate);

      if (invoice.status === 'overdue') {
        // Assume payment 30 days after due date for overdue invoices
        expectedDate = addDays(invoice.dueDate, 30);
      } else {
        // Assume payment on due date or shortly after
        expectedDate = addDays(invoice.dueDate, 5);
      }

      items.push({
        date: expectedDate,
        type: 'income',
        category: 'invoice_payment',
        amount: invoice.amount,
        description: `Invoice payment - ${invoice.id}`,
        source: 'projected',
        confidence: Math.round(invoice.paymentProbability * 100),
        invoiceId: invoice.id,
        customerId: invoice.customerId,
      });
    }
  });

  return items;
}

/**
 * Project baseline income and expenses from historical patterns
 */
function projectBaselineTransactions(
  historicalData: HistoricalCashData[],
  startDate: Date,
  endDate: Date
): CashFlowItem[] {
  const items: CashFlowItem[] = [];

  const patterns = analyzeHistoricalPatterns(historicalData);

  // Project daily income and expenses based on historical averages
  let currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    const month = currentDate.getMonth();
    const seasonalFactor = patterns.seasonalFactors.get(month) || 1.0;

    const dailyIncome =
      (patterns.averageMonthlyIncome / 30) * seasonalFactor;
    const dailyExpenses = patterns.averageMonthlyExpenses / 30;

    items.push({
      date: new Date(currentDate),
      type: 'income',
      category: 'projected_revenue',
      amount: dailyIncome,
      description: 'Projected daily revenue',
      source: 'projected',
      confidence: 70,
    });

    items.push({
      date: new Date(currentDate),
      type: 'expense',
      category: 'projected_expenses',
      amount: dailyExpenses,
      description: 'Projected daily expenses',
      source: 'projected',
      confidence: 75,
    });

    currentDate = addDays(currentDate, 1);
  }

  return items;
}

/**
 * Generate cash flow projection
 */
export function generateCashFlowProjection(
  openingBalance: number,
  historicalData: HistoricalCashData[],
  recurringTransactions: RecurringTransaction[],
  scheduledInvoices: Array<{
    id: string;
    customerId: string;
    dueDate: Date;
    amount: number;
    status: 'pending' | 'sent' | 'overdue';
    paymentProbability: number;
  }>,
  projectionDays: number = 90
): CashFlowProjection {
  logger.info({
    openingBalance,
    projectionDays,
    scheduledInvoices: scheduledInvoices.length,
    recurringTransactions: recurringTransactions.length,
  }, 'Generating cash flow projection');

  const startDate = new Date();
  const endDate = addDays(startDate, projectionDays);

  // Collect all cash flow items
  const allItems: CashFlowItem[] = [];

  // Add recurring transactions
  const recurringItems = projectRecurringTransactions(
    recurringTransactions,
    startDate,
    endDate
  );
  allItems.push(...recurringItems);

  // Add scheduled invoice payments
  const scheduledItems = projectScheduledIncome(
    scheduledInvoices,
    startDate,
    endDate
  );
  allItems.push(...scheduledItems);

  // Add baseline projections from historical data
  if (historicalData.length > 0) {
    const baselineItems = projectBaselineTransactions(
      historicalData,
      startDate,
      endDate
    );
    allItems.push(...baselineItems);
  }

  // Sort items by date
  allItems.sort((a, b) => a.date.getTime() - b.date.getTime());

  // Generate daily breakdown
  const dailyBreakdown: DailyCashFlow[] = [];
  let runningBalance = openingBalance;

  let currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dateStr = format(currentDate, 'yyyy-MM-dd');

    // Get all items for this date
    const dayItems = allItems.filter(
      (item) => format(item.date, 'yyyy-MM-dd') === dateStr
    );

    const dayIncome = dayItems
      .filter((item) => item.type === 'income')
      .reduce((sum, item) => sum + item.amount, 0);

    const dayExpenses = dayItems
      .filter((item) => item.type === 'expense')
      .reduce((sum, item) => sum + item.amount, 0);

    const netFlow = dayIncome - dayExpenses;
    const closingBalance = runningBalance + netFlow;

    dailyBreakdown.push({
      date: new Date(currentDate),
      openingBalance: runningBalance,
      income: dayIncome,
      expenses: dayExpenses,
      netFlow,
      closingBalance,
      items: dayItems,
    });

    runningBalance = closingBalance;
    currentDate = addDays(currentDate, 1);
  }

  // Generate monthly breakdown
  const monthlyBreakdown = generateMonthlyBreakdown(dailyBreakdown);

  // Calculate totals
  const totalIncome = dailyBreakdown.reduce((sum, day) => sum + day.income, 0);
  const totalExpenses = dailyBreakdown.reduce(
    (sum, day) => sum + day.expenses,
    0
  );
  const netCashFlow = totalIncome - totalExpenses;
  const closingBalance = openingBalance + netCashFlow;

  // Identify potential shortfalls
  const projectedShortfalls = identifyCashFlowAlerts(
    dailyBreakdown,
    openingBalance * 0.2 // Minimum reserve (20% of opening balance)
  );

  // Calculate overall confidence
  const avgConfidence =
    allItems.reduce((sum, item) => sum + item.confidence, 0) /
    allItems.length;

  logger.info({
    totalIncome,
    totalExpenses,
    netCashFlow,
    closingBalance,
    alerts: projectedShortfalls.length,
  }, 'Cash flow projection complete');

  return {
    period: {
      start: startDate,
      end: endDate,
    },
    openingBalance,
    closingBalance,
    totalIncome: Math.round(totalIncome * 100) / 100,
    totalExpenses: Math.round(totalExpenses * 100) / 100,
    netCashFlow: Math.round(netCashFlow * 100) / 100,
    dailyBreakdown,
    monthlyBreakdown,
    projectedShortfalls,
    confidence: Math.round(avgConfidence),
  };
}

/**
 * Generate monthly breakdown from daily data
 */
function generateMonthlyBreakdown(
  dailyBreakdown: DailyCashFlow[]
): MonthlyCashFlow[] {
  const monthlyData = new Map<string, DailyCashFlow[]>();

  dailyBreakdown.forEach((day) => {
    const monthKey = format(day.date, 'yyyy-MM');
    const existing = monthlyData.get(monthKey) || [];
    existing.push(day);
    monthlyData.set(monthKey, existing);
  });

  const monthlyBreakdown: MonthlyCashFlow[] = [];

  monthlyData.forEach((days, monthKey) => {
    const income = days.reduce((sum, day) => sum + day.income, 0);
    const expenses = days.reduce((sum, day) => sum + day.expenses, 0);
    const netFlow = income - expenses;

    const balances = days.map((day) => day.closingBalance);
    const averageBalance =
      balances.reduce((sum, bal) => sum + bal, 0) / balances.length;
    const minimumBalance = Math.min(...balances);
    const maximumBalance = Math.max(...balances);

    monthlyBreakdown.push({
      month: days[0].date,
      income: Math.round(income * 100) / 100,
      expenses: Math.round(expenses * 100) / 100,
      netFlow: Math.round(netFlow * 100) / 100,
      averageDailyBalance: Math.round(averageBalance * 100) / 100,
      minimumBalance: Math.round(minimumBalance * 100) / 100,
      maximumBalance: Math.round(maximumBalance * 100) / 100,
    });
  });

  return monthlyBreakdown.sort(
    (a, b) => a.month.getTime() - b.month.getTime()
  );
}

/**
 * Identify cash flow alerts and shortfalls
 */
function identifyCashFlowAlerts(
  dailyBreakdown: DailyCashFlow[],
  minimumReserve: number
): CashFlowAlert[] {
  const alerts: CashFlowAlert[] = [];

  dailyBreakdown.forEach((day) => {
    // Check for negative balance
    if (day.closingBalance < 0) {
      alerts.push({
        date: day.date,
        severity: 'critical',
        type: 'negative_balance',
        amount: Math.abs(day.closingBalance),
        description: `Projected negative balance of $${Math.abs(day.closingBalance).toFixed(2)}`,
        recommendations: [
          'Accelerate accounts receivable collection',
          'Delay non-essential expenses',
          'Consider short-term financing',
          'Review payment terms with vendors',
        ],
      });
    }
    // Check for low reserve
    else if (day.closingBalance < minimumReserve) {
      const severity =
        day.closingBalance < minimumReserve * 0.5 ? 'high' : 'medium';

      alerts.push({
        date: day.date,
        severity,
        type: 'low_reserve',
        amount: minimumReserve - day.closingBalance,
        description: `Balance below recommended reserve ($${day.closingBalance.toFixed(2)} vs $${minimumReserve.toFixed(2)} minimum)`,
        recommendations: [
          'Monitor cash position closely',
          'Prioritize high-value collections',
          'Review upcoming large expenses',
        ],
      });
    }

    // Check for significant negative daily flow
    if (day.netFlow < -5000) {
      alerts.push({
        date: day.date,
        severity: 'medium',
        type: 'shortfall',
        amount: Math.abs(day.netFlow),
        description: `Large negative cash flow of $${Math.abs(day.netFlow).toFixed(2)}`,
        recommendations: [
          'Verify scheduled expenses',
          'Ensure expected payments are received',
          'Consider timing of large purchases',
        ],
      });
    }
  });

  return alerts;
}

/**
 * Calculate burn rate (average daily expenses)
 */
export function calculateBurnRate(
  historicalData: HistoricalCashData[],
  days: number = 30
): {
  dailyBurnRate: number;
  monthlyBurnRate: number;
  runwayDays: number; // Days until cash runs out
  currentBalance: number;
} {
  const recentData = historicalData.slice(-days);

  const totalExpenses = recentData.reduce(
    (sum, record) => sum + record.expenses,
    0
  );

  const dailyBurnRate = totalExpenses / days;
  const monthlyBurnRate = dailyBurnRate * 30;

  const currentBalance =
    historicalData[historicalData.length - 1]?.balance || 0;
  const runwayDays =
    dailyBurnRate > 0 ? Math.floor(currentBalance / dailyBurnRate) : Infinity;

  return {
    dailyBurnRate: Math.round(dailyBurnRate * 100) / 100,
    monthlyBurnRate: Math.round(monthlyBurnRate * 100) / 100,
    runwayDays,
    currentBalance: Math.round(currentBalance * 100) / 100,
  };
}

/**
 * Generate cash flow scenarios (best/worst/expected case)
 */
export function generateCashFlowScenarios(
  baseProjection: CashFlowProjection
): {
  bestCase: CashFlowProjection;
  expectedCase: CashFlowProjection;
  worstCase: CashFlowProjection;
} {
  // Expected case is the base projection
  const expectedCase = baseProjection;

  // Best case: 20% higher income, 10% lower expenses
  const bestCase = adjustProjection(baseProjection, 1.2, 0.9);

  // Worst case: 20% lower income, 10% higher expenses
  const worstCase = adjustProjection(baseProjection, 0.8, 1.1);

  return {
    bestCase,
    expectedCase,
    worstCase,
  };
}

function adjustProjection(
  projection: CashFlowProjection,
  incomeFactor: number,
  expenseFactor: number
): CashFlowProjection {
  const adjustedDaily = projection.dailyBreakdown.map((day) => {
    const adjustedIncome = day.income * incomeFactor;
    const adjustedExpenses = day.expenses * expenseFactor;
    const netFlow = adjustedIncome - adjustedExpenses;

    return {
      ...day,
      income: adjustedIncome,
      expenses: adjustedExpenses,
      netFlow,
      closingBalance: day.openingBalance + netFlow,
    };
  });

  // Recalculate running balances
  let runningBalance = projection.openingBalance;
  adjustedDaily.forEach((day) => {
    day.openingBalance = runningBalance;
    day.closingBalance = runningBalance + day.netFlow;
    runningBalance = day.closingBalance;
  });

  const totalIncome = adjustedDaily.reduce((sum, day) => sum + day.income, 0);
  const totalExpenses = adjustedDaily.reduce(
    (sum, day) => sum + day.expenses,
    0
  );

  return {
    ...projection,
    totalIncome,
    totalExpenses,
    netCashFlow: totalIncome - totalExpenses,
    closingBalance: runningBalance,
    dailyBreakdown: adjustedDaily,
    monthlyBreakdown: generateMonthlyBreakdown(adjustedDaily),
  };
}

export default {
  generateCashFlowProjection,
  calculateBurnRate,
  generateCashFlowScenarios,
  analyzeHistoricalPatterns,
};
