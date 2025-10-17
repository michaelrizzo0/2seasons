// =====================================================
// SLACK NOTIFICATION TEMPLATES
// Pre-built notification templates for various events
// =====================================================

import type { SlackNotification, SlackNotificationType } from '../types';
import { sendSlackNotification } from './client';

// Format currency
const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

// Emergency service notification
export async function notifyEmergencyService(
  companyId: string,
  channel: string,
  data: {
    customer_name: string;
    issue: string;
    address: string;
    phone: string;
  }
) {
  const message: SlackNotification = {
    channel,
    text: `🚨 EMERGENCY SERVICE REQUEST`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: '🚨 EMERGENCY SERVICE REQUEST',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Customer:*\n${data.customer_name}`,
          },
          {
            type: 'mrkdwn',
            text: `*Phone:*\n${data.phone}`,
          },
          {
            type: 'mrkdwn',
            text: `*Issue:*\n${data.issue}`,
          },
          {
            type: 'mrkdwn',
            text: `*Address:*\n${data.address}`,
          },
        ],
      },
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `⏰ ${new Date().toLocaleString()}`,
          },
        ],
      },
    ],
  };

  await sendSlackNotification(companyId, message);
}

// High priority booking
export async function notifyHighPriorityBooking(
  companyId: string,
  channel: string,
  data: {
    booking_id: string;
    customer_name: string;
    service: string;
    scheduled_time: string;
    value: number;
  }
) {
  const message: SlackNotification = {
    channel,
    text: `⚡ High-Priority Booking`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: '⚡ High-Priority Booking',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Customer:*\n${data.customer_name}`,
          },
          {
            type: 'mrkdwn',
            text: `*Service:*\n${data.service}`,
          },
          {
            type: 'mrkdwn',
            text: `*Scheduled:*\n${new Date(data.scheduled_time).toLocaleString()}`,
          },
          {
            type: 'mrkdwn',
            text: `*Value:*\n${formatCurrency(data.value)}`,
          },
        ],
      },
    ],
  };

  await sendSlackNotification(companyId, message);
}

// Negative review alert
export async function notifyNegativeReview(
  companyId: string,
  channel: string,
  data: {
    customer_name: string;
    rating: number;
    comment: string;
    booking_id: string;
  }
) {
  const message: SlackNotification = {
    channel,
    text: `⚠️ Negative Review Alert`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: '⚠️ Negative Review Alert',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Customer:*\n${data.customer_name}`,
          },
          {
            type: 'mrkdwn',
            text: `*Rating:*\n${'⭐'.repeat(data.rating)}`,
          },
        ],
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Comment:*\n${data.comment}`,
        },
      },
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `Booking ID: ${data.booking_id}`,
          },
        ],
      },
    ],
  };

  await sendSlackNotification(companyId, message);
}

// Payment failed
export async function notifyPaymentFailed(
  companyId: string,
  channel: string,
  data: {
    customer_name: string;
    invoice_number: string;
    amount: number;
    reason: string;
  }
) {
  const message: SlackNotification = {
    channel,
    text: `💳 Payment Failed`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: '💳 Payment Failed',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Customer:*\n${data.customer_name}`,
          },
          {
            type: 'mrkdwn',
            text: `*Invoice:*\n${data.invoice_number}`,
          },
          {
            type: 'mrkdwn',
            text: `*Amount:*\n${formatCurrency(data.amount)}`,
          },
          {
            type: 'mrkdwn',
            text: `*Reason:*\n${data.reason}`,
          },
        ],
      },
    ],
  };

  await sendSlackNotification(companyId, message);
}

// SLO violation
export async function notifySLOViolation(
  companyId: string,
  channel: string,
  data: {
    metric: string;
    threshold: number;
    actual: number;
    impact: string;
  }
) {
  const message: SlackNotification = {
    channel,
    text: `📊 SLO Violation`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: '📊 SLO Violation',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Metric:*\n${data.metric}`,
          },
          {
            type: 'mrkdwn',
            text: `*Threshold:*\n${data.threshold}`,
          },
          {
            type: 'mrkdwn',
            text: `*Actual:*\n${data.actual}`,
          },
          {
            type: 'mrkdwn',
            text: `*Impact:*\n${data.impact}`,
          },
        ],
      },
    ],
  };

  await sendSlackNotification(companyId, message);
}

// System alert
export async function notifySystemAlert(
  companyId: string,
  channel: string,
  data: {
    severity: 'info' | 'warning' | 'error' | 'critical';
    title: string;
    message: string;
  }
) {
  const icon = {
    info: 'ℹ️',
    warning: '⚠️',
    error: '❌',
    critical: '🔥',
  }[data.severity];

  const message: SlackNotification = {
    channel,
    text: `${icon} System Alert: ${data.title}`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: `${icon} ${data.title}`,
        },
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: data.message,
        },
      },
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `Severity: *${data.severity.toUpperCase()}* | ${new Date().toLocaleString()}`,
          },
        ],
      },
    ],
  };

  await sendSlackNotification(companyId, message);
}
