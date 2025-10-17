# Employee Portal Offline Mode

Complete offline functionality for field technicians to work without internet connection.

## Overview

The Employee Portal Offline Mode enables field technicians to access bookings, customer data, and perform actions even when internet connectivity is poor or unavailable. All actions are automatically queued and synced when connection is restored.

## Features

### 1. Service Worker with Cache Strategies

**Location:** `/public/sw.js`

Implements two caching strategies:

- **Network-First (API Calls):** Tries network first, falls back to cache if offline
- **Cache-First (Static Assets):** Uses cache first for faster performance

```javascript
// Network-first for API calls
if (url.pathname.startsWith('/api/')) {
  event.respondWith(networkFirstStrategy(request));
}

// Cache-first for static assets
event.respondWith(cacheFirstStrategy(request));
```

### 2. IndexedDB Storage

**Location:** `/src/lib/offline/storage.ts`

Four object stores for offline data:

- **actions:** Queued API calls (POST/PUT/DELETE)
- **photos:** Queued photo uploads with blob data
- **bookings:** Cached booking data for offline access
- **customers:** Cached customer data for offline access

#### Key Functions

```typescript
// Queue offline action
await queueOfflineAction({
  url: '/api/employee/bookings/update',
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
  timestamp: Date.now(),
  retryCount: 0,
});

// Queue photo for upload
await queuePhoto({
  blob: photoBlob,
  filename: 'photo.jpg',
  booking_id: bookingId,
  headers: authHeaders,
  timestamp: Date.now(),
});

// Cache booking for offline access
await cacheBooking(bookingData);

// Get cached data
const booking = await getCachedBooking(bookingId);
const customer = await getCachedCustomer(customerId);
```

### 3. Background Sync

**Service Worker Integration**

Automatically syncs queued items when connection is restored:

```javascript
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-offline-actions') {
    event.waitUntil(syncOfflineActions());
  }

  if (event.tag.startsWith('upload-photo-')) {
    const photoId = event.tag.replace('upload-photo-', '');
    event.waitUntil(uploadPhoto(photoId));
  }
});
```

### 4. Online/Offline Detection

**Hook:** `/src/hooks/useOnlineStatus.ts`

React hook that monitors connection status and pending items:

```typescript
const {
  isOnline,
  isServiceWorkerReady,
  pendingActions,
  pendingPhotos
} = useOnlineStatus();
```

Features:
- Listens to browser online/offline events
- Triggers sync when coming back online
- Polls IndexedDB for pending item counts
- Receives service worker messages

### 5. Offline Indicator

**Component:** `/src/components/offline/OfflineIndicator.tsx`

Bottom-right floating indicator that shows:
- Connection status (online/offline)
- Number of pending actions
- Number of queued photos
- Service worker readiness

Automatically hides when online with no pending items.

### 6. Sync Status Dashboard

**Page:** `/src/app/employee/(authenticated)/sync/page.tsx`
**Component:** `/src/components/offline/SyncStatus.tsx`

Detailed view showing:
- Connection status
- Pending actions with retry counts
- Queued photos with file sizes
- Manual sync button
- Educational content about offline mode

### 7. Offline Fetch Wrapper

**Location:** `/src/lib/offline/offline-fetch.ts`

Helper function that automatically queues requests when offline:

```typescript
import { offlineFetch } from '@/lib/offline/offline-fetch';

// Automatically handles offline queueing
const response = await offlineFetch('/api/employee/bookings/update', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(updateData),
});

// Returns mock 202 Accepted response when offline
if (response.status === 202) {
  // Action queued for sync
}
```

### 8. Service Worker Registration

**Location:** `/src/lib/offline/sw-registration.ts`

Utilities for managing service worker lifecycle:

```typescript
import { registerServiceWorker, triggerSync } from '@/lib/offline/sw-registration';

// Register on app load
await registerServiceWorker();

// Manually trigger sync
triggerSync();

// Skip waiting for new SW
skipWaitingServiceWorker();

// Check if ready
const ready = await isServiceWorkerReady();
```

## Implementation in Employee Layout

**Location:** `/src/app/employee/(authenticated)/layout.tsx`

```typescript
import { OfflineIndicator } from '@/components/offline/OfflineIndicator';
import { registerServiceWorker } from '@/lib/offline/sw-registration';

export default function AuthenticatedLayout({ children }) {
  // Register service worker on mount
  useEffect(() => {
    if (isAuthenticated) {
      registerServiceWorker();
    }
  }, [isAuthenticated]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* ... */}
      <OfflineIndicator />
    </div>
  );
}
```

## User Experience

### When Offline

1. **Visual Indicator:** Bottom-right indicator shows "Working Offline"
2. **Actions Queue:** All POST/PUT/DELETE requests are queued automatically
3. **Photos Queue:** Photo uploads are stored locally with blob data
4. **Cache Access:** Recent bookings and customer data remain accessible
5. **Feedback:** User receives confirmation that actions will sync

### When Coming Online

1. **Auto Sync:** Background sync automatically triggered
2. **Progress:** Offline indicator shows "Syncing..." with pending counts
3. **Completion:** Indicator disappears when all items synced
4. **Notifications:** Service worker posts messages to clients on completion

### Offline Page

**Location:** `/src/app/offline/page.tsx`

Displayed when user navigates to a page that isn't cached:
- Friendly offline message
- Connection status indicator
- "Try Again" button to reload
- "Go to Dashboard" link for cached page
- Tips for working offline

## Best Practices for Developers

### 1. Caching Important Data

```typescript
import { cacheBooking, cacheCustomer } from '@/lib/offline/storage';

// Cache data after fetching
const booking = await fetchBooking(id);
await cacheBooking(booking);

// Cache customer data
const customer = await fetchCustomer(customerId);
await cacheCustomer(customer);
```

### 2. Using Offline Fetch

```typescript
import { offlineFetch } from '@/lib/offline/offline-fetch';

// Use for API calls that should work offline
const response = await offlineFetch('/api/employee/bookings/complete', {
  method: 'POST',
  body: JSON.stringify({ booking_id: id }),
  headers: { 'Content-Type': 'application/json' },
});

// Check if queued
if (response.status === 202) {
  const data = await response.json();
  console.log(data.message); // "Action queued for sync"
}
```

### 3. Photo Uploads

```typescript
import { queuePhoto } from '@/lib/offline/storage';

// Queue photo when offline
if (!navigator.onLine) {
  await queuePhoto({
    blob: photoBlob,
    filename: file.name,
    booking_id: bookingId,
    headers: { Authorization: `Bearer ${token}` },
    timestamp: Date.now(),
  });

  // Show success message
  toast.success('Photo queued for upload');

  // Register background sync
  if ('serviceWorker' in navigator && 'sync' in ServiceWorkerRegistration.prototype) {
    const registration = await navigator.serviceWorker.ready;
    await registration.sync.register(`upload-photo-${photoId}`);
  }
}
```

### 4. Checking Online Status

```typescript
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

function MyComponent() {
  const { isOnline, pendingActions, pendingPhotos } = useOnlineStatus();

  return (
    <div>
      {!isOnline && (
        <div className="offline-warning">
          Working offline. {pendingActions} actions pending.
        </div>
      )}
    </div>
  );
}
```

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Employee Portal                             │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    React App                             │   │
│  │                                                           │   │
│  │  ┌──────────────┐    ┌──────────────┐    ┌──────────┐  │   │
│  │  │ useOnline    │    │  Offline     │    │  Sync    │  │   │
│  │  │ Status Hook  │◄───┤  Indicator   │    │  Status  │  │   │
│  │  └──────┬───────┘    └──────────────┘    └────┬─────┘  │   │
│  │         │                                      │         │   │
│  │         └──────────────────┬──────────────────┘         │   │
│  │                            │                             │   │
│  │                    ┌───────▼────────┐                   │   │
│  │                    │  IndexedDB      │                   │   │
│  │                    │  Storage Lib    │                   │   │
│  │                    └───────┬────────┘                    │   │
│  └────────────────────────────┼──────────────────────────┘   │
│                                │                               │
│  ┌─────────────────────────────▼──────────────────────────┐   │
│  │              Service Worker (sw.js)                     │   │
│  │                                                          │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │   │
│  │  │   Network    │  │    Cache     │  │  Background  │ │   │
│  │  │   First      │  │    First     │  │     Sync     │ │   │
│  │  │   Strategy   │  │   Strategy   │  │              │ │   │
│  │  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘ │   │
│  │         │                 │                  │          │   │
│  │         └────────┬────────┴──────────────────┘          │   │
│  │                  │                                       │   │
│  └──────────────────┼───────────────────────────────────┘   │
│                     │                                         │
└─────────────────────┼─────────────────────────────────────┘
                      │
            ┌─────────▼──────────┐
            │    Cache Storage   │
            │    IndexedDB       │
            └────────────────────┘
```

## Testing Offline Mode

### Chrome DevTools

1. Open DevTools (F12)
2. Go to "Application" tab
3. Click "Service Workers"
4. Check "Offline" checkbox
5. Navigate the app to test offline behavior

### Manual Testing

1. Load the employee portal
2. Navigate to a booking page (caches data)
3. Open Chrome DevTools → Network tab
4. Select "Offline" from throttling dropdown
5. Try to update booking status
6. Check `/employee/sync` page for queued actions
7. Go back online
8. Watch items sync automatically

### Testing Background Sync

```javascript
// In browser console
navigator.serviceWorker.ready.then(registration => {
  registration.sync.register('sync-offline-actions');
});
```

## Browser Support

- **Chrome/Edge:** Full support (Service Workers, IndexedDB, Background Sync)
- **Firefox:** Full support (Service Workers, IndexedDB, Background Sync)
- **Safari:** Partial support (Service Workers, IndexedDB, no Background Sync)

Note: On Safari, manual sync trigger is provided since Background Sync is not supported.

## Troubleshooting

### Service Worker Not Registering

```javascript
// Check registration
navigator.serviceWorker.getRegistrations().then(registrations => {
  console.log('Registered SWs:', registrations);
});

// Unregister all (for debugging)
navigator.serviceWorker.getRegistrations().then(registrations => {
  registrations.forEach(reg => reg.unregister());
});
```

### IndexedDB Issues

```javascript
// Check stored data
import { getStorageStats } from '@/lib/offline/storage';

const stats = await getStorageStats();
console.log('Storage stats:', stats);
// { actions: 5, photos: 2, bookings: 10, customers: 8 }
```

### Clear All Offline Data

```javascript
import { clearOfflineActions } from '@/lib/offline/storage';

// Clear queued actions
await clearOfflineActions();

// Clear cache
caches.keys().then(names => {
  names.forEach(name => caches.delete(name));
});
```

## Security Considerations

1. **Authentication:** All queued actions include auth headers
2. **Token Expiry:** Service worker checks for 401/403 responses
3. **Data Privacy:** IndexedDB is origin-specific and encrypted by browser
4. **HTTPS Required:** Service Workers only work over HTTPS (or localhost)

## Performance

- **Cache Size:** Limited by browser quota (typically 50-100MB)
- **Photo Uploads:** Queued photos stored as Blobs (memory efficient)
- **Polling Interval:** useOnlineStatus polls every 5 seconds
- **Sync Delay:** 1 second delay between batch syncs to avoid rate limiting

## Future Enhancements

1. **Conflict Resolution:** Handle cases where offline data conflicts with server
2. **Selective Sync:** Allow users to prioritize which items sync first
3. **Compression:** Compress photos before queuing to save space
4. **Partial Sync:** Sync in smaller batches for slow connections
5. **PDF Export:** Allow offline report generation
6. **Push Notifications:** Notify users when sync completes (requires permissions)
