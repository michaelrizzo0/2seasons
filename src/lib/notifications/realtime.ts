/**
 * Real-time Notification System
 * Uses Supabase Realtime for live notifications
 */

import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

export type NotificationType =
  | 'appointment_confirmed'
  | 'appointment_reminder'
  | 'appointment_rescheduled'
  | 'appointment_cancelled'
  | 'technician_assigned'
  | 'technician_en_route'
  | 'service_started'
  | 'service_completed'
  | 'invoice_ready'
  | 'payment_received'
  | 'message_received'
  | 'review_request'
  | 'emergency_alert'
  | 'system_update';

export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Notification {
  id?: string;
  user_id: string;
  user_type: 'customer' | 'employee';
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  read: boolean;
  action_url?: string;
  action_label?: string;
  metadata?: Record<string, any>;
  created_at?: Date;
  read_at?: Date;
}

/**
 * Create a new notification
 */
export async function createNotification(
  notification: Omit<Notification, 'id' | 'created_at' | 'read_at'>
): Promise<Notification | null> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: notification.user_id,
        user_type: notification.user_type,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        priority: notification.priority,
        read: notification.read,
        action_url: notification.action_url,
        action_label: notification.action_label,
        metadata: notification.metadata,
      })
      .select()
      .single();

    if (error) {
      logger.error(`Failed to create notification: ${error.message}`);
      return null;
    }

    logger.info(`Notification created for user ${notification.user_id}`);
    return data;
  } catch (error) {
    logger.error(`Error creating notification: ${error}`);
    return null;
  }
}

/**
 * Get notifications for a user
 */
export async function getUserNotifications(
  userId: string,
  userType: 'customer' | 'employee',
  options?: {
    limit?: number;
    unreadOnly?: boolean;
    types?: NotificationType[];
  }
): Promise<Notification[]> {
  try {
    const supabase = await createClient();

    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .eq('user_type', userType)
      .order('created_at', { ascending: false });

    if (options?.unreadOnly) {
      query = query.eq('read', false);
    }

    if (options?.types && options.types.length > 0) {
      query = query.in('type', options.types);
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) {
      logger.error(`Failed to fetch notifications: ${error.message}`);
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error(`Error fetching notifications: ${error}`);
    return [];
  }
}

/**
 * Mark notification as read
 */
export async function markNotificationRead(notificationId: string): Promise<boolean> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('notifications')
      .update({ read: true, read_at: new Date().toISOString() })
      .eq('id', notificationId);

    if (error) {
      logger.error(`Failed to mark notification as read: ${error.message}`);
      return false;
    }

    return true;
  } catch (error) {
    logger.error(`Error marking notification as read: ${error}`);
    return false;
  }
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllNotificationsRead(
  userId: string,
  userType: 'customer' | 'employee'
): Promise<boolean> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('notifications')
      .update({ read: true, read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('user_type', userType)
      .eq('read', false);

    if (error) {
      logger.error(`Failed to mark all notifications as read: ${error.message}`);
      return false;
    }

    return true;
  } catch (error) {
    logger.error(`Error marking all notifications as read: ${error}`);
    return false;
  }
}

/**
 * Delete notification
 */
export async function deleteNotification(notificationId: string): Promise<boolean> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId);

    if (error) {
      logger.error(`Failed to delete notification: ${error.message}`);
      return false;
    }

    return true;
  } catch (error) {
    logger.error(`Error deleting notification: ${error}`);
    return false;
  }
}

/**
 * Get unread notification count
 */
export async function getUnreadCount(
  userId: string,
  userType: 'customer' | 'employee'
): Promise<number> {
  try {
    const supabase = await createClient();

    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('user_type', userType)
      .eq('read', false);

    if (error) {
      logger.error(`Failed to get unread count: ${error.message}`);
      return 0;
    }

    return count || 0;
  } catch (error) {
    logger.error(`Error getting unread count: ${error}`);
    return 0;
  }
}

// Notification Templates

export async function notifyAppointmentConfirmed(
  customerId: string,
  appointmentDate: Date,
  serviceType: string
): Promise<Notification | null> {
  return createNotification({
    user_id: customerId,
    user_type: 'customer',
    type: 'appointment_confirmed',
    title: 'Appointment Confirmed',
    message: `Your ${serviceType} appointment is confirmed for ${appointmentDate.toLocaleDateString()}.`,
    priority: 'medium',
    read: false,
    action_url: '/customer/appointments',
    action_label: 'View Appointment',
  });
}

export async function notifyTechnicianEnRoute(
  customerId: string,
  technicianName: string,
  estimatedArrival: number
): Promise<Notification | null> {
  return createNotification({
    user_id: customerId,
    user_type: 'customer',
    type: 'technician_en_route',
    title: 'Technician On The Way',
    message: `${technicianName} is en route. ETA: ${estimatedArrival} minutes.`,
    priority: 'high',
    read: false,
  });
}

export async function notifyServiceCompleted(
  customerId: string,
  invoiceId: string
): Promise<Notification | null> {
  return createNotification({
    user_id: customerId,
    user_type: 'customer',
    type: 'service_completed',
    title: 'Service Completed',
    message: 'Your service has been completed. Invoice is ready for review.',
    priority: 'medium',
    read: false,
    action_url: `/customer/invoices/${invoiceId}`,
    action_label: 'View Invoice',
  });
}

export async function notifyNewMessage(
  userId: string,
  userType: 'customer' | 'employee',
  senderName: string,
  requestId: string
): Promise<Notification | null> {
  return createNotification({
    user_id: userId,
    user_type: userType,
    type: 'message_received',
    title: 'New Message',
    message: `${senderName} sent you a message.`,
    priority: 'medium',
    read: false,
    action_url: `/customer/requests/${requestId}`,
    action_label: 'View Message',
  });
}

export async function notifyEmergencyAlert(
  customerId: string,
  message: string
): Promise<Notification | null> {
  return createNotification({
    user_id: customerId,
    user_type: 'customer',
    type: 'emergency_alert',
    title: 'Emergency Service Alert',
    message,
    priority: 'urgent',
    read: false,
  });
}

export default {
  createNotification,
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getUnreadCount,
  notifyAppointmentConfirmed,
  notifyTechnicianEnRoute,
  notifyServiceCompleted,
  notifyNewMessage,
  notifyEmergencyAlert,
};
