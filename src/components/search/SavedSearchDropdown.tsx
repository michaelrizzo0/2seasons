'use client';

import { useState, useEffect } from 'react';
import {
  BookmarkIcon,
  MagnifyingGlassIcon,
  StarIcon,
  TrashIcon,
  PencilIcon,
  PlayIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { logger } from '@/lib/logger';

interface SavedSearch {
  id: string;
  name: string;
  description: string | null;
  entity_type: string;
  filters: any;
  sort_by: string | null;
  sort_order: string | null;
  is_shared: boolean;
  is_favorite: boolean;
  use_count: number;
  employee_name: string;
}

interface SavedSearchDropdownProps {
  entityType: string;
  onSearchExecute: (search: SavedSearch, results: any[]) => void;
  onSaveSearch?: (name: string, description: string, filters: any) => void;
}

export default function SavedSearchDropdown({
  entityType,
  onSearchExecute,
  onSaveSearch,
}: SavedSearchDropdownProps) {
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  useEffect(() => {
    loadSearches();
  }, [entityType]);

  async function loadSearches() {
    try {
      setLoading(true);
      const response = await fetch(`/api/employee/saved-searches?entityType=${entityType}`);
      if (!response.ok) throw new Error('Failed to load searches');

      const data = await response.json();
      setSearches(data.searches || []);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load saved searches');
    } finally {
      setLoading(false);
    }
  }

  async function executeSearch(search: SavedSearch) {
    try {
      const response = await fetch(`/api/employee/saved-searches/${search.id}/execute`, {
        method: 'POST',
      });

      if (!response.ok) throw new Error('Failed to execute search');

      const data = await response.json();
      onSearchExecute(search, data.results);
      setShowDropdown(false);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to execute search');
      alert('Failed to execute search');
    }
  }

  async function toggleFavorite(search: SavedSearch) {
    try {
      const response = await fetch(`/api/employee/saved-searches/${search.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...search,
          isFavorite: !search.is_favorite,
        }),
      });

      if (!response.ok) throw new Error('Failed to update search');

      await loadSearches();
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to toggle favorite');
    }
  }

  async function deleteSearch(searchId: string) {
    if (!confirm('Are you sure you want to delete this saved search?')) return;

    try {
      const response = await fetch(`/api/employee/saved-searches/${searchId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete search');

      await loadSearches();
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to delete search');
      alert('Failed to delete search');
    }
  }

  const favoriteSearches = searches.filter(s => s.is_favorite);
  const regularSearches = searches.filter(s => !s.is_favorite);

  return (
    <div className="relative">
      {/* Dropdown Button */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
      >
        <BookmarkIcon className="h-5 w-5 text-gray-500" />
        <span className="text-sm font-medium text-gray-700">Saved Searches</span>
        {searches.length > 0 && (
          <span className="ml-1 px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full">
            {searches.length}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {showDropdown && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowDropdown(false)}
          />
          <div className="absolute right-0 mt-2 w-96 bg-white border border-gray-200 rounded-lg shadow-lg z-20 max-h-96 overflow-y-auto">
            <div className="p-3 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Saved Searches</h3>
                {onSaveSearch && (
                  <button
                    onClick={() => {
                      setShowSaveDialog(true);
                      setShowDropdown(false);
                    }}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    + Save Current
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center text-gray-500">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : searches.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <BookmarkIcon className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No saved searches yet</p>
                {onSaveSearch && (
                  <button
                    onClick={() => {
                      setShowSaveDialog(true);
                      setShowDropdown(false);
                    }}
                    className="mt-2 text-sm text-blue-600 hover:text-blue-800"
                  >
                    Save your first search
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {favoriteSearches.length > 0 && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">
                      Favorites
                    </div>
                    {favoriteSearches.map(search => (
                      <SearchItem
                        key={search.id}
                        search={search}
                        onExecute={executeSearch}
                        onToggleFavorite={toggleFavorite}
                        onDelete={deleteSearch}
                      />
                    ))}
                  </div>
                )}

                {regularSearches.length > 0 && (
                  <div className="p-2">
                    {favoriteSearches.length > 0 && (
                      <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">
                        All Searches
                      </div>
                    )}
                    {regularSearches.map(search => (
                      <SearchItem
                        key={search.id}
                        search={search}
                        onExecute={executeSearch}
                        onToggleFavorite={toggleFavorite}
                        onDelete={deleteSearch}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function SearchItem({
  search,
  onExecute,
  onToggleFavorite,
  onDelete,
}: {
  search: SavedSearch;
  onExecute: (search: SavedSearch) => void;
  onToggleFavorite: (search: SavedSearch) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="group flex items-center gap-2 px-2 py-2 rounded hover:bg-gray-50">
      <button
        onClick={() => onExecute(search)}
        className="flex-1 flex items-start gap-2 text-left"
      >
        <PlayIcon className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm text-gray-900 truncate">
            {search.name}
          </div>
          {search.description && (
            <div className="text-xs text-gray-500 truncate">
              {search.description}
            </div>
          )}
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-gray-400">
              Used {search.use_count} times
            </span>
            {search.is_shared && (
              <span className="text-xs text-blue-600">Shared</span>
            )}
          </div>
        </div>
      </button>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(search);
          }}
          className="p-1 hover:bg-gray-200 rounded"
        >
          {search.is_favorite ? (
            <StarIconSolid className="h-4 w-4 text-yellow-500" />
          ) : (
            <StarIcon className="h-4 w-4 text-gray-400" />
          )}
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(search.id);
          }}
          className="p-1 hover:bg-gray-200 rounded"
        >
          <TrashIcon className="h-4 w-4 text-gray-400 hover:text-red-600" />
        </button>
      </div>
    </div>
  );
}
