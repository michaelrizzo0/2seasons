'use client';

/**
 * SMS Conversation Thread Component
 * Chat-style message thread displaying SMS conversation
 */

import { useState, useEffect, useRef } from 'react';
import { ConversationDetails, SMSMessage } from '@/lib/sms-threading';
import { logger } from '@/lib/logger';

interface ConversationThreadProps {
  conversationId: string;
  onSendMessage?: (message: string) => void;
}

export default function ConversationThread({
  conversationId,
  onSendMessage,
}: ConversationThreadProps) {
  const [conversation, setConversation] = useState<ConversationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (conversationId) {
      fetchConversation();
      markAsRead();
    }
  }, [conversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversation = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/sms/conversations/${conversationId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch conversation');
      }

      const data = await response.json();
      setConversation(data.conversation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversation');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async () => {
    try {
      await fetch('/api/sms/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId }),
      });
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Failed to mark conversation as read');
    }
  };

  const handleSendMessage = async (message: string) => {
    if (!message.trim()) return;

    try {
      setSendingMessage(true);

      const response = await fetch(`/api/sms/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, requiresResponse: true }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      // Refresh conversation to show new message
      await fetchConversation();

      if (onSendMessage) {
        onSendMessage(message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'text-green-600';
      case 'sent':
        return 'text-blue-600';
      case 'failed':
      case 'undelivered':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading conversation...</p>
        </div>
      </div>
    );
  }

  if (error || !conversation) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center text-red-600">
          <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-lg font-medium">{error || 'Failed to load conversation'}</p>
          <button
            onClick={fetchConversation}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {conversation.customer_name || 'Unknown Customer'}
            </h2>
            <p className="text-sm text-gray-600">{conversation.customer_phone}</p>
          </div>
          <div className="flex items-center gap-2">
            {conversation.status === 'active' && (
              <span className="px-3 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
                Active
              </span>
            )}
            {conversation.status === 'closed' && (
              <span className="px-3 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-full">
                Closed
              </span>
            )}
            {conversation.awaiting_response && (
              <span className="px-3 py-1 text-xs font-medium text-orange-700 bg-orange-100 rounded-full">
                Awaiting Response
              </span>
            )}
          </div>
        </div>
        {conversation.assigned_to_name && (
          <p className="text-sm text-gray-500 mt-2">
            Assigned to: {conversation.assigned_to_name}
          </p>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!conversation.messages || conversation.messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            <p>No messages yet</p>
          </div>
        ) : (
          conversation.messages.map((message: SMSMessage) => (
            <div
              key={message.id}
              className={`flex ${message.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[70%] ${message.direction === 'outbound' ? 'order-2' : 'order-1'}`}>
                <div
                  className={`rounded-lg px-4 py-2 ${
                    message.direction === 'outbound'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-900 border border-gray-200'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap break-words">{message.body}</p>
                  {message.is_automated && (
                    <span className="inline-block mt-1 text-xs opacity-75">
                      (Automated)
                    </span>
                  )}
                </div>
                <div
                  className={`flex items-center gap-2 mt-1 text-xs ${
                    message.direction === 'outbound' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <span className="text-gray-500">
                    {formatTimestamp(message.created_at)}
                  </span>
                  {message.direction === 'outbound' && (
                    <span className={getStatusColor(message.status)}>
                      {message.status}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Composer */}
      <div className="bg-white border-t border-gray-200 p-4">
        <MessageComposer
          onSend={handleSendMessage}
          disabled={sendingMessage || conversation.status === 'closed'}
        />
      </div>
    </div>
  );
}

interface MessageComposerProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

function MessageComposer({ onSend, disabled }: MessageComposerProps) {
  const [message, setMessage] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);

  const templates = [
    "Thanks for your message! I'll get back to you shortly.",
    "Your appointment is confirmed. We'll see you soon!",
    "We're on our way! ETA: 15 minutes.",
    "Your service is complete. Thanks for choosing us!",
    "We can definitely help with that. Let me check our availability.",
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !disabled) {
      onSend(message);
      setMessage('');
    }
  };

  const handleTemplateSelect = (template: string) => {
    setMessage(template);
    setShowTemplates(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="relative">
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={disabled ? 'This conversation is closed' : 'Type your message...'}
          disabled={disabled}
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none disabled:bg-gray-100 disabled:cursor-not-allowed"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
        />
        <div className="absolute bottom-2 right-2 text-xs text-gray-400">
          {message.length}/160
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowTemplates(!showTemplates)}
            disabled={disabled}
            className="px-3 py-1 text-sm text-gray-600 hover:text-gray-900 disabled:text-gray-400"
          >
            Quick Replies
          </button>
          {showTemplates && (
            <div className="absolute bottom-full left-0 mb-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
              <div className="p-2 space-y-1">
                {templates.map((template, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => handleTemplateSelect(template)}
                    className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded"
                  >
                    {template}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={!message.trim() || disabled}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          Send
        </button>
      </div>
    </form>
  );
}
