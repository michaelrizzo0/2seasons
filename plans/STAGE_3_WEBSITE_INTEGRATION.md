# Stage 3: Website Integration & Cross-Platform Sync
**2 Seasons HVAC Platform - Post-App Website Updates**

**Version:** 1.0.0
**Last Updated:** October 14, 2025
**Purpose:** Update website to fully integrate with native iOS app
**Estimated Duration:** 4 weeks (Weeks 37-40, overlaps with Stage 2 Week 29-32)
**Prerequisites:** Stage 2 complete (iOS app approved and launched)

---

## Executive Summary

Stage 3 updates the website to seamlessly integrate with the native iOS app. This includes deep linking, cross-platform synchronization improvements, mobile web optimizations, app download promotion, and unified notification systems. The goal is to create a cohesive experience where users can switch between web and app without friction.

**Target Outcomes:**
- ✅ Deep linking functional (app ↔ web navigation)
- ✅ Realtime sync between web and app (99.9% consistency)
- ✅ Mobile web optimized for non-app users
- ✅ App download funnel optimized (30%+ conversion)
- ✅ Unified notification system (web push + APNs)
- ✅ Cross-platform analytics (unified user tracking)

**Gate Criteria for Production:**
- ✅ Deep links working in 100% of test cases
- ✅ Sync latency <1 second (web change → app update)
- ✅ Mobile web performance 95+ (Lighthouse)
- ✅ App install rate 30%+ from mobile web
- ✅ Zero critical bugs in cross-platform features
- ✅ Analytics unified (same user ID across platforms)

---

## Phase 1: Deep Linking & Universal Links (Week 37)

### 1.1 Configure Apple Universal Links

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 2 days

#### Why Universal Links?
- **Seamless Handoff:** Open app if installed, otherwise open website
- **Security:** Apple-verified association between app and website
- **User Experience:** No "Open in app?" prompts (automatic)
- **SEO Friendly:** Links work as regular web URLs

#### Tasks:

**Configure Website (Apple App Site Association):**
- ⬜ Create `public/.well-known/apple-app-site-association` (no file extension):
```json
{
  "applinks": {
    "apps": [],
    "details": [
      {
        "appID": "TEAM_ID.com.2seasons.hvac.employee",
        "paths": [
          "/employee/*",
          "/bookings/*",
          "/customers/*",
          "/invoices/*"
        ]
      }
    ]
  }
}
```

- ⬜ Add to `next.config.js` to serve at root:
```typescript
// next.config.js
module.exports = {
  async headers() {
    return [
      {
        source: '/.well-known/apple-app-site-association',
        headers: [
          { key: 'Content-Type', value: 'application/json' },
        ],
      },
    ];
  },
};
```

**Configure iOS App (Associated Domains):**
- ⬜ Add to Xcode project capabilities:
  - Go to: Signing & Capabilities → Add Capability → Associated Domains
  - Add domain: `applinks:2seasons.com`
  - Add domain: `applinks:www.2seasons.com`

- ⬜ Handle universal links in `App/2SeasonsEmployeeApp.swift`:
```swift
import SwiftUI

@main
struct TwoSeasonsEmployeeApp: App {
  var body: some Scene {
    WindowGroup {
      ContentView()
        .onOpenURL { url in
          handleUniversalLink(url)
        }
    }
  }

  private func handleUniversalLink(_ url: URL) {
    // Parse URL and navigate to appropriate screen
    if url.path.starts(with: "/bookings/") {
      let bookingId = url.lastPathComponent
      // Navigate to BookingDetailView(bookingId)
    } else if url.path.starts(with: "/customers/") {
      let customerId = url.lastPathComponent
      // Navigate to CustomerDetailView(customerId)
    }
  }
}
```

**Test Universal Links:**
- ⬜ Verify Apple App Site Association file accessible: `https://2seasons.com/.well-known/apple-app-site-association`
- ⬜ Test on physical iPhone:
  - Send link via iMessage: `https://2seasons.com/bookings/abc123`
  - Tap link → Should open app (if installed) or website (if not installed)
  - No "Open in app?" prompt should appear

**Acceptance Criteria:**
- Universal Links working (app opens automatically)
- All employee portal URLs supported (bookings, customers, invoices)
- Fallback to website if app not installed
- Apple Universal Link Validator passes: https://search.developer.apple.com/appsearch-validation-tool/

**Files to Create:**
```
public/.well-known/apple-app-site-association
src/lib/deeplink/url-handler.ts (web-side URL generation)
```

---

### 1.2 Deep Link URL Generation (Website)

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 1 day

#### Tasks:

**Create Deep Link Helper (Website):**
- ⬜ Create `src/lib/deeplink/generate-link.ts`:
```typescript
'use server';

export function generateDeepLink(resource: string, id: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://2seasons.com';
  return `${baseUrl}/${resource}/${id}`;
}

export function generateBookingLink(bookingId: string): string {
  return generateDeepLink('bookings', bookingId);
}

export function generateCustomerLink(customerId: string): string {
  return generateDeepLink('customers', customerId);
}

export function generateInvoiceLink(invoiceId: string): string {
  return generateDeepLink('invoices', invoiceId);
}
```

**Add Deep Links to UI:**
- ⬜ Update `src/components/ui/ShareButton.tsx`:
```typescript
'use client';

import { useState } from 'react';
import { generateBookingLink } from '@/lib/deeplink/generate-link';

export function ShareButton({ bookingId }: { bookingId: string }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const link = generateBookingLink(bookingId);

    if (navigator.share) {
      // Use native share sheet (mobile)
      await navigator.share({
        title: 'Booking Details',
        text: 'View booking details',
        url: link,
      });
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button onClick={handleShare} className="btn-secondary">
      {copied ? 'Copied!' : 'Share'}
    </button>
  );
}
```

**Add "Open in App" Button (Smart Banner):**
- ⬜ Create `src/components/SmartAppBanner.tsx`:
```typescript
'use client';

import { useEffect, useState } from 'react';

export function SmartAppBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Detect iOS
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(iOS);

    // Check if app is installed (heuristic)
    const appInstalled = localStorage.getItem('appInstalled') === 'true';

    // Show banner if iOS and app not installed and not dismissed
    const dismissed = localStorage.getItem('bannerDismissed') === 'true';
    if (iOS && !appInstalled && !dismissed) {
      setShowBanner(true);
    }
  }, []);

  const handleOpenInApp = () => {
    const currentUrl = window.location.href;
    window.location.href = currentUrl; // Universal Link will open app

    // If still on page after 2s, assume app not installed
    setTimeout(() => {
      if (document.hasFocus()) {
        // Redirect to App Store
        window.location.href = 'https://apps.apple.com/app/2-seasons-employee/idXXXXXXXXXX';
      } else {
        // App opened, mark as installed
        localStorage.setItem('appInstalled', 'true');
      }
    }, 2000);
  };

  const handleDismiss = () => {
    localStorage.setItem('bannerDismissed', 'true');
    setShowBanner(false);
  };

  if (!showBanner || !isIOS) return null;

  return (
    <div className="fixed top-0 left-0 right-0 bg-blue-600 text-white p-4 z-50 shadow-lg">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <img src="/app-icon.png" alt="App Icon" className="w-12 h-12 rounded-lg" />
          <div>
            <p className="font-semibold">2 Seasons Employee</p>
            <p className="text-sm opacity-90">Get the app for a better experience</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handleOpenInApp} className="bg-white text-blue-600 px-4 py-2 rounded-lg font-medium">
            Open
          </button>
          <button onClick={handleDismiss} className="text-white opacity-70 px-2">
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
```

**Acceptance Criteria:**
- Deep link helper functions working
- Share button working (native share sheet on mobile)
- Smart App Banner displays on iOS (if app not installed)
- "Open in App" button working (opens app or App Store)

**Files to Create:**
```
src/lib/deeplink/generate-link.ts
src/components/ui/ShareButton.tsx
src/components/SmartAppBanner.tsx
```

---

## Phase 2: Realtime Cross-Platform Sync (Week 37-38)

### 2.1 Supabase Realtime Subscriptions

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Why Realtime Sync?
- **Instant Updates:** Changes on web appear in app immediately (and vice versa)
- **Collaboration:** Multiple employees can work on same booking
- **Consistency:** No stale data across platforms

#### Architecture:
```
[Web User Updates Booking] → [Supabase DB] → [Realtime Broadcast] → [All Connected Clients (Web + iOS)]
                                    ↓
                          [iOS App Receives Update] → [Updates Local Storage] → [UI Refreshes]
```

#### Tasks:

**Configure Supabase Realtime (Website):**
- ⬜ Update `src/lib/supabase-client.ts`:
```typescript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    realtime: {
      params: {
        eventsPerSecond: 10, // Rate limit
      },
    },
  }
);

export default supabase;
```

**Subscribe to Booking Changes (Website):**
- ⬜ Create `src/hooks/useRealtimeBooking.ts`:
```typescript
'use client';

import { useEffect, useState } from 'react';
import supabase from '@/lib/supabase-client';
import type { Booking } from '@/types/bookings';

export function useRealtimeBooking(bookingId: string) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Initial fetch
    const fetchBooking = async () => {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', bookingId)
        .single();

      if (data) {
        setBooking(data);
      }
      setIsLoading(false);
    };

    fetchBooking();

    // Subscribe to realtime updates
    const channel = supabase
      .channel(`booking:${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: '*', // INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'bookings',
          filter: `id=eq.${bookingId}`,
        },
        (payload) => {
          console.log('Realtime booking update:', payload);

          if (payload.eventType === 'UPDATE') {
            setBooking(payload.new as Booking);
          } else if (payload.eventType === 'DELETE') {
            setBooking(null);
          }
        }
      )
      .subscribe();

    // Cleanup
    return () => {
      supabase.removeChannel(channel);
    };
  }, [bookingId]);

  return { booking, isLoading };
}
```

**Use in Component:**
- ⬜ Update `src/app/employee/(authenticated)/bookings/[id]/page.tsx`:
```typescript
'use client';

import { useRealtimeBooking } from '@/hooks/useRealtimeBooking';

export default function BookingDetailPage({ params }: { params: { id: string } }) {
  const { booking, isLoading } = useRealtimeBooking(params.id);

  if (isLoading) return <div>Loading...</div>;
  if (!booking) return <div>Booking not found</div>;

  return (
    <div>
      <h1>{booking.customer_name}</h1>
      <p>Status: {booking.status}</p>
      {/* Status updates automatically when changed from iOS app */}
    </div>
  );
}
```

**Configure Supabase Realtime (iOS App):**
- ⬜ Install Supabase Swift SDK:
```bash
# Add to Xcode via Swift Package Manager
https://github.com/supabase-community/supabase-swift
```

- ⬜ Create `Core/Realtime/RealtimeManager.swift`:
```swift
import Foundation
import Supabase

actor RealtimeManager {
  static let shared = RealtimeManager()

  private let supabase = SupabaseClient(
    supabaseURL: URL(string: ProcessInfo.processInfo.environment["SUPABASE_URL"]!)!,
    supabaseKey: ProcessInfo.processInfo.environment["SUPABASE_ANON_KEY"]!
  )

  private var channel: RealtimeChannel?

  func subscribeToBooking(bookingId: UUID, onUpdate: @escaping (BookingResponse) -> Void) {
    channel = supabase.realtime.channel("booking:\(bookingId.uuidString)")

    channel?.on(.postgresChanges(
      event: .update,
      schema: "public",
      table: "bookings",
      filter: "id=eq.\(bookingId.uuidString)"
    )) { payload in
      if let booking = try? JSONDecoder().decode(BookingResponse.self, from: payload.new) {
        onUpdate(booking)
      }
    }

    Task {
      try? await channel?.subscribe()
    }
  }

  func unsubscribe() {
    Task {
      try? await channel?.unsubscribe()
      channel = nil
    }
  }
}
```

**Use in SwiftUI View:**
```swift
import SwiftUI

struct BookingDetailView: View {
  @State private var booking: BookingLocal
  let bookingId: UUID

  var body: some View {
    VStack {
      Text(booking.customerName)
      Text("Status: \(booking.status)")
    }
    .onAppear {
      subscribeToUpdates()
    }
    .onDisappear {
      RealtimeManager.shared.unsubscribe()
    }
  }

  private func subscribeToUpdates() {
    RealtimeManager.shared.subscribeToBooking(bookingId: bookingId) { updatedBooking in
      // Update local storage
      Task {
        let local = BookingLocal.from(updatedBooking)
        try? await StorageManager.shared.saveBooking(local)

        // Update UI
        await MainActor.run {
          self.booking = local
        }
      }
    }
  }
}
```

**Acceptance Criteria:**
- Realtime updates working web → app
- Realtime updates working app → web
- Update latency <1 second
- No duplicate updates (debounced)
- Subscription cleanup on component unmount

**Files to Create:**
```
Website:
├── src/hooks/useRealtimeBooking.ts
├── src/hooks/useRealtimeCustomer.ts
├── src/hooks/useRealtimeInvoice.ts

iOS App:
├── Core/Realtime/RealtimeManager.swift
└── Core/Realtime/RealtimeSubscription.swift
```

---

### 2.2 Optimistic Updates (Bidirectional)

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 2 days

#### Tasks:

**Optimistic Update on Website:**
- ⬜ Update `src/actions/bookings/update-booking.ts`:
```typescript
'use server';

import { revalidateTag } from 'next/cache';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

export async function updateBooking(bookingId: string, updates: Partial<Booking>) {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('bookings')
    .update(updates)
    .eq('id', bookingId)
    .select()
    .single();

  if (error) throw error;

  // Revalidate cache
  revalidateTag(`booking:${bookingId}`);

  return data;
}
```

**Optimistic Update on iOS:**
- Already implemented in Stage 2 (SyncManager.swift)
- Verify working with realtime subscriptions

**Acceptance Criteria:**
- Updates appear instantly on originating platform
- Updates propagate to other platform within 1 second
- Rollback handling if update fails

---

## Phase 3: Mobile Web Optimizations (Week 38)

### 3.1 Progressive Web App (PWA) Enhancements

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** Yes
**Estimated Time:** 2 days

#### Tasks:

**Enhance Web App Manifest:**
- ⬜ Update `public/manifest.json`:
```json
{
  "name": "2 Seasons HVAC",
  "short_name": "2 Seasons",
  "description": "HVAC service management for employees",
  "start_url": "/employee",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#1e40af",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icons/icon-72.png",
      "sizes": "72x72",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-96.png",
      "sizes": "96x96",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-128.png",
      "sizes": "128x128",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-144.png",
      "sizes": "144x144",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-152.png",
      "sizes": "152x152",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-384.png",
      "sizes": "384x384",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ],
  "screenshots": [
    {
      "src": "/screenshots/schedule.png",
      "sizes": "1170x2532",
      "type": "image/png",
      "form_factor": "narrow"
    },
    {
      "src": "/screenshots/bookings.png",
      "sizes": "1170x2532",
      "type": "image/png",
      "form_factor": "narrow"
    }
  ],
  "related_applications": [
    {
      "platform": "itunes",
      "url": "https://apps.apple.com/app/2-seasons-employee/idXXXXXXXXXX"
    }
  ],
  "prefer_related_applications": true
}
```

**Add iOS-Specific Meta Tags:**
- ⬜ Update `src/app/layout.tsx`:
```tsx
export const metadata: Metadata = {
  title: '2 Seasons HVAC',
  description: 'HVAC service management',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: '2 Seasons',
    statusBarStyle: 'black-translucent',
  },
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'apple-mobile-web-app-title': '2 Seasons',
  },
};
```

**Acceptance Criteria:**
- PWA installable on Android (for non-iOS users)
- Apple Web App meta tags working on iOS (if app not installed)
- "Prefer native app" hint in manifest (prompts to install native app)

---

### 3.2 Mobile Web Performance (For Non-App Users)

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 2 days

#### Tasks:

**Detect Mobile Web (Non-App) Users:**
- ⬜ Create `src/lib/platform-detection.ts`:
```typescript
export function isMobileWeb(): boolean {
  if (typeof window === 'undefined') return false;

  // Check if running in standalone mode (installed PWA or native app)
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isAndroid = /Android/.test(navigator.userAgent);

  return (isIOS || isAndroid) && !isStandalone;
}

export function shouldShowAppPrompt(): boolean {
  if (!isMobileWeb()) return false;

  // Don't show if dismissed in last 7 days
  const dismissed = localStorage.getItem('appPromptDismissed');
  if (dismissed) {
    const dismissedDate = new Date(dismissed);
    const daysSinceDismissed = (Date.now() - dismissedDate.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceDismissed < 7) return false;
  }

  return true;
}
```

**Optimize Mobile Web Layout:**
- ⬜ Already completed in Stage 1 (Phase 6: Mobile Web Optimization)
- ⬜ Verify Lighthouse Mobile score 95+

**Add App Install Prompt (Enhanced):**
- ⬜ Create `src/components/AppInstallPrompt.tsx`:
```typescript
'use client';

import { useState, useEffect } from 'react';
import { shouldShowAppPrompt } from '@/lib/platform-detection';

export function AppInstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    if (shouldShowAppPrompt()) {
      // Show prompt after 30 seconds of usage
      const timer = setTimeout(() => {
        setShowPrompt(true);
      }, 30000);

      return () => clearTimeout(timer);
    }
  }, []);

  const handleInstall = () => {
    // Redirect to App Store
    window.location.href = 'https://apps.apple.com/app/2-seasons-employee/idXXXXXXXXXX';
  };

  const handleDismiss = () => {
    localStorage.setItem('appPromptDismissed', new Date().toISOString());
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 p-4">
      <div className="bg-white rounded-t-2xl p-6 max-w-md w-full">
        <div className="text-center">
          <img src="/app-icon.png" alt="App Icon" className="w-20 h-20 mx-auto rounded-2xl shadow-lg mb-4" />
          <h3 className="text-xl font-bold mb-2">Get the Native App</h3>
          <p className="text-gray-600 mb-4">
            Experience faster performance, offline support, and push notifications with our native app.
          </p>
          <div className="space-y-3">
            <button onClick={handleInstall} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold">
              Install App
            </button>
            <button onClick={handleDismiss} className="w-full text-gray-600 py-2">
              Continue in Browser
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
```

**Acceptance Criteria:**
- Mobile web users identified correctly
- App install prompt shows after 30s (not immediately)
- Prompt dismissible (won't show again for 7 days)
- 30%+ conversion rate (prompt → App Store visit)

**Files to Create:**
```
src/lib/platform-detection.ts
src/components/AppInstallPrompt.tsx
src/app/employee/(authenticated)/layout.tsx (add AppInstallPrompt)
```

---

## Phase 4: Unified Notification System (Week 39)

### 4.1 Web Push Notifications

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** Yes
**Estimated Time:** 3 days

#### Tasks:

**Add Web Push Support:**
- ⬜ Update Service Worker (`src/app/sw.ts`):
```typescript
// Service Worker
self.addEventListener('push', (event) => {
  const data = event.data?.json();

  const options = {
    body: data.body,
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    data: {
      bookingId: data.bookingId,
      url: `https://2seasons.com/bookings/${data.bookingId}`,
    },
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = event.notification.data.url;
  event.waitUntil(
    clients.openWindow(url)
  );
});
```

**Request Permission & Subscribe:**
- ⬜ Create `src/lib/notifications/web-push.ts`:
```typescript
export async function requestWebPushPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.log('Web Push not supported');
    return false;
  }

  const permission = await Notification.requestPermission();
  if (permission === 'granted') {
    await subscribeToPush();
    return true;
  }

  return false;
}

async function subscribeToPush() {
  const registration = await navigator.serviceWorker.ready;

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
    ),
  });

  // Send subscription to BFF server
  await fetch('/api/notifications/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(subscription),
  });
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}
```

**Update BFF to Send Web Push:**
- ⬜ Add to `2seasons-bff/src/lib/notifications.ts`:
```typescript
import webpush from 'web-push';

webpush.setVapidDetails(
  'mailto:support@2seasons.com',
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

export async function sendWebPushNotification(
  subscription: webpush.PushSubscription,
  title: string,
  body: string,
  data?: any
) {
  const payload = JSON.stringify({
    title,
    body,
    ...data,
  });

  try {
    await webpush.sendNotification(subscription, payload);
  } catch (error) {
    console.error('Failed to send web push:', error);
  }
}

// Unified notification function (sends to both APNs and Web Push)
export async function sendUnifiedNotification(
  employeeId: string,
  title: string,
  body: string,
  data?: any
) {
  // Fetch employee notification preferences
  const { data: employee } = await supabase
    .from('employees')
    .select('device_tokens, web_push_subscriptions')
    .eq('id', employeeId)
    .single();

  if (!employee) return;

  // Send to iOS (APNs)
  if (employee.device_tokens) {
    for (const token of employee.device_tokens) {
      await sendPushNotification(token, title, body, data);
    }
  }

  // Send to Web (Web Push)
  if (employee.web_push_subscriptions) {
    for (const subscription of employee.web_push_subscriptions) {
      await sendWebPushNotification(subscription, title, body, data);
    }
  }
}
```

**Acceptance Criteria:**
- Web Push permission requested on first login
- Web Push notifications working (Chrome, Firefox, Edge)
- Unified notification system (single function sends to all platforms)
- Notifications delivered within 5 seconds

**Files to Create:**
```
Website:
├── src/lib/notifications/web-push.ts
├── src/app/sw.ts (update)

BFF:
├── src/lib/notifications.ts (update)
├── src/routes/notifications/subscribe.ts
```

---

## Phase 5: Cross-Platform Analytics (Week 39)

### 5.1 Unified User Tracking

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** Yes
**Estimated Time:** 2 days

#### Tasks:

**Add User ID to Analytics (Website):**
- ⬜ Update `src/lib/analytics/analytics.ts`:
```typescript
import mixpanel from 'mixpanel-browser';

export function identifyUser(userId: string, traits?: Record<string, any>) {
  mixpanel.identify(userId);

  if (traits) {
    mixpanel.people.set(traits);
  }

  // Track platform
  mixpanel.people.set({
    platform: 'web',
    lastSeenWeb: new Date().toISOString(),
  });
}

export function trackEvent(eventName: string, properties?: Record<string, any>) {
  mixpanel.track(eventName, {
    ...properties,
    platform: 'web',
  });
}
```

**Add User ID to Analytics (iOS App):**
- ⬜ Update `Core/Analytics/AnalyticsManager.swift`:
```swift
import Mixpanel

actor AnalyticsManager {
  static let shared = AnalyticsManager()

  func identify(userId: String, traits: [String: Any]? = nil) {
    Mixpanel.mainInstance().identify(distinctId: userId)

    var props = traits ?? [:]
    props["platform"] = "ios"
    props["lastSeenIOS"] = Date().ISO8601Format()

    Mixpanel.mainInstance().people.set(properties: props)
  }

  func track(event: String, properties: [String: Any]? = nil) {
    var props = properties ?? [:]
    props["platform"] = "ios"

    Mixpanel.mainInstance().track(event: event, properties: props)
  }
}
```

**Cross-Platform Session Tracking:**
- ⬜ Track platform switches:
```typescript
// Website
trackEvent('Platform Switch', {
  from: 'ios',
  to: 'web',
  sessionId: sessionStorage.getItem('sessionId'),
});
```

```swift
// iOS App
AnalyticsManager.shared.track(
  event: "Platform Switch",
  properties: [
    "from": "web",
    "to": "ios",
    "sessionId": UserDefaults.standard.string(forKey: "sessionId") ?? ""
  ]
)
```

**Acceptance Criteria:**
- Same user ID across web and iOS
- Platform switches tracked
- User journey visible across platforms (unified timeline in Mixpanel)
- Analytics dashboard shows cross-platform metrics

---

## Phase 6: Final Integration & Testing (Week 40)

### 6.1 End-to-End Cross-Platform Testing

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Test Scenarios:

**Scenario 1: Deep Link Flow**
- ⬜ Test: Click link in email on iPhone → Opens app (if installed)
- ⬜ Test: Click link in SMS on iPhone → Opens app (if installed)
- ⬜ Test: Click link in browser → Opens website, shows "Open in App" banner
- ⬜ Expected: 100% success rate, no broken links

**Scenario 2: Realtime Sync**
- ⬜ Test: Update booking status on web → Verify app updates within 1s
- ⬜ Test: Update booking status on app → Verify web updates within 1s
- ⬜ Test: Multiple employees editing same booking → No data loss
- ⬜ Expected: 99.9% sync success rate, <1s latency

**Scenario 3: Offline-to-Online Sync**
- ⬜ Test: Make changes on app while offline → Go online → Verify syncs to web
- ⬜ Test: Conflicting changes (web + offline app) → Verify conflict resolution
- ⬜ Expected: 99.9% data consistency, user notified of conflicts

**Scenario 4: Notifications**
- ⬜ Test: Trigger notification event → Verify delivered to both web and iOS
- ⬜ Test: Tap notification on iOS → Opens correct screen in app
- ⬜ Test: Click notification on web → Opens correct page
- ⬜ Expected: 95%+ delivery rate across platforms

**Scenario 5: App Install Funnel**
- ⬜ Test: Visit website on iPhone → See Smart App Banner → Tap "Open" → Redirects to App Store
- ⬜ Test: Install app → Open app → Verify logged in (session carried over)
- ⬜ Expected: 30%+ conversion rate (banner impression → App Store visit)

**Acceptance Criteria:**
- All test scenarios pass 100%
- Zero critical bugs found
- User acceptance testing passed (10+ employees)

---

### 6.2 Performance & Security Audit

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 2 days

#### Tasks:

**Performance Audit:**
- ⬜ Lighthouse audit (all pages): Performance 95+, Best Practices 100
- ⬜ Core Web Vitals verification: LCP <2.5s, FID <100ms, CLS <0.1
- ⬜ Realtime sync latency: <1 second average
- ⬜ Deep link redirect time: <500ms

**Security Audit:**
- ⬜ Universal Links certificate validation (Apple)
- ⬜ Realtime subscription authentication (RLS verified)
- ⬜ Web Push VAPID keys secure (not exposed)
- ⬜ Cross-origin requests blocked (CORS configured correctly)

**Analytics Verification:**
- ⬜ User ID consistent across platforms
- ⬜ Events tracked correctly (web + iOS)
- ⬜ Conversion funnel visible (web visit → app install → usage)

**Acceptance Criteria:**
- All audits passed
- Security vulnerabilities = 0
- Performance targets met

---

## Stage 3 Completion Checklist

### Gate Criteria (Must Pass All):

- [ ] **Deep Linking**
  - [ ] Universal Links working (app ↔ web)
  - [ ] All employee portal URLs supported
  - [ ] Fallback to website if app not installed
  - [ ] Apple Universal Link Validator passed

- [ ] **Realtime Sync**
  - [ ] Web → App sync working (<1s latency)
  - [ ] App → Web sync working (<1s latency)
  - [ ] Conflict resolution implemented
  - [ ] 99.9% sync success rate

- [ ] **Mobile Web**
  - [ ] Lighthouse Mobile 95+
  - [ ] PWA enhanced (manifest, meta tags)
  - [ ] Smart App Banner working
  - [ ] App install prompt 30%+ conversion

- [ ] **Notifications**
  - [ ] Unified notification system (APNs + Web Push)
  - [ ] 95%+ delivery rate across platforms
  - [ ] Notifications open correct screens

- [ ] **Analytics**
  - [ ] User ID unified across platforms
  - [ ] Platform switches tracked
  - [ ] Cross-platform user journey visible

- [ ] **Testing**
  - [ ] All E2E scenarios passed
  - [ ] Performance audit passed
  - [ ] Security audit passed
  - [ ] User acceptance testing passed

---

## Timeline Summary

| Week | Phase | Key Deliverables | Gate Check |
|------|-------|------------------|------------|
| 37 | Deep Linking | Universal Links configured, Smart App Banner added | Deep links working |
| 37-38 | Realtime Sync | Supabase Realtime subscriptions, bidirectional updates | Sync <1s latency |
| 38 | Mobile Web | PWA enhanced, app install prompt optimized | 30%+ conversion |
| 39 | Notifications | Web Push added, unified notification system | 95%+ delivery |
| 39 | Analytics | Unified user tracking, cross-platform events | Same user ID |
| 40 | Testing & Audit | E2E testing, performance audit, security audit | All tests passed |

**Total Duration:** 4 weeks
**Total Estimated Effort:** ~160 hours (40 hours/week × 4 weeks for 1 developer)
**Recommended Team:** 2 developers (frontend + backend) → 2 weeks calendar time

**Note:** Stage 3 overlaps with Stage 2 Weeks 29-32 (Testing & QA). These updates can be developed in parallel with app beta testing.

---

## Cost Estimate (Stage 3 Only)

### Development Costs:
- **Senior Full-Stack Developer:** 160 hours × $100/hr = $16,000
- **QA Engineer:** 40 hours × $75/hr = $3,000
- **Total Development:** $19,000

### Infrastructure Costs (1 month post-launch):
- **Supabase (Production):** $100/mo × 1 = $100
- **BFF Server (Railway):** $75/mo × 1 = $75
- **Redis (Upstash):** $15/mo × 1 = $15
- **Monitoring (Sentry + Mixpanel):** $50/mo × 1 = $50
- **Web Push (VAPID):** Free (self-hosted)
- **Total Infrastructure:** $240

### Total Stage 3 Cost: $19,240

---

## Combined All-Stage Cost Summary

| Stage | Development | Infrastructure | Total |
|-------|-------------|----------------|-------|
| Stage 1 (Website Prep) | $27,000 | $435 | $27,435 |
| Stage 2 (App Development) | $122,000 | $1,539 | $123,539 |
| Stage 3 (Website Integration) | $19,000 | $240 | $19,240 |
| **Total (All Stages)** | **$168,000** | **$2,214** | **$170,214** |

### Ongoing Monthly Costs (Post-Launch):
- **Supabase:** $100/mo
- **BFF Server:** $75/mo
- **Redis:** $15/mo
- **Monitoring:** $50/mo
- **Apple Developer Program:** $99/year ($8.25/mo)
- **Total Ongoing:** **$248.25/month** ($2,979/year)

---

## Risk Management

### High Risks:
1. **Realtime Sync Conflicts** - Mitigation: Robust conflict resolution, user notifications
2. **Deep Link Configuration Issues** - Mitigation: Thorough testing, Apple validation tool
3. **Cross-Platform Data Inconsistency** - Mitigation: Comprehensive testing, monitoring

### Medium Risks:
1. **App Install Conversion Low** - Mitigation: A/B test prompts, optimize timing
2. **Web Push Delivery Failures** - Mitigation: Fallback to in-app notifications
3. **Analytics Tracking Gaps** - Mitigation: Unified user ID, session tracking

### Low Risks:
1. **Performance Regression** - Mitigation: Continuous monitoring, Lighthouse CI
2. **User Experience Confusion** - Mitigation: Clear onboarding, help docs

---

## Success Metrics

### Quantitative:
- Deep link success rate: 100%
- Sync latency: <1 second average
- App install conversion: 30%+ (mobile web → app)
- Notification delivery: 95%+ across platforms
- Cross-platform user adoption: 80%+ employees use both web and app

### Qualitative:
- Seamless platform switching (no friction)
- Employees prefer native app (90%+ usage vs mobile web)
- Reduced support tickets (unified experience)
- Improved productivity (offline support, push notifications)

---

## Post-Stage 3 Roadmap (Optional Future Enhancements)

### Phase 1: Advanced Features (Months 4-6)
- iPad-optimized UI (split view, drag & drop)
- Mac Catalyst enhancements (menu bar, keyboard shortcuts)
- Apple Watch complication (next job, quick actions)
- Siri Shortcuts integration ("Start my next job")

### Phase 2: Enterprise Features (Months 7-9)
- Multi-location support (franchise management)
- Advanced reporting (custom dashboards)
- Integration APIs (QuickBooks, ServiceTitan)
- White-label app option (for other HVAC companies)

### Phase 3: AI/ML Enhancements (Months 10-12)
- Route optimization with ML (traffic, weather)
- Predictive maintenance alerts
- Natural language booking ("Schedule AC repair tomorrow at 2pm")
- Customer sentiment analysis (review monitoring)

---

## Conclusion

Stage 3 completes the cross-platform experience by seamlessly integrating the native iOS app with the website. Employees can switch between platforms without friction, data stays synchronized in realtime, and notifications reach users regardless of their preferred platform.

**Key Achievements:**
- ✅ Universal Deep Linking (app ↔ web navigation)
- ✅ Realtime Bidirectional Sync (<1s latency)
- ✅ Mobile Web Optimized (95+ Lighthouse)
- ✅ Unified Notification System (APNs + Web Push)
- ✅ Cross-Platform Analytics (single user journey)
- ✅ 30%+ App Install Conversion Rate

**Total Investment:** $170,214 (development) + $248/month (infrastructure)
**Total Timeline:** 40 weeks (10 months) from Stage 1 start to Stage 3 completion

**Ongoing Costs:** $248/month (Hybrid: Supabase + BFF + Redis + Monitoring)

**Alternative Backend Costs:**
- Current (Hybrid): $248/month ✅ **Recommended**
- Supabase Only: $100/month ❌ Missing iOS optimizations
- Custom Backend: $500-2000/month ❌ 10x cost, not needed yet

**End of Stage 3**

*Last updated: October 14, 2025*
*Version: 1.0.0*
*All stages complete - Production ready*
