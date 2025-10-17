"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

interface BulkTagEditorProps {
  selectedRecords: string[];
  entityType: 'customers' | 'bookings';
  onComplete: (operationId: string) => void;
  onCancel: () => void;
}

const COMMON_TAGS = [
  'VIP',
  'High Priority',
  'Follow Up',
  'New Customer',
  'Recurring',
  'Commercial',
  'Residential',
  'Emergency',
  'Maintenance Plan',
  'Payment Plan'
];

export default function BulkTagEditor({
  selectedRecords,
  entityType,
  onComplete,
  onCancel
}: BulkTagEditorProps) {
  const { showToast } = useToast();
  const [action, setAction] = useState<'add' | 'remove'>('add');
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addTag = (tag: string) => {
    const trimmedTag = tag.trim();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      setTags([...tags, trimmedTag]);
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(newTag);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (tags.length === 0) {
      showToast("Please add at least one tag", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/bulk/tag', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          targetIds: selectedRecords,
          entityType,
          action,
          tags
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to start bulk tag operation');
      }

      showToast(
        `Bulk tag ${action} operation started for ${selectedRecords.length} ${entityType}`,
        "success"
      );
      onComplete(data.operationId);
    } catch (error: any) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error starting bulk tag operation');
      showToast(error.message || "Failed to start bulk tag operation", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="glass rounded-xl2 w-full max-w-2xl">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-2xl font-semibold">Bulk Tag Editor</h2>
          <p className="text-white/60 mt-1">
            Managing tags for {selectedRecords.length} {selectedRecords.length === 1 ? 'record' : 'records'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Action Selection */}
          <div>
            <label className="block text-sm font-medium mb-3">
              Action *
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="action"
                  value="add"
                  checked={action === 'add'}
                  onChange={(e) => setAction(e.target.value as 'add' | 'remove')}
                  className="w-4 h-4 text-blue-600"
                />
                <span>Add Tags</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="action"
                  value="remove"
                  checked={action === 'remove'}
                  onChange={(e) => setAction(e.target.value as 'add' | 'remove')}
                  className="w-4 h-4 text-blue-600"
                />
                <span>Remove Tags</span>
              </label>
            </div>
          </div>

          {/* Selected Tags */}
          {tags.length > 0 && (
            <div>
              <label className="block text-sm font-medium mb-2">
                Selected Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {tags.map(tag => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-500/20 border border-blue-500/30 text-blue-300 rounded-lg text-sm"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="hover:text-blue-100 transition"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Add Custom Tag */}
          <div>
            <label htmlFor="new-tag" className="block text-sm font-medium mb-2">
              Add Custom Tag
            </label>
            <div className="flex gap-2">
              <input
                id="new-tag"
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type and press Enter"
                className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
              <button
                type="button"
                onClick={() => addTag(newTag)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition"
              >
                Add
              </button>
            </div>
          </div>

          {/* Common Tags */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Common Tags
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_TAGS.map(tag => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => addTag(tag)}
                  disabled={tags.includes(tag)}
                  className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  + {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          {tags.length > 0 && (
            <div className="glass rounded-lg p-4">
              <p className="text-sm font-medium mb-2">Preview</p>
              <p className="text-sm text-white/70">
                {action === 'add' ? 'Adding' : 'Removing'} {tags.length} {tags.length === 1 ? 'tag' : 'tags'}{' '}
                {action === 'add' ? 'to' : 'from'} {selectedRecords.length}{' '}
                {selectedRecords.length === 1 ? 'record' : 'records'}:
              </p>
              <p className="text-sm text-blue-300 mt-1">
                {tags.join(', ')}
              </p>
            </div>
          )}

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
              disabled={isSubmitting || tags.length === 0}
            >
              {isSubmitting ? 'Processing...' : `${action === 'add' ? 'Add' : 'Remove'} Tags`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
