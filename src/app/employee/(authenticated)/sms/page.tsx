'use client';

/**
 * SMS Inbox Page
 * Full two-way SMS conversation management interface for employees
 */

import { useState, useEffect } from 'react';
import ConversationList from '@/components/sms/ConversationList';
import ConversationThread from '@/components/sms/ConversationThread';
import SMSComposer from '@/components/sms/SMSComposer';
import { logger } from '@/lib/logger';

type ViewMode = 'conversations' | 'compose';

export default function SMSInboxPage() {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('conversations');
  const [filters, setFilters] = useState<{
    status?: 'active' | 'closed' | 'archived';
    awaitingResponse?: boolean;
  }>({ status: 'active' });
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchUnreadCount();

    // Poll for unread count every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch('/api/sms/conversations?status=active&awaitingResponse=true');
      if (response.ok) {
        const data = await response.json();
        const count = data.conversations?.reduce(
          (sum: number, conv: any) => sum + conv.unread_count,
          0
        ) || 0;
        setUnreadCount(count);
      }
    } catch (err) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Failed to fetch unread count');
    }
  };

  const handleSelectConversation = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    setViewMode('conversations');
    fetchUnreadCount(); // Refresh unread count after viewing conversation
  };

  const handleNewMessage = () => {
    setViewMode('compose');
    setSelectedConversationId(null);
  };

  const handleComposeSuccess = () => {
    setViewMode('conversations');
    fetchUnreadCount();
  };

  const handleComposeCancel = () => {
    setViewMode('conversations');
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Page Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-900">SMS Inbox</h1>
            {unreadCount > 0 && (
              <span className="inline-flex items-center justify-center px-3 py-1 text-sm font-bold text-white bg-blue-600 rounded-full">
                {unreadCount} unread
              </span>
            )}
          </div>

          <button
            onClick={handleNewMessage}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            New Message
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-4 mt-4">
          <button
            onClick={() => setFilters({ status: 'active' })}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              filters.status === 'active' && !filters.awaitingResponse
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            All Active
          </button>
          <button
            onClick={() => setFilters({ status: 'active', awaitingResponse: true })}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              filters.awaitingResponse
                ? 'bg-orange-100 text-orange-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Needs Response
          </button>
          <button
            onClick={() => setFilters({ status: 'closed' })}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              filters.status === 'closed'
                ? 'bg-gray-200 text-gray-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Closed
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <div className="h-full grid grid-cols-12 gap-0">
          {/* Conversations List - Left Sidebar */}
          <div className="col-span-4 border-r border-gray-200 overflow-hidden">
            <ConversationList
              onSelectConversation={handleSelectConversation}
              selectedConversationId={selectedConversationId || undefined}
              filters={filters}
            />
          </div>

          {/* Main Content Area */}
          <div className="col-span-8 overflow-hidden">
            {viewMode === 'compose' ? (
              <div className="h-full overflow-y-auto p-6">
                <SMSComposer
                  onSuccess={handleComposeSuccess}
                  onCancel={handleComposeCancel}
                />
              </div>
            ) : selectedConversationId ? (
              <ConversationThread
                conversationId={selectedConversationId}
                onSendMessage={fetchUnreadCount}
              />
            ) : (
              <div className="h-full flex items-center justify-center bg-gray-50">
                <div className="text-center text-gray-500">
                  <svg
                    className="w-24 h-24 mx-auto mb-4 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                  <h3 className="text-xl font-medium text-gray-900 mb-2">
                    Select a conversation
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Choose a conversation from the list to view messages
                  </p>
                  <button
                    onClick={handleNewMessage}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                    Start New Conversation
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Info Panel - Bottom */}
      <div className="bg-blue-50 border-t border-blue-200 px-6 py-3">
        <div className="flex items-center gap-2 text-sm text-blue-800">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
          <span>
            <strong>Twilio Webhook:</strong> Configure in Twilio console:{' '}
            <code className="px-2 py-1 bg-blue-100 rounded text-xs">
              https://yourdomain.com/api/sms/webhook
            </code>
          </span>
        </div>
      </div>
    </div>
  );
}
