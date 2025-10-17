/**
 * Report Generation Library
 * Generates various business reports in CSV, PDF, and Excel formats
 */

import { getSupabaseAdmin } from '@/lib/supabase-admin';

export type ReportType =
  | 'revenue'
  | 'bookings'
  | 'technician_performance'
  | 'customer_satisfaction'
  | 'inventory_usage'
  | 'payment_collections';

export type ReportFormat = 'csv' | 'pdf' | 'xlsx';

export type ReportFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly';

export interface ReportConfig {
  id: string;
  name: string;
  type: ReportType;
  frequency: ReportFrequency;
  format: ReportFormat;
  recipients: string[];
  filters?: Record<string, any>;
  enabled: boolean;
}

export interface ReportData {
  title: string;
  subtitle?: string;
  generatedAt: string;
  columns: string[];
  rows: any[][];
  summary?: Record<string, any>;
}

/**
 * Generate revenue report
 */
export async function generateRevenueReport(
  startDate: Date,
  endDate: Date
): Promise<ReportData> {
  const supabase = getSupabaseAdmin();

  // Get payment transactions
  const { data: transactions } = await supabase
    .from('payment_transactions')
    .select(`
      *,
      customers (first_name, last_name),
      invoices (invoice_number)
    `)
    .eq('status', 'succeeded')
    .gte('processed_at', startDate.toISOString())
    .lte('processed_at', endDate.toISOString())
    .order('processed_at', { ascending: true });

  // Calculate summary
  const totalRevenue = transactions?.reduce((sum, t) => sum + parseFloat(t.amount), 0) || 0;
  const avgTransaction = transactions?.length ? totalRevenue / transactions.length : 0;
  const totalTransactions = transactions?.length || 0;

  // Format rows
  const rows = transactions?.map(t => [
    new Date(t.processed_at).toLocaleDateString(),
    t.invoices?.invoice_number || 'N/A',
    `${t.customers?.first_name} ${t.customers?.last_name}`,
    t.type,
    t.payment_method_type || 'N/A',
    `$${parseFloat(t.amount).toFixed(2)}`,
    t.currency.toUpperCase(),
  ]) || [];

  return {
    title: 'Revenue Report',
    subtitle: `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`,
    generatedAt: new Date().toISOString(),
    columns: ['Date', 'Invoice #', 'Customer', 'Type', 'Payment Method', 'Amount', 'Currency'],
    rows,
    summary: {
      totalRevenue: `$${totalRevenue.toFixed(2)}`,
      avgTransaction: `$${avgTransaction.toFixed(2)}`,
      totalTransactions,
    },
  };
}

/**
 * Generate bookings report
 */
export async function generateBookingsReport(
  startDate: Date,
  endDate: Date
): Promise<ReportData> {
  const supabase = getSupabaseAdmin();

  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      *,
      customers (first_name, last_name),
      technicians:primary_tech_id (first_name, last_name),
      service_addresses (address_line1, city)
    `)
    .gte('scheduled_start', startDate.toISOString())
    .lte('scheduled_start', endDate.toISOString())
    .order('scheduled_start', { ascending: true });

  // Calculate summary
  const totalBookings = bookings?.length || 0;
  const completedBookings = bookings?.filter(b => b.status === 'completed').length || 0;
  const cancelledBookings = bookings?.filter(b => b.status === 'cancelled').length || 0;
  const completionRate = totalBookings ? ((completedBookings / totalBookings) * 100).toFixed(1) : '0';

  const rows = bookings?.map(b => [
    b.booking_number || 'N/A',
    new Date(b.scheduled_start).toLocaleDateString(),
    `${b.customers?.first_name} ${b.customers?.last_name}`,
    `${b.technicians?.first_name || ''} ${b.technicians?.last_name || ''}`.trim() || 'Unassigned',
    b.service_category || 'N/A',
    `${b.service_addresses?.address_line1}, ${b.service_addresses?.city}`,
    b.status.toUpperCase(),
  ]) || [];

  return {
    title: 'Bookings Report',
    subtitle: `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`,
    generatedAt: new Date().toISOString(),
    columns: ['Booking #', 'Date', 'Customer', 'Technician', 'Service Type', 'Location', 'Status'],
    rows,
    summary: {
      totalBookings,
      completedBookings,
      cancelledBookings,
      completionRate: `${completionRate}%`,
    },
  };
}

/**
 * Generate technician performance report
 */
export async function generateTechnicianPerformanceReport(
  startDate: Date,
  endDate: Date
): Promise<ReportData> {
  const supabase = getSupabaseAdmin();

  const { data: technicians } = await supabase
    .from('technicians')
    .select(`
      id,
      first_name,
      last_name,
      email,
      status
    `)
    .eq('status', 'active');

  const performanceData = await Promise.all(
    (technicians || []).map(async (tech) => {
      const { data: bookings } = await supabase
        .from('bookings')
        .select('*')
        .eq('primary_tech_id', tech.id)
        .gte('scheduled_start', startDate.toISOString())
        .lte('scheduled_start', endDate.toISOString());

      const totalJobs = bookings?.length || 0;
      const completedJobs = bookings?.filter(b => b.status === 'completed').length || 0;
      const avgDuration = bookings?.length
        ? bookings.reduce((sum, b) => sum + (b.estimated_duration_minutes || 0), 0) / bookings.length
        : 0;

      // Get customer ratings
      const { data: ratings } = await supabase
        .from('service_feedback')
        .select('overall_rating')
        .eq('technician_id', tech.id)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      const avgRating = ratings?.length
        ? ratings.reduce((sum, r) => sum + r.overall_rating, 0) / ratings.length
        : 0;

      return {
        name: `${tech.first_name} ${tech.last_name}`,
        email: tech.email,
        totalJobs,
        completedJobs,
        completionRate: totalJobs ? ((completedJobs / totalJobs) * 100).toFixed(1) : '0',
        avgDuration: avgDuration.toFixed(0),
        avgRating: avgRating.toFixed(1),
      };
    })
  );

  const rows = performanceData.map(p => [
    p.name,
    p.email,
    p.totalJobs.toString(),
    p.completedJobs.toString(),
    `${p.completionRate}%`,
    `${p.avgDuration} min`,
    `${p.avgRating}/5`,
  ]);

  return {
    title: 'Technician Performance Report',
    subtitle: `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`,
    generatedAt: new Date().toISOString(),
    columns: ['Technician', 'Email', 'Total Jobs', 'Completed', 'Completion Rate', 'Avg Duration', 'Avg Rating'],
    rows,
    summary: {
      totalTechnicians: technicians?.length || 0,
      avgJobsPerTech: performanceData.length
        ? (performanceData.reduce((sum, p) => sum + p.totalJobs, 0) / performanceData.length).toFixed(1)
        : '0',
    },
  };
}

/**
 * Generate payment collections report
 */
export async function generatePaymentCollectionsReport(
  startDate: Date,
  endDate: Date
): Promise<ReportData> {
  const supabase = getSupabaseAdmin();

  const { data: invoices } = await supabase
    .from('invoices')
    .select(`
      *,
      customers (first_name, last_name)
    `)
    .gte('issue_date', startDate.toISOString().split('T')[0])
    .lte('issue_date', endDate.toISOString().split('T')[0])
    .order('issue_date', { ascending: true });

  const totalAmount = invoices?.reduce((sum, i) => sum + parseFloat(i.total_amount), 0) || 0;
  const paidAmount = invoices?.reduce((sum, i) => sum + parseFloat(i.amount_paid), 0) || 0;
  const outstandingAmount = totalAmount - paidAmount;
  const collectionRate = totalAmount ? ((paidAmount / totalAmount) * 100).toFixed(1) : '0';

  const rows = invoices?.map(i => [
    i.invoice_number,
    new Date(i.issue_date).toLocaleDateString(),
    `${i.customers?.first_name} ${i.customers?.last_name}`,
    `$${parseFloat(i.total_amount).toFixed(2)}`,
    `$${parseFloat(i.amount_paid).toFixed(2)}`,
    `$${(parseFloat(i.total_amount) - parseFloat(i.amount_paid)).toFixed(2)}`,
    i.payment_status.toUpperCase(),
    i.due_date ? new Date(i.due_date).toLocaleDateString() : 'N/A',
  ]) || [];

  return {
    title: 'Payment Collections Report',
    subtitle: `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`,
    generatedAt: new Date().toISOString(),
    columns: ['Invoice #', 'Issue Date', 'Customer', 'Total', 'Paid', 'Outstanding', 'Status', 'Due Date'],
    rows,
    summary: {
      totalInvoices: invoices?.length || 0,
      totalAmount: `$${totalAmount.toFixed(2)}`,
      paidAmount: `$${paidAmount.toFixed(2)}`,
      outstandingAmount: `$${outstandingAmount.toFixed(2)}`,
      collectionRate: `${collectionRate}%`,
    },
  };
}

/**
 * Main report generator - dispatches to specific report type
 */
export async function generateReport(
  type: ReportType,
  startDate: Date,
  endDate: Date
): Promise<ReportData> {
  switch (type) {
    case 'revenue':
      return generateRevenueReport(startDate, endDate);
    case 'bookings':
      return generateBookingsReport(startDate, endDate);
    case 'technician_performance':
      return generateTechnicianPerformanceReport(startDate, endDate);
    case 'payment_collections':
      return generatePaymentCollectionsReport(startDate, endDate);
    default:
      throw new Error(`Unsupported report type: ${type}`);
  }
}

/**
 * Convert report data to CSV format
 */
export function reportToCSV(report: ReportData): string {
  const lines: string[] = [];

  // Title and metadata
  lines.push(`"${report.title}"`);
  if (report.subtitle) {
    lines.push(`"${report.subtitle}"`);
  }
  lines.push(`"Generated: ${new Date(report.generatedAt).toLocaleString()}"`);
  lines.push('');

  // Column headers
  lines.push(report.columns.map(col => `"${col}"`).join(','));

  // Data rows
  report.rows.forEach(row => {
    lines.push(row.map(cell => `"${cell}"`).join(','));
  });

  // Summary
  if (report.summary) {
    lines.push('');
    lines.push('"Summary"');
    Object.entries(report.summary).forEach(([key, value]) => {
      lines.push(`"${key}","${value}"`);
    });
  }

  return lines.join('\n');
}
