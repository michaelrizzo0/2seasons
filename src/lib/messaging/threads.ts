/**
 * Message Threads System
 * Handles messaging between customers and employees on service requests
 */

import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

export interface MessageThread {
  id: string;
  service_request_id: string;
  customer_id: string;
  employee_id?: string;
  status: 'active' | 'archived' | 'closed';
  created_at: Date;
  updated_at: Date;
  last_message_at?: Date;
}

export interface Message {
  id: string;
  thread_id: string;
  sender_id: string;
  sender_type: 'customer' | 'employee';
  content: string;
  read: boolean;
  read_at?: Date;
  attachments?: string[];
  metadata?: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export interface ThreadWithMessages extends MessageThread {
  messages: Message[];
  unread_count: number;
}

/**
 * Create a new message thread for a service request
 */
export async function createMessageThread(
  serviceRequestId: string,
  customerId: string,
  employeeId?: string
): Promise<{ success: boolean; thread?: MessageThread; error?: string }> {
  try {
    const supabase = await createClient();

    // Check if thread already exists for this service request
    const { data: existingThread, error: checkError } = await supabase
      .from('message_threads')
      .select('*')
      .eq('service_request_id', serviceRequestId)
      .single();

    if (existingThread) {
      logger.info(`Thread already exists for service request ${serviceRequestId}`);
      return { success: true, thread: existingThread };
    }

    // Create new thread
    const { data, error } = await supabase
      .from('message_threads')
      .insert({
        service_request_id: serviceRequestId,
        customer_id: customerId,
        employee_id: employeeId || null,
        status: 'active',
      })
      .select()
      .single();

    if (error) {
      logger.error(`Failed to create message thread: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Message thread created for service request ${serviceRequestId}`);
    return { success: true, thread: data };
  } catch (error) {
    logger.error(`Error creating message thread: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get a message thread by ID
 */
export async function getMessageThread(
  threadId: string
): Promise<{ success: boolean; thread?: MessageThread; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('message_threads')
      .select('*')
      .eq('id', threadId)
      .single();

    if (error) {
      logger.error(`Failed to get message thread: ${error.message}`);
      return { success: false, error: error.message };
    }

    return { success: true, thread: data };
  } catch (error) {
    logger.error(`Error getting message thread: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get thread by service request ID
 */
export async function getThreadByServiceRequest(
  serviceRequestId: string
): Promise<{ success: boolean; thread?: MessageThread; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('message_threads')
      .select('*')
      .eq('service_request_id', serviceRequestId)
      .single();

    if (error) {
      logger.error(`Failed to get thread by service request: ${error.message}`);
      return { success: false, error: error.message };
    }

    return { success: true, thread: data };
  } catch (error) {
    logger.error(`Error getting thread by service request: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get all threads for a customer
 */
export async function getCustomerThreads(
  customerId: string,
  options?: {
    limit?: number;
    status?: 'active' | 'archived' | 'closed';
  }
): Promise<{ success: boolean; threads?: ThreadWithMessages[]; error?: string }> {
  try {
    const supabase = await createClient();

    let query = supabase
      .from('message_threads')
      .select(`
        *,
        messages:message_thread_messages(*)
      `)
      .eq('customer_id', customerId)
      .order('last_message_at', { ascending: false });

    if (options?.status) {
      query = query.eq('status', options.status);
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) {
      logger.error(`Failed to get customer threads: ${error.message}`);
      return { success: false, error: error.message };
    }

    // Calculate unread count for each thread
    const threadsWithUnread = (data || []).map((thread: any) => ({
      ...thread,
      unread_count: thread.messages?.filter((m: any) =>
        !m.read && m.sender_type === 'employee'
      ).length || 0,
    }));

    return { success: true, threads: threadsWithUnread };
  } catch (error) {
    logger.error(`Error getting customer threads: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get all threads for an employee
 */
export async function getEmployeeThreads(
  employeeId: string,
  options?: {
    limit?: number;
    status?: 'active' | 'archived' | 'closed';
  }
): Promise<{ success: boolean; threads?: ThreadWithMessages[]; error?: string }> {
  try {
    const supabase = await createClient();

    let query = supabase
      .from('message_threads')
      .select(`
        *,
        messages:message_thread_messages(*)
      `)
      .eq('employee_id', employeeId)
      .order('last_message_at', { ascending: false });

    if (options?.status) {
      query = query.eq('status', options.status);
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) {
      logger.error(`Failed to get employee threads: ${error.message}`);
      return { success: false, error: error.message };
    }

    // Calculate unread count for each thread
    const threadsWithUnread = (data || []).map((thread: any) => ({
      ...thread,
      unread_count: thread.messages?.filter((m: any) =>
        !m.read && m.sender_type === 'customer'
      ).length || 0,
    }));

    return { success: true, threads: threadsWithUnread };
  } catch (error) {
    logger.error(`Error getting employee threads: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send a message in a thread
 */
export async function sendMessage(
  threadId: string,
  senderId: string,
  senderType: 'customer' | 'employee',
  content: string,
  attachments?: string[]
): Promise<{ success: boolean; message?: Message; error?: string }> {
  try {
    const supabase = await createClient();

    // Validate content
    if (!content.trim()) {
      return { success: false, error: 'Message content cannot be empty' };
    }

    if (content.length > 5000) {
      return { success: false, error: 'Message content too long (max 5000 characters)' };
    }

    // Create message
    const { data: message, error: messageError } = await supabase
      .from('message_thread_messages')
      .insert({
        thread_id: threadId,
        sender_id: senderId,
        sender_type: senderType,
        content: content.trim(),
        read: false,
        attachments: attachments || [],
      })
      .select()
      .single();

    if (messageError) {
      logger.error(`Failed to send message: ${messageError.message}`);
      return { success: false, error: messageError.message };
    }

    // Update thread's last_message_at
    await supabase
      .from('message_threads')
      .update({
        last_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', threadId);

    logger.info(`Message sent in thread ${threadId} by ${senderType} ${senderId}`);
    return { success: true, message };
  } catch (error) {
    logger.error(`Error sending message: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get messages in a thread
 */
export async function getThreadMessages(
  threadId: string,
  options?: {
    limit?: number;
    offset?: number;
    order?: 'asc' | 'desc';
  }
): Promise<{ success: boolean; messages?: Message[]; error?: string }> {
  try {
    const supabase = await createClient();

    let query = supabase
      .from('message_thread_messages')
      .select('*')
      .eq('thread_id', threadId)
      .order('created_at', { ascending: options?.order === 'asc' });

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    if (options?.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 50) - 1);
    }

    const { data, error } = await query;

    if (error) {
      logger.error(`Failed to get thread messages: ${error.message}`);
      return { success: false, error: error.message };
    }

    return { success: true, messages: data || [] };
  } catch (error) {
    logger.error(`Error getting thread messages: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Mark a message as read
 */
export async function markMessageRead(
  messageId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('message_thread_messages')
      .update({
        read: true,
        read_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', messageId);

    if (error) {
      logger.error(`Failed to mark message as read: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Message ${messageId} marked as read`);
    return { success: true };
  } catch (error) {
    logger.error(`Error marking message as read: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Mark all messages in a thread as read for a specific user
 */
export async function markThreadMessagesRead(
  threadId: string,
  forUserType: 'customer' | 'employee'
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    // Mark all unread messages from the opposite sender type as read
    const oppositeSenderType = forUserType === 'customer' ? 'employee' : 'customer';

    const { error } = await supabase
      .from('message_thread_messages')
      .update({
        read: true,
        read_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('thread_id', threadId)
      .eq('sender_type', oppositeSenderType)
      .eq('read', false);

    if (error) {
      logger.error(`Failed to mark thread messages as read: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Thread ${threadId} messages marked as read for ${forUserType}`);
    return { success: true };
  } catch (error) {
    logger.error(`Error marking thread messages as read: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get unread message count for a user
 */
export async function getUnreadMessageCount(
  userId: string,
  userType: 'customer' | 'employee'
): Promise<{ success: boolean; count?: number; error?: string }> {
  try {
    const supabase = await createClient();

    // Get all threads for the user
    const threadsQuery = userType === 'customer'
      ? supabase.from('message_threads').select('id').eq('customer_id', userId)
      : supabase.from('message_threads').select('id').eq('employee_id', userId);

    const { data: threads, error: threadsError } = await threadsQuery;

    if (threadsError) {
      logger.error(`Failed to get threads for unread count: ${threadsError.message}`);
      return { success: false, error: threadsError.message };
    }

    if (!threads || threads.length === 0) {
      return { success: true, count: 0 };
    }

    const threadIds = threads.map(t => t.id);

    // Count unread messages where sender is NOT the current user type
    const oppositeSenderType = userType === 'customer' ? 'employee' : 'customer';

    const { count, error: countError } = await supabase
      .from('message_thread_messages')
      .select('*', { count: 'exact', head: true })
      .in('thread_id', threadIds)
      .eq('sender_type', oppositeSenderType)
      .eq('read', false);

    if (countError) {
      logger.error(`Failed to count unread messages: ${countError.message}`);
      return { success: false, error: countError.message };
    }

    return { success: true, count: count || 0 };
  } catch (error) {
    logger.error(`Error getting unread message count: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Archive a thread
 */
export async function archiveThread(
  threadId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('message_threads')
      .update({
        status: 'archived',
        updated_at: new Date().toISOString(),
      })
      .eq('id', threadId);

    if (error) {
      logger.error(`Failed to archive thread: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Thread ${threadId} archived`);
    return { success: true };
  } catch (error) {
    logger.error(`Error archiving thread: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Close a thread
 */
export async function closeThread(
  threadId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('message_threads')
      .update({
        status: 'closed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', threadId);

    if (error) {
      logger.error(`Failed to close thread: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Thread ${threadId} closed`);
    return { success: true };
  } catch (error) {
    logger.error(`Error closing thread: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Reopen a thread
 */
export async function reopenThread(
  threadId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('message_threads')
      .update({
        status: 'active',
        updated_at: new Date().toISOString(),
      })
      .eq('id', threadId);

    if (error) {
      logger.error(`Failed to reopen thread: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Thread ${threadId} reopened`);
    return { success: true };
  } catch (error) {
    logger.error(`Error reopening thread: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Assign an employee to a thread
 */
export async function assignEmployeeToThread(
  threadId: string,
  employeeId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('message_threads')
      .update({
        employee_id: employeeId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', threadId);

    if (error) {
      logger.error(`Failed to assign employee to thread: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Employee ${employeeId} assigned to thread ${threadId}`);
    return { success: true };
  } catch (error) {
    logger.error(`Error assigning employee to thread: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export default {
  createMessageThread,
  getMessageThread,
  getThreadByServiceRequest,
  getCustomerThreads,
  getEmployeeThreads,
  sendMessage,
  getThreadMessages,
  markMessageRead,
  markThreadMessagesRead,
  getUnreadMessageCount,
  archiveThread,
  closeThread,
  reopenThread,
  assignEmployeeToThread,
};
