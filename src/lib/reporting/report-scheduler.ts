/**
 * Report Scheduler Library
 * Manages scheduled report generation and delivery
 */

import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { generateReport, reportToCSV, ReportConfig, ReportType, ReportFrequency } from './report-generator';
import { sendEmail } from '@/lib/email/send';
import { logger } from '@/lib/logger';

/**
 * Calculate date range based on frequency
 */
function getDateRangeForFrequency(frequency: ReportFrequency): { startDate: Date; endDate: Date } {
  const endDate = new Date();
  endDate.setHours(23, 59, 59, 999);

  const startDate = new Date();

  switch (frequency) {
    case 'daily':
      startDate.setDate(startDate.getDate() - 1);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'weekly':
      startDate.setDate(startDate.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'monthly':
      startDate.setMonth(startDate.getMonth() - 1);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'quarterly':
      startDate.setMonth(startDate.getMonth() - 3);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
      break;
  }

  return { startDate, endDate };
}

/**
 * Get report file name
 */
function getReportFileName(config: ReportConfig, timestamp: Date): string {
  const dateStr = timestamp.toISOString().split('T')[0];
  const sanitizedName = config.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  return `${sanitizedName}_${dateStr}.${config.format}`;
}

/**
 * Send report via email
 */
async function sendReportEmail(
  config: ReportConfig,
  reportData: string,
  fileName: string
): Promise<boolean> {
  try {
    const { startDate, endDate } = getDateRangeForFrequency(config.frequency);

    for (const recipient of config.recipients) {
      await sendEmail({
        to: recipient,
        subject: `${config.name} - ${config.frequency} Report`,
        html: `
          <h2>${config.name}</h2>
          <p>Your scheduled ${config.frequency} report is attached.</p>
          <p><strong>Period:</strong> ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}</p>
          <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
          <p>Please find the ${config.format.toUpperCase()} report attached.</p>
          <hr>
          <p style="color: #666; font-size: 12px;">
            This is an automated report from 2Seasons HVAC.
            To modify report settings, please log in to your account.
          </p>
        `,
        attachments: [
          {
            filename: fileName,
            content: reportData,
            contentType: config.format === 'csv' ? 'text/csv' : 'application/octet-stream',
          },
        ],
      });
    }

    return true;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to send report email');
    return false;
  }
}

/**
 * Log report generation
 */
async function logReportGeneration(
  config: ReportConfig,
  success: boolean,
  error?: string
): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase.from('report_history').insert({
    report_config_id: config.id,
    report_type: config.type,
    frequency: config.frequency,
    format: config.format,
    status: success ? 'success' : 'failed',
    error_message: error,
    generated_at: new Date().toISOString(),
    recipients: config.recipients,
  });
}

/**
 * Process a single scheduled report
 */
export async function processScheduledReport(config: ReportConfig): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    if (process.env.NODE_ENV === 'development') { logger.debug(`Processing scheduled report: ${config.name}`); };

    // Get date range for report
    const { startDate, endDate } = getDateRangeForFrequency(config.frequency);

    // Generate report data
    const reportData = await generateReport(config.type, startDate, endDate);

    // Convert to requested format
    let reportContent: string;
    switch (config.format) {
      case 'csv':
        reportContent = reportToCSV(reportData);
        break;
      case 'pdf':
        // TODO: Implement PDF generation
        reportContent = reportToCSV(reportData); // Fallback to CSV for now
        break;
      case 'xlsx':
        // TODO: Implement Excel generation
        reportContent = reportToCSV(reportData); // Fallback to CSV for now
        break;
      default:
        throw new Error(`Unsupported format: ${config.format}`);
    }

    // Generate file name
    const fileName = getReportFileName(config, new Date());

    // Send via email
    const emailSent = await sendReportEmail(config, reportContent, fileName);

    if (!emailSent) {
      throw new Error('Failed to send report email');
    }

    // Log success
    await logReportGeneration(config, true);

    if (process.env.NODE_ENV === 'development') { logger.debug(`Successfully processed report: ${config.name}`); };

    return { success: true };
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to process report ${config.name}');

    // Log failure
    await logReportGeneration(config, false, error.message);

    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get all enabled scheduled reports
 */
export async function getEnabledReports(): Promise<ReportConfig[]> {
  const supabase = getSupabaseAdmin();

  const { data: configs, error } = await supabase
    .from('report_configs')
    .select('*')
    .eq('enabled', true)
    .order('created_at', { ascending: true });

  if (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Failed to fetch report configs');
    return [];
  }

  return configs || [];
}

/**
 * Check if report should run based on frequency and last run time
 */
export function shouldRunReport(
  config: ReportConfig,
  lastRunAt?: Date
): boolean {
  if (!config.enabled) {
    return false;
  }

  if (!lastRunAt) {
    return true; // Never run before
  }

  const now = new Date();
  const hoursSinceLastRun = (now.getTime() - lastRunAt.getTime()) / (1000 * 60 * 60);

  switch (config.frequency) {
    case 'daily':
      return hoursSinceLastRun >= 24;
    case 'weekly':
      return hoursSinceLastRun >= 168; // 7 days
    case 'monthly':
      return hoursSinceLastRun >= 720; // 30 days (approximate)
    case 'quarterly':
      return hoursSinceLastRun >= 2160; // 90 days (approximate)
    default:
      return false;
  }
}

/**
 * Process all due scheduled reports
 */
export async function processAllScheduledReports(): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
  errors: Array<{ reportName: string; error: string }>;
}> {
  const configs = await getEnabledReports();

  const results = {
    processed: 0,
    succeeded: 0,
    failed: 0,
    errors: [] as Array<{ reportName: string; error: string }>,
  };

  const supabase = getSupabaseAdmin();

  for (const config of configs) {
    // Check last run time
    const { data: lastRun } = await supabase
      .from('report_history')
      .select('generated_at')
      .eq('report_config_id', config.id)
      .eq('status', 'success')
      .order('generated_at', { ascending: false })
      .limit(1)
      .single();

    const lastRunAt = lastRun ? new Date(lastRun.generated_at) : undefined;

    if (!shouldRunReport(config, lastRunAt)) {
      if (process.env.NODE_ENV === 'development') { logger.debug(`Skipping report ${config.name} - not due yet`); };
      continue;
    }

    results.processed++;

    const result = await processScheduledReport(config);

    if (result.success) {
      results.succeeded++;
    } else {
      results.failed++;
      results.errors.push({
        reportName: config.name,
        error: result.error || 'Unknown error',
      });
    }

    // Add delay between reports to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  return results;
}
