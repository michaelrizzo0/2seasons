/**
 * Accounts Receivable (A/R) Aging Automation
 * Tracks outstanding invoices, automates collection reminders, and generates aging reports
 */

import { logger } from '@/lib/logger';
import { differenceInDays, addDays, format } from 'date-fns';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  issueDate: Date;
  dueDate: Date;
  amount: number;
  amountPaid: number;
  status: 'draft' | 'sent' | 'viewed' | 'partial' | 'paid' | 'overdue' | 'cancelled';
  paymentTerms: number; // Days (e.g., Net 30)
  lastReminderSent?: Date;
  reminderCount: number;
}

export interface ARAgingBucket {
  bucket: 'current' | '1-30' | '31-60' | '61-90' | '90+';
  daysRange: string;
  invoiceCount: number;
  totalAmount: number;
  percentage: number;
  invoices: Invoice[];
}

export interface ARAgingReport {
  asOfDate: Date;
  totalOutstanding: number;
  totalOverdue: number;
  buckets: ARAgingBucket[];
  topDelinquentCustomers: Array<{
    customerId: string;
    customerName: string;
    totalOutstanding: number;
    oldestInvoiceAge: number;
    invoiceCount: number;
  }>;
  collectionPriority: Array<{
    invoice: Invoice;
    priority: 'high' | 'medium' | 'low';
    daysOverdue: number;
    amount: number;
    recommendedAction: string;
  }>;
  metrics: {
    dso: number; // Days Sales Outstanding
    collectionEffectiveness: number; // Percentage
    averagePaymentTime: number; // Days
    badDebtRisk: number; // Dollar amount
  };
}

export interface CollectionAction {
  invoiceId: string;
  actionType: 'email_reminder' | 'phone_call' | 'final_notice' | 'collection_agency' | 'legal';
  scheduledDate: Date;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  message: string;
  automated: boolean;
}

/**
 * Calculate days overdue for an invoice
 */
function calculateDaysOverdue(invoice: Invoice, asOfDate: Date = new Date()): number {
  if (invoice.status === 'paid') return 0;

  const daysOverdue = differenceInDays(asOfDate, invoice.dueDate);
  return Math.max(0, daysOverdue);
}

/**
 * Determine which aging bucket an invoice belongs to
 */
function getAgingBucket(daysOverdue: number): ARAgingBucket['bucket'] {
  if (daysOverdue === 0) return 'current';
  if (daysOverdue <= 30) return '1-30';
  if (daysOverdue <= 60) return '31-60';
  if (daysOverdue <= 90) return '61-90';
  return '90+';
}

/**
 * Generate A/R Aging Report
 */
export function generateARAgingReport(
  invoices: Invoice[],
  asOfDate: Date = new Date()
): ARAgingReport {
  logger.info({
    invoiceCount: invoices.length,
    asOfDate,
  }, 'Generating A/R aging report');

  // Filter out paid and cancelled invoices
  const outstandingInvoices = invoices.filter(
    (inv) => inv.status !== 'paid' && inv.status !== 'cancelled' && inv.amountPaid < inv.amount
  );

  // Calculate outstanding balance for each invoice
  const invoicesWithBalance = outstandingInvoices.map((inv) => ({
    ...inv,
    balance: inv.amount - inv.amountPaid,
    daysOverdue: calculateDaysOverdue(inv, asOfDate),
  }));

  // Group invoices into aging buckets
  const bucketMap = new Map<ARAgingBucket['bucket'], typeof invoicesWithBalance>();

  bucketMap.set('current', []);
  bucketMap.set('1-30', []);
  bucketMap.set('31-60', []);
  bucketMap.set('61-90', []);
  bucketMap.set('90+', []);

  invoicesWithBalance.forEach((inv) => {
    const bucket = getAgingBucket(inv.daysOverdue);
    bucketMap.get(bucket)!.push(inv);
  });

  // Calculate bucket totals
  const totalOutstanding = invoicesWithBalance.reduce((sum, inv) => sum + inv.balance, 0);

  const buckets: ARAgingBucket[] = Array.from(bucketMap.entries()).map(
    ([bucketName, invoices]) => {
      const totalAmount = invoices.reduce((sum, inv) => sum + inv.balance, 0);

      const ranges: Record<ARAgingBucket['bucket'], string> = {
        current: '0 days (Current)',
        '1-30': '1-30 days',
        '31-60': '31-60 days',
        '61-90': '61-90 days',
        '90+': '90+ days',
      };

      return {
        bucket: bucketName,
        daysRange: ranges[bucketName],
        invoiceCount: invoices.length,
        totalAmount: Math.round(totalAmount * 100) / 100,
        percentage: totalOutstanding > 0 ? Math.round((totalAmount / totalOutstanding) * 100) : 0,
        invoices: invoices.map((inv) => ({
          ...inv,
          amountPaid: inv.amountPaid,
          status: inv.daysOverdue > 0 ? 'overdue' : inv.status,
        })) as Invoice[],
      };
    }
  );

  // Calculate total overdue
  const totalOverdue = buckets
    .filter((b) => b.bucket !== 'current')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  // Identify top delinquent customers
  const customerMap = new Map<string, typeof invoicesWithBalance>();

  invoicesWithBalance.forEach((inv) => {
    const existing = customerMap.get(inv.customerId) || [];
    existing.push(inv);
    customerMap.set(inv.customerId, existing);
  });

  const topDelinquentCustomers = Array.from(customerMap.entries())
    .map(([customerId, invoices]) => {
      const totalOutstanding = invoices.reduce((sum, inv) => sum + inv.balance, 0);
      const oldestInvoiceAge = Math.max(...invoices.map((inv) => inv.daysOverdue));

      return {
        customerId,
        customerName: invoices[0].customerName,
        totalOutstanding: Math.round(totalOutstanding * 100) / 100,
        oldestInvoiceAge,
        invoiceCount: invoices.length,
      };
    })
    .sort((a, b) => b.totalOutstanding - a.totalOutstanding)
    .slice(0, 10);

  // Generate collection priority list
  const collectionPriority = invoicesWithBalance
    .filter((inv) => inv.daysOverdue > 0)
    .map((inv) => {
      const priority: 'high' | 'medium' | 'low' =
        inv.daysOverdue > 60 || inv.balance > 5000
          ? 'high'
          : inv.daysOverdue > 30 || inv.balance > 2000
          ? 'medium'
          : 'low';

      const recommendedAction =
        inv.daysOverdue > 90
          ? 'Consider collection agency or legal action'
          : inv.daysOverdue > 60
          ? 'Final notice and phone call required'
          : inv.daysOverdue > 30
          ? 'Send second reminder and attempt phone contact'
          : 'Send friendly payment reminder';

      return {
        invoice: inv as Invoice,
        priority,
        daysOverdue: inv.daysOverdue,
        amount: inv.balance,
        recommendedAction,
      };
    })
    .sort((a, b) => {
      const priorityValue = { high: 3, medium: 2, low: 1 };
      return (
        priorityValue[b.priority] - priorityValue[a.priority] ||
        b.daysOverdue - a.daysOverdue
      );
    });

  // Calculate metrics
  const metrics = calculateARMetrics(invoices, asOfDate);

  logger.info({
    totalOutstanding,
    totalOverdue,
    dso: metrics.dso,
    collectionPriority: collectionPriority.length,
  }, 'A/R aging report generated');

  return {
    asOfDate,
    totalOutstanding: Math.round(totalOutstanding * 100) / 100,
    totalOverdue: Math.round(totalOverdue * 100) / 100,
    buckets,
    topDelinquentCustomers,
    collectionPriority,
    metrics,
  };
}

/**
 * Calculate A/R metrics
 */
function calculateARMetrics(
  invoices: Invoice[],
  asOfDate: Date
): ARAgingReport['metrics'] {
  // Days Sales Outstanding (DSO)
  // DSO = (Accounts Receivable / Total Credit Sales) × Number of Days

  const outstandingInvoices = invoices.filter(
    (inv) => inv.status !== 'paid' && inv.status !== 'cancelled'
  );

  const totalAR = outstandingInvoices.reduce(
    (sum, inv) => sum + (inv.amount - inv.amountPaid),
    0
  );

  // Get last 90 days of sales
  const ninetyDaysAgo = addDays(asOfDate, -90);
  const recentInvoices = invoices.filter((inv) => inv.issueDate >= ninetyDaysAgo);

  const totalSales = recentInvoices.reduce((sum, inv) => sum + inv.amount, 0);
  const averageDailySales = totalSales / 90;

  const dso = averageDailySales > 0 ? Math.round(totalAR / averageDailySales) : 0;

  // Collection Effectiveness Index (CEI)
  // CEI = (Beginning Receivables + Credit Sales - Ending Receivables) / (Beginning Receivables + Credit Sales - Ending Current Receivables) × 100

  const paidInvoices = invoices.filter((inv) => inv.status === 'paid');
  const totalCollected = paidInvoices.reduce((sum, inv) => sum + inv.amount, 0);

  const collectionEffectiveness =
    totalSales > 0 ? Math.round((totalCollected / (totalCollected + totalAR)) * 100) : 0;

  // Average Payment Time
  const paidInvoicesWithTime = paidInvoices
    .filter((inv) => inv.dueDate)
    .map((inv) => {
      // Assuming payment date is around "now" for paid invoices
      // In reality, you'd track actual payment date
      return differenceInDays(asOfDate, inv.issueDate);
    });

  const averagePaymentTime =
    paidInvoicesWithTime.length > 0
      ? Math.round(
          paidInvoicesWithTime.reduce((sum, days) => sum + days, 0) /
            paidInvoicesWithTime.length
        )
      : 0;

  // Bad Debt Risk (invoices over 90 days)
  const badDebtRisk = outstandingInvoices
    .filter((inv) => calculateDaysOverdue(inv, asOfDate) > 90)
    .reduce((sum, inv) => sum + (inv.amount - inv.amountPaid), 0);

  return {
    dso,
    collectionEffectiveness,
    averagePaymentTime,
    badDebtRisk: Math.round(badDebtRisk * 100) / 100,
  };
}

/**
 * Generate automated collection actions
 */
export function generateCollectionActions(
  report: ARAgingReport,
  automationRules: {
    firstReminderDays: number; // Days after due date
    secondReminderDays: number;
    finalNoticeDays: number;
    collectionAgencyDays: number;
    minReminderInterval: number; // Days between reminders
  } = {
    firstReminderDays: 3,
    secondReminderDays: 15,
    finalNoticeDays: 45,
    collectionAgencyDays: 90,
    minReminderInterval: 7,
  }
): CollectionAction[] {
  const actions: CollectionAction[] = [];
  const now = new Date();

  report.collectionPriority.forEach(({ invoice, daysOverdue }) => {
    // Check if enough time has passed since last reminder
    const daysSinceLastReminder = invoice.lastReminderSent
      ? differenceInDays(now, invoice.lastReminderSent)
      : Infinity;

    if (daysSinceLastReminder < automationRules.minReminderInterval) {
      return; // Skip if reminder sent recently
    }

    // Determine action based on days overdue
    if (daysOverdue >= automationRules.collectionAgencyDays) {
      actions.push({
        invoiceId: invoice.id,
        actionType: 'collection_agency',
        scheduledDate: now,
        priority: 'urgent',
        message: `Invoice #${invoice.invoiceNumber} is ${daysOverdue} days overdue. Recommend escalation to collection agency.`,
        automated: false, // Requires manual approval
      });
    } else if (daysOverdue >= automationRules.finalNoticeDays) {
      actions.push({
        invoiceId: invoice.id,
        actionType: 'final_notice',
        scheduledDate: now,
        priority: 'high',
        message: `FINAL NOTICE: Invoice #${invoice.invoiceNumber} is ${daysOverdue} days overdue. Payment required immediately to avoid collection action.`,
        automated: true,
      });
    } else if (daysOverdue >= automationRules.secondReminderDays) {
      actions.push({
        invoiceId: invoice.id,
        actionType: 'phone_call',
        scheduledDate: now,
        priority: 'medium',
        message: `Second reminder for Invoice #${invoice.invoiceNumber}. Phone follow-up recommended.`,
        automated: false,
      });

      // Also send email
      actions.push({
        invoiceId: invoice.id,
        actionType: 'email_reminder',
        scheduledDate: now,
        priority: 'medium',
        message: `Reminder: Invoice #${invoice.invoiceNumber} for $${invoice.amount - invoice.amountPaid} is ${daysOverdue} days overdue.`,
        automated: true,
      });
    } else if (daysOverdue >= automationRules.firstReminderDays) {
      actions.push({
        invoiceId: invoice.id,
        actionType: 'email_reminder',
        scheduledDate: now,
        priority: 'low',
        message: `Friendly reminder: Invoice #${invoice.invoiceNumber} for $${invoice.amount - invoice.amountPaid} was due ${daysOverdue} days ago.`,
        automated: true,
      });
    }
  });

  logger.info({
    total: actions.length,
    automated: actions.filter((a) => a.automated).length,
    byPriority: {
      urgent: actions.filter((a) => a.priority === 'urgent').length,
      high: actions.filter((a) => a.priority === 'high').length,
      medium: actions.filter((a) => a.priority === 'medium').length,
      low: actions.filter((a) => a.priority === 'low').length,
    },
  }, 'Generated collection actions');

  return actions;
}

/**
 * Generate payment reminder email template
 */
export function generateReminderEmail(
  invoice: Invoice,
  reminderType: 'first' | 'second' | 'final'
): {
  subject: string;
  body: string;
  urgency: 'low' | 'medium' | 'high';
} {
  const daysOverdue = calculateDaysOverdue(invoice);
  const balance = invoice.amount - invoice.amountPaid;

  const templates = {
    first: {
      subject: `Payment Reminder - Invoice #${invoice.invoiceNumber}`,
      body: `Dear ${invoice.customerName},

This is a friendly reminder that Invoice #${invoice.invoiceNumber} for $${balance.toFixed(2)} was due on ${format(invoice.dueDate, 'MMMM d, yyyy')}.

We understand that oversights happen. If you've already sent payment, please disregard this message. Otherwise, please submit payment at your earliest convenience.

You can pay online at: [Payment Link]

If you have any questions or concerns, please don't hesitate to contact us.

Thank you for your business!

Best regards,
2 Seasons Heating & Cooling`,
      urgency: 'low' as const,
    },
    second: {
      subject: `Second Notice - Invoice #${invoice.invoiceNumber} Past Due`,
      body: `Dear ${invoice.customerName},

This is our second notice regarding Invoice #${invoice.invoiceNumber} for $${balance.toFixed(2)}, which is now ${daysOverdue} days past due.

We have not yet received payment for this invoice. To avoid late fees and potential service interruptions, please remit payment immediately.

Pay online: [Payment Link]

If you're experiencing difficulty with payment, please contact us to discuss payment arrangements.

Time-sensitive - please respond within 5 business days.

Thank you,
2 Seasons Heating & Cooling
Accounts Receivable Department`,
      urgency: 'medium' as const,
    },
    final: {
      subject: `FINAL NOTICE - Invoice #${invoice.invoiceNumber} - Immediate Action Required`,
      body: `Dear ${invoice.customerName},

**FINAL NOTICE**

Invoice #${invoice.invoiceNumber} for $${balance.toFixed(2)} is now ${daysOverdue} days past due.

This is our final attempt to collect this payment before escalating to our collection agency. We want to avoid this step, but we must take action to recover outstanding balances.

IMMEDIATE PAYMENT REQUIRED

Pay now: [Payment Link]

If payment is not received within 7 days, your account will be:
1. Referred to a collection agency
2. Reported to credit bureaus
3. Subject to additional collection fees

Contact us immediately if there are extenuating circumstances: (555) 123-4567

This is a serious matter requiring immediate attention.

2 Seasons Heating & Cooling
Collections Department`,
      urgency: 'high' as const,
    },
  };

  return templates[reminderType];
}

/**
 * Calculate payment plan options for overdue invoices
 */
export function calculatePaymentPlan(
  totalOwed: number,
  months: number = 3
): {
  monthlyPayment: number;
  totalPayments: number;
  paymentSchedule: Array<{
    dueDate: Date;
    amount: number;
    principal: number;
    interest: number;
  }>;
} {
  // Simple interest rate (e.g., 5% annual)
  const annualRate = 0.05;
  const monthlyRate = annualRate / 12;

  const monthlyPayment = (totalOwed * (monthlyRate * Math.pow(1 + monthlyRate, months))) /
    (Math.pow(1 + monthlyRate, months) - 1);

  let remainingBalance = totalOwed;
  const paymentSchedule = [];

  for (let i = 1; i <= months; i++) {
    const interest = remainingBalance * monthlyRate;
    const principal = monthlyPayment - interest;

    paymentSchedule.push({
      dueDate: addDays(new Date(), i * 30),
      amount: Math.round(monthlyPayment * 100) / 100,
      principal: Math.round(principal * 100) / 100,
      interest: Math.round(interest * 100) / 100,
    });

    remainingBalance -= principal;
  }

  return {
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    totalPayments: Math.round(monthlyPayment * months * 100) / 100,
    paymentSchedule,
  };
}

export default {
  generateARAgingReport,
  generateCollectionActions,
  generateReminderEmail,
  calculatePaymentPlan,
  calculateARMetrics,
};
