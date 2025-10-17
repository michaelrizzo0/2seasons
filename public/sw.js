/**
 * Service Worker for Employee Portal Offline Mode
 * Enables offline functionality for field technicians
 */

const CACHE_VERSION = 'v1';
const CACHE_NAME = `2seasons-${CACHE_VERSION}`;

// Assets to cache immediately on install
const STATIC_ASSETS = [
  '/',
  '/employee',
  '/offline',
  '/manifest.json',
];

// API routes to cache (for future use in filtering strategy)
// const API_CACHE_PATTERNS = [
//   /\/api\/employee\/bookings/,
//   /\/api\/employee\/customers/,
//   /\/api\/employee\/profile/,
// ];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching static assets');
      return cache.addAll(STATIC_ASSETS);
    })
  );

  // Force immediate activation
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');

  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[SW] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );

  // Take control immediately
  return self.clients.claim();
});

// Fetch event - network first, fallback to cache
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests
  if (url.origin !== self.location.origin) {
    return;
  }

  // Handle API requests with network-first strategy
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      networkFirstStrategy(request)
    );
    return;
  }

  // Handle static assets with cache-first strategy
  event.respondWith(
    cacheFirstStrategy(request)
  );
});

/**
 * Network-first strategy for API calls
 * Try network first, fallback to cache if offline
 */
async function networkFirstStrategy(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    // Try network first
    const networkResponse = await fetch(request);

    // Cache successful responses (200-299)
    if (networkResponse.ok) {
      // Only cache GET requests
      if (request.method === 'GET') {
        cache.put(request, networkResponse.clone());
      }
    }

    return networkResponse;
  } catch {
    // Network failed, try cache
    console.log('[SW] Network failed, falling back to cache:', request.url);
    const cachedResponse = await cache.match(request);

    if (cachedResponse) {
      return cachedResponse;
    }

    // Return offline page for navigation requests
    if (request.mode === 'navigate') {
      const offlineResponse = await cache.match('/offline');
      if (offlineResponse) {
        return offlineResponse;
      }
    }

    // No cache available
    return new Response('Offline - No cached data available', {
      status: 503,
      statusText: 'Service Unavailable',
      headers: new Headers({
        'Content-Type': 'text/plain',
      }),
    });
  }
}

/**
 * Cache-first strategy for static assets
 * Try cache first, fallback to network
 */
async function cacheFirstStrategy(request) {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(request);

  if (cachedResponse) {
    return cachedResponse;
  }

  // Not in cache, fetch from network
  try {
    const networkResponse = await fetch(request);

    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch {
    console.log('[SW] Failed to fetch:', request.url);

    // Return offline page for navigation requests
    if (request.mode === 'navigate') {
      const offlineResponse = await cache.match('/offline');
      if (offlineResponse) {
        return offlineResponse;
      }
    }

    return new Response('Offline', {
      status: 503,
      statusText: 'Service Unavailable',
    });
  }
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered:', event.tag);

  if (event.tag === 'sync-offline-actions') {
    event.waitUntil(syncOfflineActions());
  }

  if (event.tag.startsWith('upload-photo-')) {
    const photoId = event.tag.replace('upload-photo-', '');
    event.waitUntil(uploadPhoto(photoId));
  }
});

/**
 * Sync offline actions when connection is restored
 */
async function syncOfflineActions() {
  console.log('[SW] Syncing offline actions...');

  try {
    // Get pending actions from IndexedDB
    const db = await openDatabase();
    const actions = await getOfflineActions(db);

    console.log(`[SW] Found ${actions.length} pending actions`);

    for (const action of actions) {
      try {
        // Execute the action
        const response = await fetch(action.url, {
          method: action.method,
          headers: action.headers,
          body: action.body,
        });

        if (response.ok) {
          // Remove from queue on success
          await removeOfflineAction(db, action.id);
          console.log('[SW] Synced action:', action.id);
        }
      } catch (error) {
        console.error('[SW] Failed to sync action:', action.id, error);
      }
    }
  } catch (error) {
    console.error('[SW] Sync failed:', error);
  }
}

/**
 * Upload queued photo
 */
async function uploadPhoto(photoId) {
  console.log('[SW] Uploading photo:', photoId);

  try {
    const db = await openDatabase();
    const photo = await getQueuedPhoto(db, photoId);

    if (!photo) {
      console.log('[SW] Photo not found in queue:', photoId);
      return;
    }

    // Upload photo
    const formData = new FormData();
    formData.append('photo', photo.blob, photo.filename);
    formData.append('booking_id', photo.booking_id);

    const response = await fetch('/api/employee/photos/upload', {
      method: 'POST',
      body: formData,
      headers: photo.headers,
    });

    if (response.ok) {
      // Remove from queue
      await removeQueuedPhoto(db, photoId);
      console.log('[SW] Photo uploaded:', photoId);

      // Notify clients
      const clients = await self.clients.matchAll();
      clients.forEach(client => {
        client.postMessage({
          type: 'PHOTO_UPLOADED',
          photoId,
        });
      });
    }
  } catch (error) {
    console.error('[SW] Photo upload failed:', photoId, error);
  }
}

/**
 * IndexedDB helpers
 */
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('2seasonsOffline', 1);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains('actions')) {
        db.createObjectStore('actions', { keyPath: 'id', autoIncrement: true });
      }

      if (!db.objectStoreNames.contains('photos')) {
        db.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
      }
    };
  });
}

function getOfflineActions(db) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['actions'], 'readonly');
    const store = transaction.objectStore('actions');
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function removeOfflineAction(db, id) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['actions'], 'readwrite');
    const store = transaction.objectStore('actions');
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function getQueuedPhoto(db, id) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['photos'], 'readonly');
    const store = transaction.objectStore('photos');
    const request = store.get(parseInt(id));

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function removeQueuedPhoto(db, id) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['photos'], 'readwrite');
    const store = transaction.objectStore('photos');
    const request = store.delete(parseInt(id));

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// Message handler for communication with clients
self.addEventListener('message', (event) => {
  console.log('[SW] Message received:', event.data);

  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data && event.data.type === 'SYNC_NOW') {
    self.registration.sync.register('sync-offline-actions');
  }
});
