import { logger } from '@/lib/logger';
/**
 * Service Worker Registration Utility
 * Registers and manages the service worker for offline functionality
 */

/**
 * Register service worker
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined') {
    return null; // Not in browser
  }

  if (!('serviceWorker' in navigator)) {
    logger.warn('Service workers are not supported in this browser');
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });

    if (process.env.NODE_ENV === 'development') { logger.debug({ data: registration.scope }, '[SW] Service worker registered successfully:'); };

    // Check for updates
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;

      if (newWorker) {
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            if (process.env.NODE_ENV === 'development') { logger.debug('[SW] New service worker available'); };
            // Optionally notify user to reload
            if (typeof window !== 'undefined') {
              window.dispatchEvent(
                new CustomEvent('sw-update-available', {
                  detail: { registration },
                })
              );
            }
          }
        });
      }
    });

    // Check for updates periodically (every hour)
    setInterval(() => {
      registration.update();
    }, 60 * 60 * 1000);

    return registration;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, '[SW] Service worker registration failed');
    return null;
  }
}

/**
 * Unregister service worker (for testing/debugging)
 */
export async function unregisterServiceWorker(): Promise<boolean> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }

  try {
    const registrations = await navigator.serviceWorker.getRegistrations();

    for (const registration of registrations) {
      await registration.unregister();
    }

    if (process.env.NODE_ENV === 'development') { logger.debug('[SW] Service worker unregistered'); };
    return true;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, '[SW] Failed to unregister service worker');
    return false;
  }
}

/**
 * Send message to service worker
 */
export function sendMessageToServiceWorker(message: any): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  navigator.serviceWorker.controller?.postMessage(message);
}

/**
 * Skip waiting for new service worker
 */
export function skipWaitingServiceWorker(): void {
  sendMessageToServiceWorker({ type: 'SKIP_WAITING' });
}

/**
 * Trigger sync manually
 */
export function triggerSync(): void {
  sendMessageToServiceWorker({ type: 'SYNC_NOW' });
}

/**
 * Check if service worker is ready
 */
export async function isServiceWorkerReady(): Promise<boolean> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }

  try {
    await navigator.serviceWorker.ready;
    return true;
  } catch {
    return false;
  }
}
