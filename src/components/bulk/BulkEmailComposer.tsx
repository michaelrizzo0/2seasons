"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface BulkEmailComposerProps {
  selectedRecords: string[];
  entityType: 'customers' | 'bookings' | 'invoices';
  onComplete: (operationId: string) => void;
  onCancel: () => void;
}

export default function BulkEmailComposer({
  selectedRecords,
  entityType,
  onComplete,
  onCancel
}: BulkEmailComposerProps) {
  const { showToast } = useToast();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableVariables = [
    { key: 'first_name', label: 'First Name' },
    { key: 'last_name', label: 'Last Name' },
    { key: 'email', label: 'Email' }
  ];

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('email-body') as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newBody = body.substring(0, start) + `{{${variable}}}` + body.substring(end);
      setBody(newBody);

      // Set cursor position after inserted variable
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + variable.length + 4, start + variable.length + 4);
      }, 0);
    } else {
      setBody(body + `{{${variable}}}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!subject.trim()) {
      showToast("Please enter an email subject", "error");
      return;
    }

    if (!body.trim()) {
      showToast("Please enter an email body", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/bulk/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          recipientIds: selectedRecords,
          entityType,
          subject,
          body
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to start bulk email operation');
      }

      showToast(`Bulk email operation started for ${selectedRecords.length} recipients`, "success");
      onComplete(data.operationId);
    } catch (error: any) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error starting bulk email');
      showToast(error.message || "Failed to start bulk email operation", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="glass rounded-xl2 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-2xl font-semibold">Compose Bulk Email</h2>
          <p className="text-white/60 mt-1">
            Sending to {selectedRecords.length} {selectedRecords.length === 1 ? 'recipient' : 'recipients'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Subject */}
          <div>
            <label htmlFor="email-subject" className="block text-sm font-medium mb-2">
              Subject *
            </label>
            <input
              id="email-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Enter email subject"
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              required
            />
          </div>

          {/* Variables */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Insert Variables
            </label>
            <div className="flex flex-wrap gap-2">
              {availableVariables.map(variable => (
                <button
                  key={variable.key}
                  type="button"
                  onClick={() => insertVariable(variable.key)}
                  className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 text-blue-300 rounded-lg text-sm transition"
                >
                  {variable.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-white/50 mt-2">
              Click a variable to insert it into the email body. Variables will be replaced with actual values for each recipient.
            </p>
          </div>

          {/* Body */}
          <div>
            <label htmlFor="email-body" className="block text-sm font-medium mb-2">
              Email Body *
            </label>
            <textarea
              id="email-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Enter email body... Use variables like {{first_name}} to personalize"
              rows={12}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-none font-mono text-sm"
              required
            />
          </div>

          {/* Preview */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Preview (with sample data)
            </label>
            <div className="glass rounded-lg p-4 space-y-3">
              <div className="border-b border-white/10 pb-2">
                <p className="text-xs text-white/50">Subject:</p>
                <p className="font-medium">{subject || 'No subject'}</p>
              </div>
              <div>
                <p className="text-xs text-white/50 mb-2">Body:</p>
                <div className="text-sm text-white/80 whitespace-pre-wrap">
                  {body
                    .replace(/\{\{first_name\}\}/g, 'John')
                    .replace(/\{\{last_name\}\}/g, 'Doe')
                    .replace(/\{\{email\}\}/g, 'john.doe@example.com')
                    || 'No body'}
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Sending...' : `Send to ${selectedRecords.length} Recipients`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
