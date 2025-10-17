/**
 * Audit Logging Utility
 *
 * Provides functions for logging user actions and database changes
 * for compliance, security, and debugging purposes.
 */

import { createClient } from "@supabase/supabase-js";
import { logger } from '@/lib/logger';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabaseService = createClient(supabaseUrl, supabaseServiceKey);

export interface AuditLogEntry {
  actorId?: string;
  actorEmail?: string;
  actorName?: string;
  action: "INSERT" | "UPDATE" | "DELETE" | "LOGIN" | "LOGOUT" | "ACCESS" | "EXPORT" | "CUSTOM";
  entity: string;
  entityId?: string;
  before?: Record<string, any>;
  after?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

/**
 * Log an audit event
 */
export async function logAuditEvent(entry: AuditLogEntry): Promise<{ success: boolean; error?: string; id?: string }> {
  try {
    const { data, error } = await supabaseService
      .from("audit_log")
      .insert({
        actor_id: entry.actorId || null,
        actor_email: entry.actorEmail || null,
        actor_name: entry.actorName || null,
        action: entry.action,
        entity: entry.entity,
        entity_id: entry.entityId || null,
        before: entry.before || null,
        after: entry.after || null,
        ip_address: entry.ipAddress || null,
        user_agent: entry.userAgent || null,
        metadata: entry.metadata || null,
      })
      .select("id")
      .single();

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to log audit event');
      return { success: false, error: error.message };
    }

    return { success: true, id: data?.id };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Exception in logAuditEvent');
    return { success: false, error: String(error) };
  }
}

/**
 * Query audit logs with filters
 */
export async function queryAuditLogs(filters: {
  actorId?: string;
  entity?: string;
  entityId?: string;
  action?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}) {
  try {
    let query = supabaseService
      .from("audit_log_detailed")
      .select("*", { count: "exact" });

    if (filters.actorId) {
      query = query.eq("actor_id", filters.actorId);
    }

    if (filters.entity) {
      query = query.eq("entity", filters.entity);
    }

    if (filters.entityId) {
      query = query.eq("entity_id", filters.entityId);
    }

    if (filters.action) {
      query = query.eq("action", filters.action);
    }

    if (filters.startDate) {
      query = query.gte("timestamp", filters.startDate.toISOString());
    }

    if (filters.endDate) {
      query = query.lte("timestamp", filters.endDate.toISOString());
    }

    query = query
      .order("timestamp", { ascending: false })
      .range(filters.offset || 0, (filters.offset || 0) + (filters.limit || 50) - 1);

    const { data, error, count } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to query audit logs');
      return { success: false, error: error.message, data: [], count: 0 };
    }

    return { success: true, data: data || [], count: count || 0 };
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Exception in queryAuditLogs');
    return { success: false, error: String(error), data: [], count: 0 };
  }
}

/**
 * Get audit history for a specific entity
 */
export async function getEntityHistory(entity: string, entityId: string, limit = 50) {
  return queryAuditLogs({ entity, entityId, limit });
}

/**
 * Get recent activity for a user
 */
export async function getUserActivity(actorId: string, limit = 50) {
  return queryAuditLogs({ actorId, limit });
}

/**
 * Export audit logs to CSV
 */
export async function exportAuditLogs(filters: Parameters<typeof queryAuditLogs>[0]) {
  const result = await queryAuditLogs({ ...filters, limit: 10000 });

  if (!result.success || !result.data) {
    return { success: false, error: result.error };
  }

  // Convert to CSV
  const headers = [
    "Timestamp",
    "Actor Email",
    "Actor Name",
    "Action",
    "Entity",
    "Entity ID",
    "IP Address",
    "Changes"
  ];

  const rows = result.data.map((log: any) => {
    const changes = [];
    if (log.before) changes.push(`Before: ${JSON.stringify(log.before)}`);
    if (log.after) changes.push(`After: ${JSON.stringify(log.after)}`);

    return [
      log.timestamp,
      log.actor_email || log.user_email || "",
      log.actor_name || log.user_full_name || "",
      log.action,
      log.entity,
      log.entity_id || "",
      log.ip_address || "",
      changes.join(" | ")
    ];
  });

  const csv = [
    headers.join(","),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
  ].join("\n");

  return { success: true, csv };
}

/**
 * Helper to extract IP address from request
 */
export function getClientIP(request: Request): string | undefined {
  const forwarded = request.headers.get("x-forwarded-for");
  const real = request.headers.get("x-real-ip");

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  if (real) {
    return real;
  }

  return undefined;
}

/**
 * Helper to get user agent from request
 */
export function getUserAgent(request: Request): string | undefined {
  return request.headers.get("user-agent") || undefined;
}
