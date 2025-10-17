// src/lib/metrics/alerts.ts
// Alert configuration and delivery for metrics violations

import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

// =====================================================
// TYPES
// =====================================================

export type AlertSeverity = 'info' | 'warning' | 'critical' | 'emergency';
export type AlertChannel = 'email' | 'slack' | 'sms' | 'webhook';

export interface AlertConfig {
  name: string;
  displayName: string;
  description?: string;
  metricName: string;
  conditionOperator: '<' | '>' | '<=' | '>=' | '=';
  thresholdValue: number;
  evaluationWindow: string; // PostgreSQL interval
  consecutiveBreaches: number;
  severity: AlertSeverity;
  priority: number;
  channels: AlertChannel[];
  emailRecipients?: string[];
  slackWebhookUrl?: string;
  webhookUrl?: string;
  cooldownDuration: string; // PostgreSQL interval
  enabled: boolean;
  runbookUrl?: string;
}

export interface Alert {
  severity: AlertSeverity;
  title: string;
  message: string;
  sloId?: string;
  violationId?: string;
  metricName?: string;
  metricValue?: number;
  thresholdValue?: number;
  recipients?: string[];
  channels?: AlertChannel[];
  metadata?: Record<string, any>;
}

export interface AlertHistory {
  id: string;
  alertRuleId?: string;
  sloViolationId?: string;
  alertName: string;
  severity: AlertSeverity;
  message: string;
  metricValue?: number;
  thresholdValue?: number;
  channel: AlertChannel;
  recipient: string;
  sentAt: string;
  delivered: boolean;
  deliveryConfirmedAt?: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  errorMessage?: string;
  retryCount: number;
}

// =====================================================
// ALERT MANAGER CLASS
// =====================================================

export class AlertManager {
  /**
   * Send alert through configured channels
   */
  async sendAlert(alert: Alert): Promise<void> {
    const channels = alert.channels || this.getDefaultChannels(alert.severity);

    // Send to all channels in parallel
    const promises = channels.map((channel) => {
      switch (channel) {
        case 'email':
          return this.sendEmailAlert(alert);
        case 'slack':
          return this.sendSlackAlert(alert);
        case 'sms':
          return this.sendSMSAlert(alert);
        case 'webhook':
          return this.sendWebhookAlert(alert);
        default:
          logger.warn({ channel }, 'Unknown alert channel');
          return Promise.resolve();
      }
    });

    await Promise.allSettled(promises);
  }

  /**
   * Get default channels based on severity
   */
  private getDefaultChannels(severity: AlertSeverity): AlertChannel[] {
    switch (severity) {
      case 'emergency':
        return ['email', 'slack', 'sms'];
      case 'critical':
        return ['email', 'slack'];
      case 'warning':
        return ['email', 'slack'];
      case 'info':
        return ['email'];
      default:
        return ['email'];
    }
  }

  /**
   * Send email alert
   */
  private async sendEmailAlert(alert: Alert): Promise<void> {
    try {
      const recipients = alert.recipients || [process.env.ALERT_EMAIL || 'ops@2seasons.com'];

      // Use Resend or your email service
      const emailBody = this.formatEmailBody(alert);

      // Placeholder - integrate with your email service
      logger.info({
        recipients,
        subject: `[${alert.severity.toUpperCase()}] ${alert.title}`,
        body: emailBody,
      }, 'Sending email alert');

      // Record alert history
      await this.recordAlertHistory({
        alertName: alert.title,
        severity: alert.severity,
        message: alert.message,
        metricValue: alert.metricValue,
        thresholdValue: alert.thresholdValue,
        channel: 'email',
        recipient: recipients.join(', '),
        sloViolationId: alert.violationId,
      });

      // TODO: Actual email sending implementation
      // const resend = new Resend(process.env.RESEND_API_KEY);
      // await resend.emails.send({
      //   from: 'alerts@2seasons.com',
      //   to: recipients,
      //   subject: `[${alert.severity.toUpperCase()}] ${alert.title}`,
      //   html: emailBody,
      // });
    } catch (error) {
      logger.error({ error, alert }, 'Failed to send email alert');
      throw error;
    }
  }

  /**
   * Format email body
   */
  private formatEmailBody(alert: Alert): string {
    const severityEmoji = {
      emergency: '🚨',
      critical: '🔴',
      warning: '⚠️',
      info: 'ℹ️',
    };

    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .header { background-color: ${this.getSeverityColor(alert.severity)}; color: white; padding: 20px; }
    .content { padding: 20px; }
    .metric-value { font-size: 24px; font-weight: bold; color: ${this.getSeverityColor(alert.severity)}; }
    .footer { background-color: #f5f5f5; padding: 15px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${severityEmoji[alert.severity]} ${alert.title}</h1>
  </div>
  <div class="content">
    <p><strong>Severity:</strong> ${alert.severity.toUpperCase()}</p>
    <p><strong>Time:</strong> ${new Date().toISOString()}</p>
    ${alert.metricName ? `<p><strong>Metric:</strong> ${alert.metricName}</p>` : ''}
    ${alert.metricValue !== undefined ? `<p><strong>Current Value:</strong> <span class="metric-value">${alert.metricValue.toFixed(2)}</span></p>` : ''}
    ${alert.thresholdValue !== undefined ? `<p><strong>Threshold:</strong> ${alert.thresholdValue.toFixed(2)}</p>` : ''}
    <hr>
    <div>${alert.message.replace(/\n/g, '<br>')}</div>
  </div>
  <div class="footer">
    <p><small>This is an automated alert from 2Seasons HVAC Monitoring System</small></p>
  </div>
</body>
</html>
    `.trim();
  }

  /**
   * Get severity color
   */
  private getSeverityColor(severity: AlertSeverity): string {
    switch (severity) {
      case 'emergency':
        return '#dc2626';
      case 'critical':
        return '#ea580c';
      case 'warning':
        return '#ca8a04';
      case 'info':
        return '#2563eb';
      default:
        return '#6b7280';
    }
  }

  /**
   * Send Slack alert
   */
  private async sendSlackAlert(alert: Alert): Promise<void> {
    try {
      const webhookUrl = process.env.SLACK_WEBHOOK_URL;
      if (!webhookUrl) {
        logger.warn('Slack webhook URL not configured');
        return;
      }

      const severityEmoji = {
        emergency: ':rotating_light:',
        critical: ':red_circle:',
        warning: ':warning:',
        info: ':information_source:',
      };

      const payload = {
        text: `${severityEmoji[alert.severity]} *${alert.title}*`,
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: `${severityEmoji[alert.severity]} ${alert.title}`,
            },
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*Severity:*\n${alert.severity.toUpperCase()}`,
              },
              {
                type: 'mrkdwn',
                text: `*Time:*\n${new Date().toISOString()}`,
              },
            ],
          },
          ...(alert.metricName
            ? [
                {
                  type: 'section',
                  fields: [
                    {
                      type: 'mrkdwn',
                      text: `*Metric:*\n${alert.metricName}`,
                    },
                    {
                      type: 'mrkdwn',
                      text: `*Value:*\n${alert.metricValue?.toFixed(2) || 'N/A'}`,
                    },
                  ],
                },
              ]
            : []),
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: alert.message,
            },
          },
          {
            type: 'divider',
          },
        ],
      };

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Slack webhook returned ${response.status}`);
      }

      // Record alert history
      await this.recordAlertHistory({
        alertName: alert.title,
        severity: alert.severity,
        message: alert.message,
        metricValue: alert.metricValue,
        thresholdValue: alert.thresholdValue,
        channel: 'slack',
        recipient: 'slack-channel',
        sloViolationId: alert.violationId,
      });

      logger.info({ alert: alert.title }, 'Slack alert sent successfully');
    } catch (error) {
      logger.error({ error, alert }, 'Failed to send Slack alert');
      throw error;
    }
  }

  /**
   * Send SMS alert (via Twilio)
   */
  private async sendSMSAlert(alert: Alert): Promise<void> {
    try {
      const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID;
      const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
      const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

      if (!twilioAccountSid || !twilioAuthToken || !twilioPhoneNumber) {
        logger.warn('Twilio credentials not configured');
        return;
      }

      const recipients = alert.recipients || [process.env.ALERT_PHONE || ''];
      const message = `[${alert.severity.toUpperCase()}] ${alert.title}: ${alert.message.substring(0, 140)}`;

      // Placeholder - integrate with Twilio
      logger.info({
        recipients,
        message,
      }, 'Sending SMS alert');

      // Record alert history
      await this.recordAlertHistory({
        alertName: alert.title,
        severity: alert.severity,
        message: alert.message,
        metricValue: alert.metricValue,
        thresholdValue: alert.thresholdValue,
        channel: 'sms',
        recipient: recipients.join(', '),
        sloViolationId: alert.violationId,
      });

      // TODO: Actual SMS sending implementation
      // const twilio = require('twilio');
      // const client = twilio(twilioAccountSid, twilioAuthToken);
      // for (const recipient of recipients) {
      //   await client.messages.create({
      //     body: message,
      //     from: twilioPhoneNumber,
      //     to: recipient,
      //   });
      // }
    } catch (error) {
      logger.error({ error, alert }, 'Failed to send SMS alert');
      throw error;
    }
  }

  /**
   * Send webhook alert
   */
  private async sendWebhookAlert(alert: Alert): Promise<void> {
    try {
      const webhookUrl = process.env.ALERT_WEBHOOK_URL;
      if (!webhookUrl) {
        logger.warn('Alert webhook URL not configured');
        return;
      }

      const payload = {
        timestamp: new Date().toISOString(),
        severity: alert.severity,
        title: alert.title,
        message: alert.message,
        metricName: alert.metricName,
        metricValue: alert.metricValue,
        thresholdValue: alert.thresholdValue,
        sloId: alert.sloId,
        violationId: alert.violationId,
        metadata: alert.metadata,
      };

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Webhook returned ${response.status}`);
      }

      // Record alert history
      await this.recordAlertHistory({
        alertName: alert.title,
        severity: alert.severity,
        message: alert.message,
        metricValue: alert.metricValue,
        thresholdValue: alert.thresholdValue,
        channel: 'webhook',
        recipient: webhookUrl,
        sloViolationId: alert.violationId,
      });

      logger.info({ alert: alert.title }, 'Webhook alert sent successfully');
    } catch (error) {
      logger.error({ error, alert }, 'Failed to send webhook alert');
      throw error;
    }
  }

  /**
   * Record alert in history
   */
  private async recordAlertHistory(history: {
    alertRuleId?: string;
    sloViolationId?: string;
    alertName: string;
    severity: AlertSeverity;
    message: string;
    metricValue?: number;
    thresholdValue?: number;
    channel: AlertChannel;
    recipient: string;
    errorMessage?: string;
  }): Promise<void> {
    try {
      const supabase = getSupabaseAdmin();

      await supabase.from('alert_history').insert({
        alert_rule_id: history.alertRuleId,
        slo_violation_id: history.sloViolationId,
        alert_name: history.alertName,
        severity: history.severity,
        message: history.message,
        metric_value: history.metricValue,
        threshold_value: history.thresholdValue,
        channel: history.channel,
        recipient: history.recipient,
        sent_at: new Date().toISOString(),
        delivered: !history.errorMessage,
        error_message: history.errorMessage,
        retry_count: 0,
      });
    } catch (error) {
      logger.error({ error, history }, 'Failed to record alert history');
    }
  }

  /**
   * Check if alert should be throttled
   */
  async shouldThrottle(alertName: string, cooldownDuration: string): Promise<boolean> {
    const supabase = getSupabaseAdmin();

    // Parse cooldown duration (e.g., "15 minutes")
    const durationMatch = cooldownDuration.match(/(\d+)\s*(minute|hour|day)s?/i);
    if (!durationMatch) {
      return false;
    }

    const [, amount, unit] = durationMatch;
    const cooldownMs = parseInt(amount) * (unit === 'hour' ? 3600000 : unit === 'day' ? 86400000 : 60000);

    const { data } = await supabase
      .from('alert_history')
      .select('sent_at')
      .eq('alert_name', alertName)
      .order('sent_at', { ascending: false })
      .limit(1);

    if (!data || data.length === 0) {
      return false;
    }

    const lastSentAt = new Date(data[0].sent_at);
    const now = new Date();

    return now.getTime() - lastSentAt.getTime() < cooldownMs;
  }

  /**
   * Get alert history
   */
  async getAlertHistory(
    filters?: {
      severity?: AlertSeverity;
      channel?: AlertChannel;
      startDate?: Date;
      endDate?: Date;
      unacknowledged?: boolean;
    },
    limit: number = 100,
    offset: number = 0
  ): Promise<AlertHistory[]> {
    const supabase = getSupabaseAdmin();

    let query = supabase
      .from('alert_history')
      .select('*')
      .order('sent_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (filters?.severity) {
      query = query.eq('severity', filters.severity);
    }

    if (filters?.channel) {
      query = query.eq('channel', filters.channel);
    }

    if (filters?.startDate) {
      query = query.gte('sent_at', filters.startDate.toISOString());
    }

    if (filters?.endDate) {
      query = query.lte('sent_at', filters.endDate.toISOString());
    }

    if (filters?.unacknowledged) {
      query = query.eq('acknowledged', false);
    }

    const { data, error } = await query;

    if (error) {
      logger.error({ error }, 'Failed to fetch alert history');
      throw error;
    }

    return data || [];
  }

  /**
   * Acknowledge alert
   */
  async acknowledgeAlert(alertId: string, userId?: string): Promise<void> {
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('alert_history')
      .update({
        acknowledged: true,
        acknowledged_at: new Date().toISOString(),
        acknowledged_by: userId,
      })
      .eq('id', alertId);

    if (error) {
      logger.error({ error, alertId }, 'Failed to acknowledge alert');
      throw error;
    }
  }

  /**
   * Resolve alert
   */
  async resolveAlert(alertId: string): Promise<void> {
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('alert_history')
      .update({
        resolved_at: new Date().toISOString(),
      })
      .eq('id', alertId);

    if (error) {
      logger.error({ error, alertId }, 'Failed to resolve alert');
      throw error;
    }
  }
}

// =====================================================
// SINGLETON INSTANCE
// =====================================================

let alertManagerInstance: AlertManager | null = null;

export function getAlertManager(): AlertManager {
  if (!alertManagerInstance) {
    alertManagerInstance = new AlertManager();
  }
  return alertManagerInstance;
}

// =====================================================
// CONVENIENCE FUNCTION
// =====================================================

/**
 * Send an alert
 */
export async function sendAlert(alert: Alert): Promise<void> {
  return getAlertManager().sendAlert(alert);
}

// =====================================================
// EXPORTS
// =====================================================

export default getAlertManager;
