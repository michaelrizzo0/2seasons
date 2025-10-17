// src/lib/metrics/slo-monitor.ts
// SLO monitoring with violation detection, error budget tracking, and alerting

import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';
import { sendAlert } from './alerts';

// =====================================================
// TYPES
// =====================================================

export type SLOStatus = 'healthy' | 'warning' | 'breached' | 'critical';
export type ComparisonOperator = '<' | '>' | '<=' | '>=' | '=';

export interface SLODefinition {
  id: string;
  name: string;
  displayName: string;
  description?: string;
  category?: string;
  metricName: string;
  targetValue: number;
  comparisonOperator: ComparisonOperator;
  targetPercentage?: number;
  windowDuration: string; // PostgreSQL interval
  evaluationFrequency: string; // PostgreSQL interval
  errorBudgetPercentage?: number;
  alertOnBreach: boolean;
  alertThresholdPercentage?: number;
  fastBurnRate?: number;
  slowBurnRate?: number;
  active: boolean;
  priority: number;
  ownerEmail?: string;
  runbookUrl?: string;
  dashboardUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SLOViolation {
  id: string;
  sloId: string;
  detectedAt: string;
  resolvedAt?: string;
  durationSeconds?: number;
  actualValue: number;
  targetValue: number;
  deviationPercentage?: number;
  errorBudgetConsumed?: number;
  errorBudgetRemaining?: number;
  burnRate?: number;
  severity: 'info' | 'warning' | 'critical' | 'emergency';
  status: SLOStatus;
  alertSent: boolean;
  alertSentAt?: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  context?: Record<string, any>;
  incidentUrl?: string;
  rootCause?: string;
  resolutionNotes?: string;
}

export interface ErrorBudget {
  errorBudgetPercentage: number;
  errorBudgetConsumed: number;
  errorBudgetRemaining: number;
  burnRate: number;
  timeToExhaustion?: string; // PostgreSQL interval
}

export interface SLOCompliance {
  compliancePercentage: number;
  totalMeasurements: number;
  successfulMeasurements: number;
  failedMeasurements: number;
}

export interface SLOStatusSummary {
  id: string;
  name: string;
  displayName: string;
  category?: string;
  targetValue: number;
  targetPercentage?: number;
  errorBudgetPercentage?: number;
  currentStatus: SLOStatus;
  errorBudgetRemaining?: number;
  activeViolations: number;
  violationsLast30d: number;
  lastViolationAt?: string;
  lastUpdated: string;
}

// =====================================================
// SLO MONITOR CLASS
// =====================================================

export class SLOMonitor {
  /**
   * Get all active SLO definitions
   */
  async getSLODefinitions(category?: string): Promise<SLODefinition[]> {
    const supabase = getSupabaseAdmin();

    let query = supabase
      .from('slo_definitions')
      .select('*')
      .eq('active', true)
      .order('priority', { ascending: true });

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query;

    if (error) {
      logger.error({ error }, 'Failed to fetch SLO definitions');
      throw error;
    }

    return data || [];
  }

  /**
   * Get a specific SLO definition
   */
  async getSLODefinition(sloId: string): Promise<SLODefinition | null> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('slo_definitions')
      .select('*')
      .eq('id', sloId)
      .single();

    if (error) {
      logger.error({ error, sloId }, 'Failed to fetch SLO definition');
      return null;
    }

    return data;
  }

  /**
   * Calculate SLO compliance for a specific time range
   */
  async calculateCompliance(
    sloId: string,
    startTime?: Date,
    endTime?: Date
  ): Promise<SLOCompliance> {
    const supabase = getSupabaseAdmin();

    const start = startTime || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
    const end = endTime || new Date();

    const { data, error } = await supabase.rpc('calculate_slo_compliance', {
      p_slo_id: sloId,
      p_start_time: start.toISOString(),
      p_end_time: end.toISOString(),
    });

    if (error) {
      logger.error({ error, sloId }, 'Failed to calculate SLO compliance');
      throw error;
    }

    return data[0] || {
      compliancePercentage: 0,
      totalMeasurements: 0,
      successfulMeasurements: 0,
      failedMeasurements: 0,
    };
  }

  /**
   * Calculate error budget for an SLO
   */
  async calculateErrorBudget(sloId: string, windowStart?: Date): Promise<ErrorBudget> {
    const supabase = getSupabaseAdmin();

    const start = windowStart || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago

    const { data, error } = await supabase.rpc('calculate_error_budget', {
      p_slo_id: sloId,
      p_window_start: start.toISOString(),
    });

    if (error) {
      logger.error({ error, sloId }, 'Failed to calculate error budget');
      throw error;
    }

    return data[0] || {
      errorBudgetPercentage: 0,
      errorBudgetConsumed: 0,
      errorBudgetRemaining: 0,
      burnRate: 0,
    };
  }

  /**
   * Check all SLOs for violations
   */
  async checkViolations(): Promise<Array<{
    sloId: string;
    sloName: string;
    isViolated: boolean;
    actualValue: number;
    targetValue: number;
    errorBudgetConsumed: number;
  }>> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.rpc('check_slo_violations');

    if (error) {
      logger.error({ error }, 'Failed to check SLO violations');
      throw error;
    }

    return data || [];
  }

  /**
   * Detect and record violations, send alerts
   */
  async detectAndRecordViolations(): Promise<void> {
    try {
      const violations = await this.checkViolations();

      for (const violation of violations) {
        if (violation.isViolated) {
          await this.recordViolation(violation);
        }
      }
    } catch (error) {
      logger.error({ error }, 'Failed to detect and record violations');
    }
  }

  /**
   * Record a new SLO violation
   */
  private async recordViolation(violation: {
    sloId: string;
    sloName: string;
    actualValue: number;
    targetValue: number;
    errorBudgetConsumed: number;
  }): Promise<void> {
    const supabase = getSupabaseAdmin();

    // Check if there's already an active violation for this SLO
    const { data: existingViolations } = await supabase
      .from('slo_violations')
      .select('id')
      .eq('slo_id', violation.sloId)
      .is('resolved_at', null)
      .order('detected_at', { ascending: false })
      .limit(1);

    // If there's already an active violation, update it instead of creating a new one
    if (existingViolations && existingViolations.length > 0) {
      const { error: updateError } = await supabase
        .from('slo_violations')
        .update({
          actual_value: violation.actualValue,
          error_budget_consumed: violation.errorBudgetConsumed,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingViolations[0].id);

      if (updateError) {
        logger.error({ error: updateError }, 'Failed to update existing violation');
      }
      return;
    }

    // Get SLO definition for severity calculation
    const slo = await this.getSLODefinition(violation.sloId);
    if (!slo) return;

    // Calculate severity based on error budget consumed
    const severity = this.calculateSeverity(
      violation.errorBudgetConsumed,
      slo.alertThresholdPercentage || 80
    );

    // Calculate deviation percentage
    const deviationPercentage =
      Math.abs((violation.actualValue - violation.targetValue) / violation.targetValue) * 100;

    // Calculate burn rate
    const errorBudget = await this.calculateErrorBudget(violation.sloId);

    // Create new violation record
    const { data: newViolation, error: insertError } = await supabase
      .from('slo_violations')
      .insert({
        slo_id: violation.sloId,
        actual_value: violation.actualValue,
        target_value: violation.targetValue,
        deviation_percentage: deviationPercentage,
        error_budget_consumed: violation.errorBudgetConsumed,
        error_budget_remaining: errorBudget.errorBudgetRemaining,
        burn_rate: errorBudget.burnRate,
        severity,
        status: this.calculateStatus(severity, errorBudget.burnRate, slo.fastBurnRate),
        alert_sent: false,
        acknowledged: false,
        context: {
          slo_name: violation.sloName,
          detected_by: 'slo-monitor',
        },
      })
      .select()
      .single();

    if (insertError) {
      logger.error({ error: insertError }, 'Failed to record violation');
      return;
    }

    // Send alert if configured
    if (slo.alertOnBreach && newViolation) {
      await this.sendViolationAlert(slo, newViolation, errorBudget);
    }
  }

  /**
   * Calculate severity based on error budget consumption
   */
  private calculateSeverity(
    errorBudgetConsumed: number,
    alertThreshold: number
  ): 'info' | 'warning' | 'critical' | 'emergency' {
    if (errorBudgetConsumed >= 100) return 'emergency';
    if (errorBudgetConsumed >= alertThreshold) return 'critical';
    if (errorBudgetConsumed >= alertThreshold * 0.8) return 'warning';
    return 'info';
  }

  /**
   * Calculate SLO status
   */
  private calculateStatus(
    severity: string,
    burnRate: number,
    fastBurnRate?: number
  ): SLOStatus {
    if (severity === 'emergency') return 'critical';
    if (severity === 'critical') return 'breached';
    if (fastBurnRate && burnRate >= fastBurnRate) return 'warning';
    return 'healthy';
  }

  /**
   * Send alert for SLO violation
   */
  private async sendViolationAlert(
    slo: SLODefinition,
    violation: any,
    errorBudget: ErrorBudget
  ): Promise<void> {
    try {
      const message = `
🚨 SLO Violation Detected: ${slo.displayName}

**Status:** ${violation.status}
**Severity:** ${violation.severity}

**Details:**
- Actual Value: ${violation.actual_value.toFixed(2)}
- Target Value: ${violation.target_value.toFixed(2)}
- Deviation: ${violation.deviation_percentage?.toFixed(2)}%

**Error Budget:**
- Consumed: ${errorBudget.errorBudgetConsumed.toFixed(2)}%
- Remaining: ${errorBudget.errorBudgetRemaining.toFixed(2)}%
- Burn Rate: ${errorBudget.burnRate.toFixed(2)}x
${errorBudget.timeToExhaustion ? `- Time to Exhaustion: ${errorBudget.timeToExhaustion}` : ''}

**Action Required:**
${slo.runbookUrl ? `📖 Runbook: ${slo.runbookUrl}` : ''}
${slo.dashboardUrl ? `📊 Dashboard: ${slo.dashboardUrl}` : ''}
      `.trim();

      await sendAlert({
        severity: violation.severity,
        title: `SLO Violation: ${slo.displayName}`,
        message,
        sloId: slo.id,
        violationId: violation.id,
        recipients: slo.ownerEmail ? [slo.ownerEmail] : [],
      });

      // Mark alert as sent
      const supabase = getSupabaseAdmin();
      await supabase
        .from('slo_violations')
        .update({
          alert_sent: true,
          alert_sent_at: new Date().toISOString(),
        })
        .eq('id', violation.id);
    } catch (error) {
      logger.error({ error, sloId: slo.id }, 'Failed to send violation alert');
    }
  }

  /**
   * Get SLO status summary for all SLOs
   */
  async getSLOStatusSummary(): Promise<SLOStatusSummary[]> {
    const supabase = getSupabaseAdmin();

    // Refresh materialized view first
    await supabase.rpc('refresh_metrics_views');

    const { data, error } = await supabase
      .from('slo_status_summary')
      .select('*')
      .order('current_status', { ascending: false }); // Show critical first

    if (error) {
      logger.error({ error }, 'Failed to fetch SLO status summary');
      throw error;
    }

    return data || [];
  }

  /**
   * Get active violations for an SLO
   */
  async getActiveViolations(sloId: string): Promise<SLOViolation[]> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('slo_violations')
      .select('*')
      .eq('slo_id', sloId)
      .is('resolved_at', null)
      .order('detected_at', { ascending: false });

    if (error) {
      logger.error({ error, sloId }, 'Failed to fetch active violations');
      throw error;
    }

    return data || [];
  }

  /**
   * Get violation history for an SLO
   */
  async getViolationHistory(
    sloId: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<SLOViolation[]> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('slo_violations')
      .select('*')
      .eq('slo_id', sloId)
      .order('detected_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      logger.error({ error, sloId }, 'Failed to fetch violation history');
      throw error;
    }

    return data || [];
  }

  /**
   * Resolve an SLO violation
   */
  async resolveViolation(
    violationId: string,
    userId?: string,
    resolutionNotes?: string
  ): Promise<void> {
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('slo_violations')
      .update({
        resolved_at: new Date().toISOString(),
        acknowledged: true,
        acknowledged_at: new Date().toISOString(),
        acknowledged_by: userId,
        resolution_notes: resolutionNotes,
      })
      .eq('id', violationId);

    if (error) {
      logger.error({ error, violationId }, 'Failed to resolve violation');
      throw error;
    }
  }

  /**
   * Acknowledge a violation without resolving
   */
  async acknowledgeViolation(violationId: string, userId?: string): Promise<void> {
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('slo_violations')
      .update({
        acknowledged: true,
        acknowledged_at: new Date().toISOString(),
        acknowledged_by: userId,
      })
      .eq('id', violationId);

    if (error) {
      logger.error({ error, violationId }, 'Failed to acknowledge violation');
      throw error;
    }
  }

  /**
   * Create a new SLO definition
   */
  async createSLO(slo: Omit<SLODefinition, 'id' | 'createdAt' | 'updatedAt'>): Promise<SLODefinition> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('slo_definitions')
      .insert({
        name: slo.name,
        display_name: slo.displayName,
        description: slo.description,
        category: slo.category,
        metric_name: slo.metricName,
        target_value: slo.targetValue,
        comparison_operator: slo.comparisonOperator,
        target_percentage: slo.targetPercentage,
        window_duration: slo.windowDuration,
        evaluation_frequency: slo.evaluationFrequency,
        error_budget_percentage: slo.errorBudgetPercentage,
        alert_on_breach: slo.alertOnBreach,
        alert_threshold_percentage: slo.alertThresholdPercentage,
        fast_burn_rate: slo.fastBurnRate,
        slow_burn_rate: slo.slowBurnRate,
        active: slo.active,
        priority: slo.priority,
        owner_email: slo.ownerEmail,
        runbook_url: slo.runbookUrl,
        dashboard_url: slo.dashboardUrl,
      })
      .select()
      .single();

    if (error) {
      logger.error({ error }, 'Failed to create SLO');
      throw error;
    }

    return data;
  }

  /**
   * Update an SLO definition
   */
  async updateSLO(sloId: string, updates: Partial<SLODefinition>): Promise<SLODefinition> {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('slo_definitions')
      .update(updates)
      .eq('id', sloId)
      .select()
      .single();

    if (error) {
      logger.error({ error, sloId }, 'Failed to update SLO');
      throw error;
    }

    return data;
  }

  /**
   * Delete an SLO definition (soft delete by setting active = false)
   */
  async deleteSLO(sloId: string): Promise<void> {
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('slo_definitions')
      .update({ active: false })
      .eq('id', sloId);

    if (error) {
      logger.error({ error, sloId }, 'Failed to delete SLO');
      throw error;
    }
  }
}

// =====================================================
// SINGLETON INSTANCE
// =====================================================

let monitorInstance: SLOMonitor | null = null;

export function getSLOMonitor(): SLOMonitor {
  if (!monitorInstance) {
    monitorInstance = new SLOMonitor();
  }
  return monitorInstance;
}

// =====================================================
// EXPORTS
// =====================================================

export default getSLOMonitor;
