'use client';

/**
 * Sync Status Component
 * Displays detailed sync status and allows manual triggering
 */

import { useState, useEffect, memo } from 'react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { RefreshCcw, CheckCircle, Clock, Camera, AlertCircle } from 'lucide-react';
import { triggerSync } from '@/lib/offline/sw-registration';
import { logger } from '@/lib/logger';
import {
  getOfflineActions,
  getQueuedPhotos,
  type OfflineAction,
  type QueuedPhoto,
} from '@/lib/offline/storage';

export const SyncStatus = memo(function SyncStatus() {
  const { isOnline, isServiceWorkerReady, pendingActions, pendingPhotos } =
    useOnlineStatus();
  const [isSyncing, setIsSyncing] = useState(false);
  const [actions, setActions] = useState<OfflineAction[]>([]);
  const [photos, setPhotos] = useState<QueuedPhoto[]>([]);
  const [showDetails, setShowDetails] = useState(false);

  // Load detailed data
  useEffect(() => {
    const loadDetails = async () => {
      if (showDetails) {
        try {
          const [actionsData, photosData] = await Promise.all([
            getOfflineActions(),
            getQueuedPhotos(),
          ]);
          setActions(actionsData);
          setPhotos(photosData);
        } catch (error) {
          logger.error({ error: error.message || error, stack: error.stack }, 'Failed to load sync details');
        }
      }
    };

    loadDetails();
  }, [showDetails, pendingActions, pendingPhotos]);

  const handleSync = async () => {
    if (!isOnline || isSyncing) return;

    setIsSyncing(true);
    try {
      triggerSync();
      // Wait a bit for sync to complete
      await new Promise((resolve) => setTimeout(resolve, 2000));
    } finally {
      setIsSyncing(false);
    }
  };

  const totalPending = pendingActions + pendingPhotos;

  if (totalPending === 0) {
    return (
      <div className="bg-green-500/20 backdrop-blur-md rounded-xl border border-green-500/30 p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-500/30 rounded-full">
            <CheckCircle className="w-5 h-5 text-green-600" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium text-white">All Synced</div>
            <div className="text-xs text-white/70">
              No pending changes
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Status Card */}
      <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/30 rounded-full">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="text-sm font-medium text-white">
                {totalPending} Pending Item{totalPending !== 1 ? 's' : ''}
              </div>
              <div className="text-xs text-white/70">
                {isOnline ? 'Ready to sync' : 'Waiting for connection'}
              </div>
            </div>
          </div>

          <button
            onClick={handleSync}
            disabled={!isOnline || isSyncing || !isServiceWorkerReady}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <RefreshCcw
              className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`}
            />
            {isSyncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/5 rounded-lg p-3 border border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4 text-blue-400" />
              <span className="text-xs text-white/70">Actions</span>
            </div>
            <div className="text-lg font-semibold text-white">
              {pendingActions}
            </div>
          </div>

          <div className="bg-white/5 rounded-lg p-3 border border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <Camera className="w-4 h-4 text-purple-400" />
              <span className="text-xs text-white/70">Photos</span>
            </div>
            <div className="text-lg font-semibold text-white">
              {pendingPhotos}
            </div>
          </div>
        </div>

        {/* Service Worker Status */}
        {!isServiceWorkerReady && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs text-yellow-200">
              <AlertCircle className="w-4 h-4" />
              <span>Offline mode initializing...</span>
            </div>
          </div>
        )}

        {/* Toggle Details */}
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="mt-4 w-full text-xs text-blue-400 hover:text-blue-300 transition-colors"
        >
          {showDetails ? 'Hide' : 'Show'} Details
        </button>
      </div>

      {/* Detailed View */}
      {showDetails && (
        <div className="space-y-3">
          {/* Pending Actions */}
          {actions.length > 0 && (
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-4">
              <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Pending Actions ({actions.length})
              </h3>
              <div className="space-y-2">
                {actions.slice(0, 5).map((action) => (
                  <div
                    key={action.id}
                    className="bg-white/5 rounded-lg p-3 border border-white/10"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {action.method} {new URL(action.url).pathname}
                        </div>
                        <div className="text-xs text-white/60 mt-1">
                          {new Date(action.timestamp).toLocaleString()}
                        </div>
                      </div>
                      {action.retryCount > 0 && (
                        <span className="ml-2 px-2 py-1 bg-yellow-500/20 text-yellow-300 text-xs rounded">
                          Retry {action.retryCount}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
                {actions.length > 5 && (
                  <div className="text-xs text-white/60 text-center pt-2">
                    +{actions.length - 5} more
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Queued Photos */}
          {photos.length > 0 && (
            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-4">
              <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                <Camera className="w-4 h-4" />
                Queued Photos ({photos.length})
              </h3>
              <div className="space-y-2">
                {photos.slice(0, 5).map((photo) => (
                  <div
                    key={photo.id}
                    className="bg-white/5 rounded-lg p-3 border border-white/10"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {photo.filename}
                        </div>
                        <div className="text-xs text-white/60 mt-1">
                          Booking: {photo.booking_id}
                        </div>
                        <div className="text-xs text-white/60">
                          {new Date(photo.timestamp).toLocaleString()}
                        </div>
                      </div>
                      <span className="ml-2 px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded whitespace-nowrap">
                        {(photo.blob.size / 1024).toFixed(0)} KB
                      </span>
                    </div>
                  </div>
                ))}
                {photos.length > 5 && (
                  <div className="text-xs text-white/60 text-center pt-2">
                    +{photos.length - 5} more
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
