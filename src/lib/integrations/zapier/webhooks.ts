// =====================================================
// ZAPIER WEBHOOK SENDER
// Send events to Zapier subscriptions
// =====================================================

import { createClient } from '@/lib/supabase/server';
import type { ZapierTriggerEvent } from '../types';
import { ZAPIER_EVENTS } from '../config';
import crypto from 'crypto';
import { logger } from '@/lib/logger';

// Send event to Zapier
export async function sendZapierEvent(
  companyId: string,
  eventType: typeof ZAPIER_EVENTS[number],
  data: Record<string, any>
) {
  const supabase = await createClient();

  // Get active subscriptions for this event
  const { data: subscriptions } = await supabase
    .from('integration_zapier_subscriptions')
    .select('*')
    .eq('company_id', companyId)
    .eq('event_type', eventType)
    .eq('status', 'active');

  if (!subscriptions || subscriptions.length === 0) {
    return;
  }

  const event: ZapierTriggerEvent = {
    id: crypto.randomUUID(),
    type: eventType,
    occurred_at: new Date().toISOString(),
    data,
  };

  // Send to all subscriptions
  const promises = subscriptions.map(async (sub) => {
    try {
      // Apply filters if any
      if (sub.filters && Object.keys(sub.filters).length > 0) {
        const matches = Object.entries(sub.filters).every(
          ([key, value]) => data[key] === value
        );
        if (!matches) return;
      }

      const response = await fetch(sub.target_url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Zapier-Event': eventType,
        },
        body: JSON.stringify(event),
      });

      if (response.ok) {
        await supabase
          .from('integration_zapier_subscriptions')
          .update({
            last_triggered_at: new Date().toISOString(),
            total_deliveries: sub.total_deliveries + 1,
          })
          .eq('id', sub.id);
      } else {
        await supabase
          .from('integration_zapier_subscriptions')
          .update({
            failed_deliveries: sub.failed_deliveries + 1,
          })
          .eq('id', sub.id);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error sending to Zapier subscription ${sub.id}');
      await supabase
        .from('integration_zapier_subscriptions')
        .update({
          failed_deliveries: sub.failed_deliveries + 1,
        })
        .eq('id', sub.id);
    }
  });

  await Promise.allSettled(promises);
}

// Subscribe to Zapier hooks
export async function subscribeZapierHook(
  companyId: string,
  targetUrl: string,
  eventType: string,
  filters?: Record<string, any>
) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('integration_zapier_subscriptions')
    .insert({
      company_id: companyId,
      target_url: targetUrl,
      event_type: eventType,
      filters: filters || {},
      status: 'active',
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to subscribe: ${error.message}`);
  }

  return data;
}

// Unsubscribe from Zapier hooks
export async function unsubscribeZapierHook(subscriptionId: string) {
  const supabase = await createClient();

  await supabase
    .from('integration_zapier_subscriptions')
    .update({ status: 'inactive' })
    .eq('id', subscriptionId);
}

// Get subscription by hook URL
export async function getSubscription(targetUrl: string) {
  const supabase = await createClient();

  const { data } = await supabase
    .from('integration_zapier_subscriptions')
    .select('*')
    .eq('target_url', targetUrl)
    .single();

  return data;
}
