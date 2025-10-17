'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { logger } from '@/lib/logger';
import {
  PaperAirplaneIcon,
  MagnifyingGlassIcon,
  CheckIcon,
  ClockIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';

interface SMSMessage {
  id: string;
  body: string;
  direction: 'inbound' | 'outbound';
  status: string;
  created_at: string;
  sent_at: string | null;
  delivered_at: string | null;
  read_at: string | null;
  employee_id: string | null;
  is_automated: boolean;
}

interface Conversation {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  status: string;
  last_message_at: string | null;
  last_message_preview: string | null;
  last_message_direction: string | null;
  unread_count: number;
  awaiting_response: boolean;
  assigned_to_name: string | null;
  message_count: number;
}

export default function MessagesPage() {
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<SMSMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load conversations
  useEffect(() => {
    loadConversations();
    // Refresh every 30 seconds
    const interval = setInterval(loadConversations, 30000);
    return () => clearInterval(interval);
  }, []);

  // Load messages when conversation selected
  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.id);
      markAsRead(selectedConversation.id);
    }
  }, [selectedConversation?.id]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadConversations() {
    try {
      const response = await fetch('/api/employee/messages/conversations');
      if (!response.ok) throw new Error('Failed to load conversations');

      const data = await response.json();
      setConversations(data.conversations);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load conversations');
    } finally {
      setLoading(false);
    }
  }

  async function loadMessages(conversationId: string) {
    try {
      const response = await fetch(`/api/employee/messages/${conversationId}`);
      if (!response.ok) throw new Error('Failed to load messages');

      const data = await response.json();
      setMessages(data.messages);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load messages');
    }
  }

  async function markAsRead(conversationId: string) {
    try {
      await fetch(`/api/employee/messages/${conversationId}/read`, {
        method: 'POST',
      });

      // Update local state
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? { ...c, unread_count: 0, awaiting_response: false }
            : c
        )
      );
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to mark as read');
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!messageText.trim() || !selectedConversation || sending) return;

    setSending(true);

    try {
      const response = await fetch('/api/employee/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: selectedConversation.id,
          customerId: selectedConversation.customer_id,
          to: selectedConversation.customer_phone,
          body: messageText,
        }),
      });

      if (!response.ok) throw new Error('Failed to send message');

      const data = await response.json();

      // Add message to UI immediately
      setMessages((prev) => [...prev, data.message]);
      setMessageText('');

      // Reload conversations to update preview
      loadConversations();
    } catch (error: any) {
      alert('Failed to send message: ' + error.message);
    } finally {
      setSending(false);
    }
  }

  function getStatusIcon(message: SMSMessage) {
    if (message.direction === 'inbound') return null;

    if (message.status === 'delivered') {
      return <CheckIcon className="h-4 w-4 text-green-600" />;
    } else if (message.status === 'sent') {
      return <CheckIcon className="h-4 w-4 text-gray-400" />;
    } else if (message.status === 'failed') {
      return <XCircleIcon className="h-4 w-4 text-red-600" />;
    } else {
      return <ClockIcon className="h-4 w-4 text-gray-400 animate-spin" />;
    }
  }

  const filteredConversations = conversations.filter((c) =>
    c.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.customer_phone.includes(searchQuery)
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Conversations Sidebar */}
      <div className="w-80 border-r border-gray-200 bg-white flex flex-col">
        {/* Search */}
        <div className="p-4 border-b border-gray-200">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              No conversations found
            </div>
          ) : (
            filteredConversations.map((conversation) => (
              <button
                key={conversation.id}
                onClick={() => setSelectedConversation(conversation)}
                className={`w-full p-4 border-b border-gray-200 text-left transition-colors ${
                  selectedConversation?.id === conversation.id
                    ? 'bg-blue-50 border-l-4 border-l-blue-600'
                    : 'hover:bg-gray-50'
                }`}
              >
                <div className="flex items-start justify-between mb-1">
                  <div className="font-semibold text-gray-900">
                    {conversation.customer_name}
                  </div>
                  {conversation.unread_count > 0 && (
                    <span className="bg-blue-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                      {conversation.unread_count}
                    </span>
                  )}
                </div>

                <div className="text-sm text-gray-600 mb-1">
                  {conversation.customer_phone}
                </div>

                {conversation.last_message_preview && (
                  <div className="text-sm text-gray-500 truncate">
                    {conversation.last_message_direction === 'outbound' && 'You: '}
                    {conversation.last_message_preview}
                  </div>
                )}

                {conversation.last_message_at && (
                  <div className="text-xs text-gray-400 mt-1">
                    {new Date(conversation.last_message_at).toLocaleString()}
                  </div>
                )}

                {conversation.awaiting_response && (
                  <div className="mt-2 text-xs text-orange-600 font-medium">
                    ⏳ Awaiting response
                  </div>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Message View */}
      <div className="flex-1 flex flex-col bg-gray-50">
        {selectedConversation ? (
          <>
            {/* Header */}
            <div className="bg-white border-b border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {selectedConversation.customer_name}
                  </h2>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span>{selectedConversation.customer_phone}</span>
                    <span>•</span>
                    <span>{selectedConversation.message_count} messages</span>
                  </div>
                </div>

                <button
                  onClick={() =>
                    router.push(`/employee/customers/${selectedConversation.customer_id}`)
                  }
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  View Customer
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.direction === 'outbound' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-md px-4 py-2 rounded-lg ${
                      message.direction === 'outbound'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-900 border border-gray-200'
                    }`}
                  >
                    <div className="whitespace-pre-wrap break-words">{message.body}</div>

                    <div
                      className={`flex items-center gap-2 mt-1 text-xs ${
                        message.direction === 'outbound'
                          ? 'text-blue-100'
                          : 'text-gray-500'
                      }`}
                    >
                      <span>
                        {new Date(message.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>

                      {message.is_automated && (
                        <>
                          <span>•</span>
                          <span>Automated</span>
                        </>
                      )}

                      {getStatusIcon(message)}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <form onSubmit={sendMessage} className="bg-white border-t border-gray-200 p-4">
              <div className="flex gap-2">
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Type your message..."
                  rows={2}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage(e);
                    }
                  }}
                />
                <button
                  type="submit"
                  disabled={!messageText.trim() || sending}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <PaperAirplaneIcon className="h-5 w-5" />
                  Send
                </button>
              </div>
              <div className="text-xs text-gray-500 mt-2">
                Press Enter to send, Shift+Enter for new line
              </div>
            </form>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500">
            Select a conversation to start messaging
          </div>
        )}
      </div>
    </div>
  );
}
