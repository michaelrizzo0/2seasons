'use client';

/**
 * Offline Status Indicator
 * Shows connection status and pending sync items for field technicians
 */

import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { WifiOff, Wifi, Clock, Camera, AlertCircle } from 'lucide-react';

export function OfflineIndicator() {
  const { isOnline, isServiceWorkerReady, pendingActions, pendingPhotos } = useOnlineStatus();

  const hasPendingItems = pendingActions > 0 || pendingPhotos > 0;

  if (isOnline && !hasPendingItems) {
    return null; // Hide when online and no pending items
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {/* Main Status Card */}
      <div
        className={`
          rounded-xl p-4 shadow-lg backdrop-blur-md
          ${
            !isOnline
              ? 'bg-red-500/20 border border-red-500/30'
              : 'bg-blue-500/20 border border-blue-500/30'
          }
        `}
      >
        <div className="flex items-center gap-3">
          {/* Connection Icon */}
          <div
            className={`
              p-2 rounded-full
              ${
                !isOnline
                  ? 'bg-red-500/30 text-red-600'
                  : 'bg-blue-500/30 text-blue-600'
              }
            `}
          >
            {!isOnline ? (
              <WifiOff className="w-5 h-5" />
            ) : (
              <Wifi className="w-5 h-5" />
            )}
          </div>

          {/* Status Text */}
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white">
              {!isOnline ? 'Working Offline' : 'Syncing...'}
            </div>
            <div className="text-xs text-white/70">
              {!isOnline
                ? 'Changes will sync when online'
                : 'Uploading pending changes'}
            </div>
          </div>
        </div>

        {/* Pending Items */}
        {hasPendingItems && (
          <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
            {pendingActions > 0 && (
              <div className="flex items-center gap-2 text-sm text-white/90">
                <Clock className="w-4 h-4" />
                <span>
                  {pendingActions} action{pendingActions !== 1 ? 's' : ''} pending
                </span>
              </div>
            )}
            {pendingPhotos > 0 && (
              <div className="flex items-center gap-2 text-sm text-white/90">
                <Camera className="w-4 h-4" />
                <span>
                  {pendingPhotos} photo{pendingPhotos !== 1 ? 's' : ''} queued
                </span>
              </div>
            )}
          </div>
        )}

        {/* Service Worker Warning */}
        {!isServiceWorkerReady && (
          <div className="mt-3 pt-3 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs text-yellow-200">
              <AlertCircle className="w-4 h-4" />
              <span>Offline mode not ready</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
