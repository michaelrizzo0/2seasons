/**
 * Global Communication Hub
 * Centralizes all communication channels: notifications, SMS, email, and messages
 */

import { logger } from '@/lib/logger';
import {
  sendSMS,
  sendAppointmentConfirmationSMS,
  sendAppointmentReminderSMS,
  sendTechnicianEnRouteSMS,
  sendServiceCompletionSMS,
  sendReviewRequestSMS,
  send2FACodeSMS,
  type SMSResult,
} from '@/lib/notifications/sms';
import {
  createNotification,
  notifyAppointmentConfirmed,
  notifyTechnicianEnRoute,
  notifyServiceCompleted,
  notifyNewMessage,
  notifyEmergencyAlert,
  type Notification,
  type NotificationType,
  type NotificationPriority,
} from '@/lib/notifications/realtime';
import { sendMessage, createMessageThread } from '@/lib/messaging/threads';
import { createClient } from '@/lib/supabase/server';

export type CommunicationChannel = 'in_app' | 'sms' | 'email' | 'all';

export interface CommunicationPreferences {
  customer_id: string;
  appointment_confirmations: CommunicationChannel[];
  appointment_reminders: CommunicationChannel[];
  technician_updates: CommunicationChannel[];
  service_updates: CommunicationChannel[];
  marketing: CommunicationChannel[];
  invoices: CommunicationChannel[];
  reviews: CommunicationChannel[];
  messages: CommunicationChannel[];
  emergency_alerts: CommunicationChannel[];
}

export interface CommunicationEvent {
  type: NotificationType;
  recipient_id: string;
  recipient_type: 'customer' | 'employee';
  priority: NotificationPriority;
  title: string;
  message: string;
  channels?: CommunicationChannel[];
  action_url?: string;
  action_label?: string;
  metadata?: Record<string, any>;
  phone_number?: string;
  email?: string;
}

/**
 * Get communication preferences for a customer
 */
export async function getCommunicationPreferences(
  customerId: string
): Promise<CommunicationPreferences | null> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('customer_communication_preferences')
      .select('*')
      .eq('customer_id', customerId)
      .single();

    if (error) {
      logger.error(`Failed to get communication preferences: ${error.message}`);
      return null;
    }

    return data;
  } catch (error) {
    logger.error(`Error getting communication preferences: ${error}`);
    return null;
  }
}

/**
 * Update communication preferences for a customer
 */
export async function updateCommunicationPreferences(
  customerId: string,
  preferences: Partial<CommunicationPreferences>
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('customer_communication_preferences')
      .upsert({
        customer_id: customerId,
        ...preferences,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      logger.error(`Failed to update communication preferences: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Communication preferences updated for customer ${customerId}`);
    return { success: true };
  } catch (error) {
    logger.error(`Error updating communication preferences: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Determine which channels to use based on preferences
 */
async function determineChannels(
  customerId: string,
  eventType: string,
  defaultChannels: CommunicationChannel[] = ['in_app']
): Promise<CommunicationChannel[]> {
  const preferences = await getCommunicationPreferences(customerId);

  if (!preferences) {
    return defaultChannels;
  }

  // Map event type to preference setting
  const preferenceMap: Record<string, keyof CommunicationPreferences> = {
    appointment_confirmed: 'appointment_confirmations',
    appointment_reminder: 'appointment_reminders',
    appointment_rescheduled: 'appointment_reminders',
    appointment_cancelled: 'appointment_reminders',
    technician_assigned: 'technician_updates',
    technician_en_route: 'technician_updates',
    service_started: 'service_updates',
    service_completed: 'service_updates',
    invoice_ready: 'invoices',
    payment_received: 'invoices',
    message_received: 'messages',
    review_request: 'reviews',
    emergency_alert: 'emergency_alerts',
  };

  const preferenceKey = preferenceMap[eventType];
  if (preferenceKey && preferences[preferenceKey]) {
    return preferences[preferenceKey] as CommunicationChannel[];
  }

  return defaultChannels;
}

/**
 * Get customer contact information
 */
async function getCustomerContact(customerId: string): Promise<{
  phone_number?: string;
  email?: string;
}> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('customers')
      .select('phone_number, email')
      .eq('id', customerId)
      .single();

    if (error || !data) {
      logger.error(`Failed to get customer contact: ${error?.message}`);
      return {};
    }

    return {
      phone_number: data.phone_number,
      email: data.email,
    };
  } catch (error) {
    logger.error(`Error getting customer contact: ${error}`);
    return {};
  }
}

/**
 * Send in-app notification
 */
async function sendInAppNotification(event: CommunicationEvent): Promise<boolean> {
  try {
    const notification = await createNotification({
      user_id: event.recipient_id,
      user_type: event.recipient_type,
      type: event.type,
      title: event.title,
      message: event.message,
      priority: event.priority,
      read: false,
      action_url: event.action_url,
      action_label: event.action_label,
      metadata: event.metadata,
    });

    return notification !== null;
  } catch (error) {
    logger.error(`Failed to send in-app notification: ${error}`);
    return false;
  }
}

/**
 * Send SMS notification
 */
async function sendSMSNotification(
  phoneNumber: string,
  message: string
): Promise<SMSResult> {
  try {
    return await sendSMS({
      to: phoneNumber,
      body: message,
    });
  } catch (error) {
    logger.error(`Failed to send SMS: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date(),
    };
  }
}

/**
 * Send email notification
 */
async function sendEmailNotification(
  email: string,
  subject: string,
  body: string
): Promise<boolean> {
  // TODO: Implement email sending (e.g., using SendGrid, AWS SES, etc.)
  logger.info(`Email would be sent to ${email}: ${subject}`);
  logger.debug(`Email body: ${body}`);
  return true;
}

/**
 * Broadcast a communication event across all appropriate channels
 */
export async function broadcast(
  event: CommunicationEvent
): Promise<{ success: boolean; results: Record<string, boolean>; error?: string }> {
  try {
    const results: Record<string, boolean> = {};

    // Determine channels to use
    let channels = event.channels;
    if (!channels && event.recipient_type === 'customer') {
      channels = await determineChannels(event.recipient_id, event.type);
    } else if (!channels) {
      channels = ['in_app'];
    }

    // Get contact information if needed
    let contact = { phone_number: event.phone_number, email: event.email };
    if ((!contact.phone_number || !contact.email) && event.recipient_type === 'customer') {
      contact = await getCustomerContact(event.recipient_id);
    }

    // Send to each channel
    if (channels.includes('all') || channels.includes('in_app')) {
      results.in_app = await sendInAppNotification(event);
    }

    if ((channels.includes('all') || channels.includes('sms')) && contact.phone_number) {
      const smsResult = await sendSMSNotification(
        contact.phone_number,
        `${event.title}: ${event.message}`
      );
      results.sms = smsResult.success;
    }

    if ((channels.includes('all') || channels.includes('email')) && contact.email) {
      results.email = await sendEmailNotification(
        contact.email,
        event.title,
        event.message
      );
    }

    const allSuccessful = Object.values(results).every(r => r === true);
    const anySuccessful = Object.values(results).some(r => r === true);

    if (!anySuccessful) {
      logger.error(`Failed to send communication on any channel`, { event, results });
      return {
        success: false,
        results,
        error: 'Failed to send on any channel',
      };
    }

    if (!allSuccessful) {
      logger.warn(`Communication partially successful`, { event, results });
    } else {
      logger.info(`Communication sent successfully on all channels`, {
        type: event.type,
        recipient: event.recipient_id,
        channels: Object.keys(results),
      });
    }

    return { success: anySuccessful, results };
  } catch (error) {
    logger.error(`Error broadcasting communication: ${error}`);
    return {
      success: false,
      results: {},
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send appointment confirmation
 */
export async function sendAppointmentConfirmation(
  customerId: string,
  customerName: string,
  appointmentDate: Date,
  serviceType: string,
  appointmentId: string
): Promise<{ success: boolean; error?: string }> {
  const phoneNumber = (await getCustomerContact(customerId)).phone_number;

  // Send in-app notification
  await notifyAppointmentConfirmed(customerId, appointmentDate, serviceType);

  // Send SMS if available
  if (phoneNumber) {
    await sendAppointmentConfirmationSMS(
      phoneNumber,
      customerName,
      appointmentDate,
      serviceType
    );
  }

  return { success: true };
}

/**
 * Send appointment reminder
 */
export async function sendAppointmentReminder(
  customerId: string,
  customerName: string,
  appointmentDate: Date,
  technicianName: string
): Promise<{ success: boolean; error?: string }> {
  const phoneNumber = (await getCustomerContact(customerId)).phone_number;

  // Send SMS if available
  if (phoneNumber) {
    await sendAppointmentReminderSMS(
      phoneNumber,
      customerName,
      appointmentDate,
      technicianName
    );
  }

  // Send in-app notification
  await broadcast({
    type: 'appointment_reminder',
    recipient_id: customerId,
    recipient_type: 'customer',
    priority: 'high',
    title: 'Appointment Reminder',
    message: `Your appointment with ${technicianName} is coming up soon.`,
    channels: ['in_app'],
  });

  return { success: true };
}

/**
 * Send technician en route notification
 */
export async function sendTechnicianEnRoute(
  customerId: string,
  technicianName: string,
  estimatedArrival: number
): Promise<{ success: boolean; error?: string }> {
  const phoneNumber = (await getCustomerContact(customerId)).phone_number;

  // Send in-app notification
  await notifyTechnicianEnRoute(customerId, technicianName, estimatedArrival);

  // Send SMS if available
  if (phoneNumber) {
    await sendTechnicianEnRouteSMS(phoneNumber, technicianName, estimatedArrival);
  }

  return { success: true };
}

/**
 * Send service completion notification
 */
export async function sendServiceCompletion(
  customerId: string,
  customerName: string,
  invoiceId: string,
  invoiceUrl: string
): Promise<{ success: boolean; error?: string }> {
  const phoneNumber = (await getCustomerContact(customerId)).phone_number;

  // Send in-app notification
  await notifyServiceCompleted(customerId, invoiceId);

  // Send SMS if available
  if (phoneNumber) {
    await sendServiceCompletionSMS(phoneNumber, customerName, invoiceUrl);
  }

  return { success: true };
}

/**
 * Send review request
 */
export async function sendReviewRequest(
  customerId: string,
  customerName: string,
  reviewUrl: string
): Promise<{ success: boolean; error?: string }> {
  const phoneNumber = (await getCustomerContact(customerId)).phone_number;

  // Send in-app notification
  await broadcast({
    type: 'review_request',
    recipient_id: customerId,
    recipient_type: 'customer',
    priority: 'low',
    title: 'How was your service?',
    message: 'We would love to hear about your experience!',
    action_url: reviewUrl,
    action_label: 'Leave Review',
  });

  // Send SMS if available
  if (phoneNumber) {
    await sendReviewRequestSMS(phoneNumber, customerName, reviewUrl);
  }

  return { success: true };
}

/**
 * Send message notification
 */
export async function sendMessageNotification(
  recipientId: string,
  recipientType: 'customer' | 'employee',
  senderName: string,
  messageContent: string,
  threadId: string
): Promise<{ success: boolean; error?: string }> {
  // Get thread details to build proper URL
  const actionUrl = recipientType === 'customer'
    ? `/customer/messages/${threadId}`
    : `/employee/messages/${threadId}`;

  // Send in-app notification
  await notifyNewMessage(recipientId, recipientType, senderName, threadId);

  // Send SMS for urgent messages (optional)
  if (recipientType === 'customer') {
    const phoneNumber = (await getCustomerContact(recipientId)).phone_number;
    if (phoneNumber) {
      await sendSMS({
        to: phoneNumber,
        body: `New message from ${senderName}: ${messageContent.substring(0, 100)}... Reply at: ${actionUrl}`,
      });
    }
  }

  return { success: true };
}

/**
 * Send emergency alert
 */
export async function sendEmergencyAlert(
  customerId: string,
  customerName: string,
  message: string,
  estimatedArrival: string
): Promise<{ success: boolean; error?: string }> {
  const phoneNumber = (await getCustomerContact(customerId)).phone_number;

  // Send in-app notification
  await notifyEmergencyAlert(customerId, message);

  // Always send SMS for emergencies
  if (phoneNumber) {
    await sendSMS({
      to: phoneNumber,
      body: `EMERGENCY: ${message} ETA: ${estimatedArrival} - 2Seasons`,
    });
  }

  return { success: true };
}

/**
 * Route message to appropriate thread and notify recipient
 */
export async function routeMessage(
  serviceRequestId: string,
  senderId: string,
  senderType: 'customer' | 'employee',
  senderName: string,
  content: string
): Promise<{ success: boolean; threadId?: string; messageId?: string; error?: string }> {
  try {
    // Get or create thread for service request
    const supabase = await createClient();
    let threadId: string;

    const { data: existingThread } = await supabase
      .from('message_threads')
      .select('id')
      .eq('service_request_id', serviceRequestId)
      .single();

    if (existingThread) {
      threadId = existingThread.id;
    } else {
      // Get service request details to create thread
      const { data: serviceRequest } = await supabase
        .from('service_requests')
        .select('customer_id, employee_id')
        .eq('id', serviceRequestId)
        .single();

      if (!serviceRequest) {
        return { success: false, error: 'Service request not found' };
      }

      const threadResult = await createMessageThread(
        serviceRequestId,
        serviceRequest.customer_id,
        serviceRequest.employee_id
      );

      if (!threadResult.success || !threadResult.thread) {
        return { success: false, error: threadResult.error };
      }

      threadId = threadResult.thread.id;
    }

    // Send message
    const messageResult = await sendMessage(threadId, senderId, senderType, content);

    if (!messageResult.success || !messageResult.message) {
      return { success: false, error: messageResult.error };
    }

    // Determine recipient
    const { data: thread } = await supabase
      .from('message_threads')
      .select('customer_id, employee_id')
      .eq('id', threadId)
      .single();

    if (thread) {
      const recipientId = senderType === 'customer' ? thread.employee_id : thread.customer_id;
      const recipientType = senderType === 'customer' ? 'employee' : 'customer';

      if (recipientId) {
        await sendMessageNotification(
          recipientId,
          recipientType,
          senderName,
          content,
          threadId
        );
      }
    }

    return {
      success: true,
      threadId,
      messageId: messageResult.message.id,
    };
  } catch (error) {
    logger.error(`Error routing message: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send 2FA verification code
 */
export async function send2FAVerificationCode(
  customerId: string,
  code: string
): Promise<{ success: boolean; error?: string }> {
  const phoneNumber = (await getCustomerContact(customerId)).phone_number;

  if (!phoneNumber) {
    return { success: false, error: 'No phone number on file' };
  }

  const result = await send2FACodeSMS(phoneNumber, code);

  return { success: result.success, error: result.error };
}

export default {
  getCommunicationPreferences,
  updateCommunicationPreferences,
  broadcast,
  sendAppointmentConfirmation,
  sendAppointmentReminder,
  sendTechnicianEnRoute,
  sendServiceCompletion,
  sendReviewRequest,
  sendMessageNotification,
  sendEmergencyAlert,
  routeMessage,
  send2FAVerificationCode,
};
