/**
 * SMS Threading Library
 * Handles two-way SMS conversations with customers
 * Includes intent detection, auto-replies, and employee notifications
 */

import { createClient } from '@/utils/supabase/server';
import { logger } from '@/lib/logger';
import { sendSMS as twilioSendSMS } from '@/lib/notifications/sms';

export interface SMSThreadingOptions {
  to: string;
  from: string;
  body: string;
  customerId?: string;
  employeeId?: string;
  bookingId?: string;
  invoiceId?: string;
  messageType?: 'booking_confirmation' | 'booking_reminder' | 'reschedule_notification' |
    'cancellation_notification' | 'payment_reminder' | 'dunning' | 'general' |
    'customer_reply' | 'automated';
  requiresResponse?: boolean;
  isAutomated?: boolean;
}

export interface ConversationDetails {
  id: string;
  customer_id: string;
  customer_phone: string;
  company_phone: string;
  status: 'active' | 'closed' | 'archived';
  last_message_at?: string;
  last_message_direction?: 'inbound' | 'outbound';
  last_message_preview?: string;
  awaiting_response: boolean;
  assigned_to?: string;
  message_count: number;
  unread_count: number;
  booking_id?: string;
  invoice_id?: string;
  customer_name?: string;
  customer_email?: string;
  assigned_to_name?: string;
  messages?: SMSMessage[];
}

export interface SMSMessage {
  id: string;
  twilio_sid?: string;
  conversation_id?: string;
  from_number: string;
  to_number: string;
  customer_id?: string;
  employee_id?: string;
  body: string;
  media_url?: string[];
  direction: 'inbound' | 'outbound';
  status: 'queued' | 'sending' | 'sent' | 'delivered' | 'undelivered' | 'failed' | 'received';
  error_code?: string;
  error_message?: string;
  booking_id?: string;
  invoice_id?: string;
  message_type?: string;
  sent_at?: string;
  delivered_at?: string;
  read_at?: string;
  cost?: number;
  cost_currency?: string;
  is_automated: boolean;
  requires_response: boolean;
  response_received: boolean;
  metadata?: any;
  created_at: string;
  updated_at: string;
}

export interface IncomingSMSWebhook {
  MessageSid: string;
  AccountSid: string;
  From: string;
  To: string;
  Body: string;
  NumMedia?: string;
  MediaUrl0?: string;
  MediaContentType0?: string;
  FromCity?: string;
  FromState?: string;
  FromZip?: string;
  FromCountry?: string;
  ToCity?: string;
  ToState?: string;
  ToZip?: string;
  ToCountry?: string;
}

export interface IntentDetectionResult {
  intent: 'confirm' | 'cancel' | 'reschedule' | 'question' | 'unknown';
  confidence: number;
  keywords: string[];
  autoReplyMessage?: string;
}

/**
 * Send SMS with conversation tracking
 */
export async function sendSMS(options: SMSThreadingOptions): Promise<{
  success: boolean;
  messageId?: string;
  conversationId?: string;
  error?: string
}> {
  try {
    const supabase = await createClient();

    // Send SMS via Twilio
    const result = await twilioSendSMS({
      to: options.to,
      from: options.from,
      body: options.body,
    });

    if (!result.success) {
      return { success: false, error: result.error };
    }

    // Get or create conversation
    let conversationId: string | null = null;
    if (options.customerId) {
      const { data: conversation } = await supabase
        .rpc('get_or_create_conversation', {
          p_customer_id: options.customerId,
          p_customer_phone: options.to,
          p_company_phone: options.from,
          p_booking_id: options.bookingId || null,
          p_invoice_id: options.invoiceId || null,
        });

      conversationId = conversation;
    }

    // Store message in database
    const { data: message, error: dbError } = await supabase
      .from('sms_messages')
      .insert({
        twilio_sid: result.messageId,
        conversation_id: conversationId,
        from_number: options.from,
        to_number: options.to,
        customer_id: options.customerId,
        employee_id: options.employeeId,
        body: options.body,
        direction: 'outbound',
        status: 'sent',
        booking_id: options.bookingId,
        invoice_id: options.invoiceId,
        message_type: options.messageType || 'general',
        sent_at: new Date().toISOString(),
        is_automated: options.isAutomated || false,
        requires_response: options.requiresResponse || false,
        response_received: false,
      })
      .select()
      .single();

    if (dbError) {
      logger.error({ error: dbError }, 'Failed to store SMS message in database');
      return {
        success: true, // SMS was sent, but not stored
        messageId: result.messageId,
        error: 'SMS sent but not stored in database'
      };
    }

    logger.info({
      messageId: result.messageId,
      conversationId,
      to: options.to
    }, 'SMS sent and tracked');

    return {
      success: true,
      messageId: result.messageId,
      conversationId: conversationId || undefined
    };
  } catch (error) {
    logger.error({ error }, 'Failed to send SMS');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Receive and process incoming SMS from Twilio webhook
 */
export async function receiveIncomingSMS(webhook: IncomingSMSWebhook): Promise<{
  success: boolean;
  conversationId?: string;
  autoReplySent?: boolean;
  error?: string;
}> {
  try {
    const supabase = await createClient();

    // Find customer by phone number
    const { data: customer } = await supabase
      .from('customers')
      .select('id, first_name, last_name, email')
      .eq('phone', webhook.From)
      .single();

    if (!customer) {
      logger.warn({ from: webhook.From }, 'Received SMS from unknown customer');
      // Still process the message but without customer linkage
    }

    // Get or create conversation
    const { data: conversationId } = customer ? await supabase
      .rpc('get_or_create_conversation', {
        p_customer_id: customer.id,
        p_customer_phone: webhook.From,
        p_company_phone: webhook.To,
        p_booking_id: null,
        p_invoice_id: null,
      }) : { data: null };

    // Store incoming message
    const { data: message, error: dbError } = await supabase
      .from('sms_messages')
      .insert({
        twilio_sid: webhook.MessageSid,
        conversation_id: conversationId,
        from_number: webhook.From,
        to_number: webhook.To,
        customer_id: customer?.id,
        body: webhook.Body,
        direction: 'inbound',
        status: 'received',
        message_type: 'customer_reply',
        sent_at: new Date().toISOString(),
        is_automated: false,
        requires_response: true,
        response_received: false,
      })
      .select()
      .single();

    if (dbError) {
      logger.error({ error: dbError }, 'Failed to store incoming SMS');
      return { success: false, error: 'Failed to store message' };
    }

    // Detect intent and send auto-reply if applicable
    const intent = detectIntent(webhook.Body);
    let autoReplySent = false;

    if (intent.autoReplyMessage && customer) {
      await sendAutoReply({
        to: webhook.From,
        from: webhook.To,
        body: intent.autoReplyMessage,
        customerId: customer.id,
        conversationId: conversationId || undefined,
        originalIntent: intent.intent,
      });
      autoReplySent = true;
    }

    // Notify assigned employee if conversation exists
    if (conversationId && !autoReplySent) {
      await notifyEmployee(conversationId, customer?.id, webhook.Body);
    }

    logger.info({
      from: webhook.From,
      conversationId,
      intent: intent.intent,
      autoReplySent
    }, 'Incoming SMS processed');

    return {
      success: true,
      conversationId: conversationId || undefined,
      autoReplySent
    };
  } catch (error) {
    logger.error({ error }, 'Failed to process incoming SMS');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Get conversation by ID with messages
 */
export async function getConversation(conversationId: string): Promise<ConversationDetails | null> {
  try {
    const supabase = await createClient();

    // Get conversation details
    const { data: conversation, error: convError } = await supabase
      .from('sms_conversation_list')
      .select('*')
      .eq('id', conversationId)
      .single();

    if (convError || !conversation) {
      logger.error({ error: convError, conversationId }, 'Failed to get conversation');
      return null;
    }

    // Get messages
    const { data: messages, error: msgError } = await supabase
      .from('sms_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (msgError) {
      logger.error({ error: msgError, conversationId }, 'Failed to get messages');
      return { ...conversation, messages: [] };
    }

    return { ...conversation, messages: messages || [] };
  } catch (error) {
    logger.error({ error, conversationId }, 'Failed to get conversation');
    return null;
  }
}

/**
 * Assign conversation to an employee
 */
export async function assignConversation(
  conversationId: string,
  employeeId: string
): Promise<boolean> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('sms_conversations')
      .update({
        assigned_to: employeeId,
        updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    if (error) {
      logger.error({ error, conversationId, employeeId }, 'Failed to assign conversation');
      return false;
    }

    logger.info({ conversationId, employeeId }, 'Conversation assigned');
    return true;
  } catch (error) {
    logger.error({ error, conversationId, employeeId }, 'Failed to assign conversation');
    return false;
  }
}

/**
 * Detect intent from customer message
 */
export function detectIntent(message: string): IntentDetectionResult {
  const normalizedMessage = message.toLowerCase().trim();

  // Confirmation keywords
  const confirmKeywords = ['yes', 'confirm', 'confirmed', 'ok', 'okay', 'sure', 'yep', 'yeah', 'correct', 'right'];
  if (confirmKeywords.some(keyword => normalizedMessage === keyword ||
      normalizedMessage.startsWith(keyword + ' ') ||
      normalizedMessage.endsWith(' ' + keyword))) {
    return {
      intent: 'confirm',
      confidence: 0.95,
      keywords: confirmKeywords.filter(k => normalizedMessage.includes(k)),
      autoReplyMessage: "Great! Your booking is confirmed. We'll see you soon! If you have any questions, just reply to this message.",
    };
  }

  // Cancellation keywords
  const cancelKeywords = ['cancel', 'cancelled', 'cancellation', 'no', 'nope', 'not coming', 'cant make it', "can't make it"];
  if (cancelKeywords.some(keyword => normalizedMessage.includes(keyword))) {
    return {
      intent: 'cancel',
      confidence: 0.9,
      keywords: cancelKeywords.filter(k => normalizedMessage.includes(k)),
      autoReplyMessage: "We've received your cancellation request. An employee will contact you shortly to confirm and discuss any next steps.",
    };
  }

  // Reschedule keywords
  const rescheduleKeywords = ['reschedule', 'change', 'move', 'different time', 'another day', 'another time', 'switch'];
  if (rescheduleKeywords.some(keyword => normalizedMessage.includes(keyword))) {
    return {
      intent: 'reschedule',
      confidence: 0.85,
      keywords: rescheduleKeywords.filter(k => normalizedMessage.includes(k)),
      autoReplyMessage: "No problem! We can help you reschedule. An employee will reach out shortly with available times.",
    };
  }

  // Question indicators
  const questionKeywords = ['?', 'how', 'what', 'when', 'where', 'why', 'who', 'which', 'can you', 'could you', 'will you'];
  if (questionKeywords.some(keyword => normalizedMessage.includes(keyword))) {
    return {
      intent: 'question',
      confidence: 0.8,
      keywords: questionKeywords.filter(k => normalizedMessage.includes(k)),
      autoReplyMessage: "Thanks for your message! An employee will respond to your question shortly.",
    };
  }

  // Unknown intent
  return {
    intent: 'unknown',
    confidence: 0.5,
    keywords: [],
    autoReplyMessage: "Thanks for your message! An employee will respond shortly.",
  };
}

/**
 * Send automated reply based on detected intent
 */
export async function sendAutoReply(options: {
  to: string;
  from: string;
  body: string;
  customerId: string;
  conversationId?: string;
  originalIntent: string;
}): Promise<boolean> {
  try {
    const result = await sendSMS({
      to: options.to,
      from: options.from,
      body: options.body,
      customerId: options.customerId,
      messageType: 'automated',
      isAutomated: true,
      requiresResponse: false,
    });

    if (result.success) {
      logger.info({
        to: options.to,
        intent: options.originalIntent,
        conversationId: options.conversationId
      }, 'Auto-reply sent');
    }

    return result.success;
  } catch (error) {
    logger.error({ error }, 'Failed to send auto-reply');
    return false;
  }
}

/**
 * Notify assigned employee of new message
 */
export async function notifyEmployee(
  conversationId: string,
  customerId?: string,
  messagePreview?: string
): Promise<boolean> {
  try {
    const supabase = await createClient();

    // Get conversation with assignment
    const { data: conversation } = await supabase
      .from('sms_conversations')
      .select('assigned_to, customer_id')
      .eq('id', conversationId)
      .single();

    if (!conversation?.assigned_to) {
      logger.info({ conversationId }, 'No employee assigned to conversation');
      return false;
    }

    // Get customer name
    const { data: customer } = customerId ? await supabase
      .from('customers')
      .select('first_name, last_name')
      .eq('id', customerId)
      .single() : { data: null };

    const customerName = customer
      ? `${customer.first_name} ${customer.last_name}`
      : 'Unknown Customer';

    // Create notification for employee
    const { error: notifError } = await supabase
      .from('notifications')
      .insert({
        user_id: conversation.assigned_to,
        type: 'sms_message',
        title: `New SMS from ${customerName}`,
        message: messagePreview || 'New message received',
        link: `/employee/sms?conversation=${conversationId}`,
        read: false,
      });

    if (notifError) {
      logger.error({ error: notifError }, 'Failed to create notification');
      return false;
    }

    logger.info({ conversationId, employeeId: conversation.assigned_to }, 'Employee notified');
    return true;
  } catch (error) {
    logger.error({ error }, 'Failed to notify employee');
    return false;
  }
}

/**
 * Mark conversation as read
 */
export async function markConversationRead(
  conversationId: string,
  employeeId: string
): Promise<boolean> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .rpc('mark_conversation_read', {
        p_conversation_id: conversationId,
        p_employee_id: employeeId,
      });

    if (error) {
      logger.error({ error, conversationId, employeeId }, 'Failed to mark conversation as read');
      return false;
    }

    logger.info({ conversationId, employeeId }, 'Conversation marked as read');
    return true;
  } catch (error) {
    logger.error({ error }, 'Failed to mark conversation as read');
    return false;
  }
}

/**
 * Close conversation
 */
export async function closeConversation(
  conversationId: string,
  employeeId: string
): Promise<boolean> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .rpc('close_conversation', {
        p_conversation_id: conversationId,
        p_employee_id: employeeId,
      });

    if (error) {
      logger.error({ error, conversationId, employeeId }, 'Failed to close conversation');
      return false;
    }

    logger.info({ conversationId, employeeId }, 'Conversation closed');
    return true;
  } catch (error) {
    logger.error({ error }, 'Failed to close conversation');
    return false;
  }
}

/**
 * Get all conversations with filters
 */
export async function getConversations(filters?: {
  status?: 'active' | 'closed' | 'archived';
  assignedTo?: string;
  awaitingResponse?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<ConversationDetails[]> {
  try {
    const supabase = await createClient();

    let query = supabase
      .from('sms_conversation_list')
      .select('*')
      .order('last_message_at', { ascending: false, nullsFirst: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    if (filters?.assignedTo) {
      query = query.eq('assigned_to', filters.assignedTo);
    }

    if (filters?.awaitingResponse !== undefined) {
      query = query.eq('awaiting_response', filters.awaitingResponse);
    }

    if (filters?.search) {
      query = query.or(`customer_name.ilike.%${filters.search}%,customer_phone.ilike.%${filters.search}%,last_message_preview.ilike.%${filters.search}%`);
    }

    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    if (filters?.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 50) - 1);
    }

    const { data, error } = await query;

    if (error) {
      logger.error({ error, filters }, 'Failed to get conversations');
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error({ error }, 'Failed to get conversations');
    return [];
  }
}

/**
 * Search messages across all conversations
 */
export async function searchMessages(searchTerm: string, limit: number = 50): Promise<SMSMessage[]> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('sms_messages')
      .select('*')
      .ilike('body', `%${searchTerm}%`)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      logger.error({ error, searchTerm }, 'Failed to search messages');
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error({ error }, 'Failed to search messages');
    return [];
  }
}

export default {
  sendSMS,
  receiveIncomingSMS,
  getConversation,
  assignConversation,
  detectIntent,
  sendAutoReply,
  notifyEmployee,
  markConversationRead,
  closeConversation,
  getConversations,
  searchMessages,
};
