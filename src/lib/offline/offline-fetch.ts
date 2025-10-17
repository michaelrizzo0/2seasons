/**
 * Offline Fetch Helper
 * Wraps fetch to automatically queue requests when offline
 */

import { queueOfflineAction } from './storage';
import { logger } from '@/lib/logger';

/**
 * Check if online
 */
export function isOnline(): boolean {
  return typeof window !== 'undefined' && navigator.onLine;
}

/**
 * Fetch wrapper that queues requests when offline
 */
export async function offlineFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  // If online, use regular fetch
  if (isOnline()) {
    return fetch(url, options);
  }

  // If offline and GET request, try service worker cache
  if (!options.method || options.method === 'GET') {
    try {
      return await fetch(url, options);
    } catch (error) {
      throw new Error('This resource is not available offline');
    }
  }

  // For POST/PUT/DELETE requests, queue the action
  if (process.env.NODE_ENV === 'development') { logger.debug({ data: options.method, url }, '[Offline] Queueing request:'); };

  try {
    // Extract headers
    const headers: Record<string, string> = {};
    if (options.headers) {
      if (options.headers instanceof Headers) {
        options.headers.forEach((value, key) => {
          headers[key] = value;
        });
      } else if (Array.isArray(options.headers)) {
        options.headers.forEach(([key, value]) => {
          headers[key] = value;
        });
      } else {
        Object.assign(headers, options.headers);
      }
    }

    // Queue the action
    await queueOfflineAction({
      url,
      method: options.method || 'GET',
      headers,
      body: options.body ? String(options.body) : undefined,
      timestamp: Date.now(),
      retryCount: 0,
    });

    // Return a mock successful response
    return new Response(
      JSON.stringify({
        success: true,
        offline: true,
        message: 'Action queued for sync',
      }),
      {
        status: 202, // Accepted
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, '[Offline] Failed to queue action');
    throw new Error('Failed to queue offline action');
  }
}

/**
 * Create offline-aware fetch wrapper for API calls
 */
export function createOfflineAwareFetch() {
  return async (url: string, options: RequestInit = {}): Promise<Response> => {
    // Only intercept API calls
    if (url.startsWith('/api/')) {
      return offlineFetch(url, options);
    }

    // Use regular fetch for other requests
    return fetch(url, options);
  };
}
