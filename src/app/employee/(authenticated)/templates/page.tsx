'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { logger } from '@/lib/logger';
import {
  EnvelopeIcon,
  PlusIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';

interface EmailTemplate {
  id: string;
  name: string;
  description: string;
  subject: string;
  category: string;
  status: string;
  is_system: boolean;
  use_count: number;
  created_at: string;
}

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadTemplates();
  }, [filter]);

  async function loadTemplates() {
    try {
      setLoading(true);
      const filterParam = filter !== 'all' ? `?category=${filter}` : '';
      const response = await fetch(`/api/employee/templates${filterParam}`);
      if (!response.ok) throw new Error('Failed to load templates');

      const data = await response.json();
      setTemplates(data.templates);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(templateId: string) {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      const response = await fetch(`/api/employee/templates/${templateId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete');
      }

      await loadTemplates();
      alert('Template deleted successfully');
    } catch (error: any) {
      alert(`Failed to delete template: ${error.message}`);
    }
  }

  function getCategoryBadge(category: string) {
    const colors: Record<string, string> = {
      booking: 'bg-blue-100 text-blue-800',
      invoice: 'bg-green-100 text-green-800',
      marketing: 'bg-purple-100 text-purple-800',
      notification: 'bg-yellow-100 text-yellow-800',
      subscription: 'bg-pink-100 text-pink-800',
      system: 'bg-gray-100 text-gray-800',
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[category] || colors.system}`}>
        {category}
      </span>
    );
  }

  function getStatusBadge(status: string) {
    const colors: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-800',
      active: 'bg-green-100 text-green-800',
      archived: 'bg-red-100 text-red-800',
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || colors.draft}`}>
        {status}
      </span>
    );
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Email Templates</h1>
          <p className="text-gray-600 mt-2">Manage and customize email templates</p>
        </div>
        <button
          onClick={() => router.push('/employee/templates/new')}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
        >
          <PlusIcon className="h-5 w-5" />
          New Template
        </button>
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-2">
        {[
          { value: 'all', label: 'All' },
          { value: 'booking', label: 'Booking' },
          { value: 'invoice', label: 'Invoice' },
          { value: 'marketing', label: 'Marketing' },
          { value: 'notification', label: 'Notification' },
          { value: 'subscription', label: 'Subscription' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === f.value
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.length === 0 ? (
          <div className="col-span-full text-center py-12 text-gray-500">
            No templates found
          </div>
        ) : (
          templates.map((template) => (
            <div
              key={template.id}
              className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <EnvelopeIcon className="h-6 w-6 text-gray-400" />
                  <h3 className="font-semibold text-gray-900">{template.name}</h3>
                </div>
                {template.is_system && (
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                    System
                  </span>
                )}
              </div>

              <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                {template.description || 'No description'}
              </p>

              <div className="flex items-center gap-2 mb-4">
                {getCategoryBadge(template.category)}
                {getStatusBadge(template.status)}
              </div>

              <div className="text-xs text-gray-500 mb-4">
                <div><strong>Subject:</strong> {template.subject}</div>
                <div className="mt-1"><strong>Uses:</strong> {template.use_count}</div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => router.push(`/employee/templates/${template.id}`)}
                  className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 text-sm font-medium"
                >
                  <EyeIcon className="h-4 w-4" />
                  View
                </button>
                <button
                  onClick={() => router.push(`/employee/templates/${template.id}/edit`)}
                  className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-gray-50 text-gray-600 rounded hover:bg-gray-100 text-sm font-medium"
                >
                  <PencilIcon className="h-4 w-4" />
                  Edit
                </button>
                {!template.is_system && (
                  <button
                    onClick={() => handleDelete(template.id)}
                    className="px-3 py-2 bg-red-50 text-red-600 rounded hover:bg-red-100"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
