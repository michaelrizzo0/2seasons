/**
 * useOnlineStatus Hook
 * Monitors browser online/offline status and service worker sync state
 */

import { useState, useEffect } from 'react';

export interface OnlineStatus {
  isOnline: boolean;
  isServiceWorkerReady: boolean;
  pendingActions: number;
  pendingPhotos: number;
}

export function useOnlineStatus(): OnlineStatus {
  const [isOnline, setIsOnline] = useState(true);
  const [isServiceWorkerReady, setIsServiceWorkerReady] = useState(false);
  const [pendingActions, setPendingActions] = useState(0);
  const [pendingPhotos, setPendingPhotos] = useState(0);

  useEffect(() => {
    // Initialize with current online status
    setIsOnline(navigator.onLine);

    // Check service worker status
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(() => {
        setIsServiceWorkerReady(true);
      });
    }

    // Listen for online/offline events
    const handleOnline = () => {
      setIsOnline(true);
      // Trigger sync when coming online
      if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
        navigator.serviceWorker.ready.then((registration) => {
          registration.sync.register('sync-offline-actions');
        });
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Poll for pending items count
    const updatePendingCounts = async () => {
      try {
        const { getStorageStats } = await import('@/lib/offline/storage');
        const stats = await getStorageStats();
        setPendingActions(stats.actions);
        setPendingPhotos(stats.photos);
      } catch (error) {
        // Ignore errors (IndexedDB might not be available)
      }
    };

    // Update immediately
    updatePendingCounts();

    // Poll every 5 seconds
    const interval = setInterval(updatePendingCounts, 5000);

    // Listen for service worker messages
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'PHOTO_UPLOADED') {
        updatePendingCounts();
      }
      if (event.data && event.data.type === 'ACTION_SYNCED') {
        updatePendingCounts();
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleMessage);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleMessage);
      }
    };
  }, []);

  return {
    isOnline,
    isServiceWorkerReady,
    pendingActions,
    pendingPhotos,
  };
}
