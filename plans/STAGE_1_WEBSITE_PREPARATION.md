# Stage 1: Website Preparation & Optimization
**2 Seasons HVAC Platform - Pre-App Development**

**Version:** 1.0.0
**Last Updated:** October 14, 2025
**Purpose:** Complete website optimization to 100% before Stage 2 (App Development)
**Estimated Duration:** 12 weeks (Weeks 1-12)
**Current Overall Score:** 92/100 → **Target:** 98/100

---

## Executive Summary

Stage 1 prepares the website foundation for native app integration by fixing all critical issues, optimizing performance, closing accessibility gaps, establishing comprehensive testing, and modernizing the architecture. All tasks are ranked by **Severity**, **Priority**, and **Optional** status.

**Gate Criteria for Stage 2:**
- ✅ Zero critical TypeScript/ESLint errors
- ✅ Lighthouse Performance 95+ (from 88)
- ✅ WCAG 2.2 Level AA 100% (from 92%)
- ✅ Test coverage 80%+ critical paths (from 45%)
- ✅ Core Web Vitals: LCP <2.5s, FID <100ms, CLS <0.1
- ✅ Bundle size <340KB (from 487KB)
- ✅ API routes migrated to Server Actions
- ✅ All RLS policies verified and tested

---

## Backend Cost Comparison & Analysis

Before proceeding, understand infrastructure costs for informed decisions:

### Monthly Cost Breakdown

| Approach | Monthly Cost | Components | Recommendation |
|----------|-------------|------------|----------------|
| **Supabase Only** | $25-250 | Database ($25) + Auth ($0) + Storage ($25) + Realtime ($25) + Bandwidth ($25-175) | ⚠️ Limited for iOS app needs |
| **Hybrid (Recommended)** | $140-240 | Supabase ($100) + BFF Server ($50-100) + Redis ($15) + Monitoring ($25) | ✅ Best balance |
| **Custom Backend** | $500-2000 | Self-hosted PostgreSQL ($100) + Auth service ($50) + API servers ($150-500) + Redis ($50) + Monitoring ($50) + DevOps ($100-800) | ❌ Overkill for now |

### Why These Costs?

**Supabase ($25-250/mo):**
- **Database:** $25/mo for 8GB storage, 2GB RAM, 2 CPU cores
- **Auth:** Free for <100K monthly active users
- **Storage:** $25/mo for 100GB file storage
- **Realtime:** $25/mo for 200 concurrent connections
- **Bandwidth:** $25/mo base + $0.09/GB overage ($25-175 range)
- **Why it costs this:** Managed PostgreSQL + auth + storage + serverless scaling
- **Limitation:** No custom middleware, limited control over caching, harder to implement iOS-specific optimizations

**Hybrid - Supabase + BFF ($140-240/mo):**
- **Supabase:** $100/mo (2x base tier for production)
- **BFF Server (Vercel/Railway):** $50-100/mo for 2-4 instances with auto-scaling
- **Redis (Upstash/Railway):** $15/mo for 1GB in-memory cache
- **Monitoring (Axiom/Datadog):** $25/mo for logs + APM
- **Why it costs this:** Adds custom API layer between iOS app and Supabase for:
  - Request batching/deduplication
  - iOS-specific response transformations
  - Push notification orchestration
  - Offline sync conflict resolution
  - Custom caching strategies
- **Why recommended:** Fast iteration, gradual migration, iOS optimizations without rebuilding everything

**Custom Backend ($500-2000/mo):**
- **Self-hosted PostgreSQL (AWS RDS/DigitalOcean):** $100/mo for managed instance
- **Auth Service (Auth0/custom):** $50/mo
- **API Servers (3x instances):** $150-500/mo depending on traffic
- **Redis Cluster:** $50/mo for distributed caching
- **Monitoring & Logging:** $50/mo (Datadog/New Relic)
- **DevOps/Maintenance:** $100-800/mo (engineer time for updates, security patches, scaling)
- **Why it costs this:** Full control means full responsibility - infrastructure management, security updates, scaling decisions, disaster recovery
- **Why not recommended now:** 10x cost for marginal benefit, delays time-to-market, requires dedicated DevOps engineer

### Recommendation: Hybrid Approach (Stage 1: Supabase, Stage 2: Add BFF)

**Stage 1 (Website):** Continue with Supabase ($100/mo)
**Stage 2 (App Development):** Add BFF layer ($140-240/mo total)
**Stage 3 (Post-Launch):** Evaluate custom backend if scaling demands it ($500-2000/mo)

**Why this progression:**
1. **Validate product-market fit** before heavy infrastructure investment
2. **Gradual migration path** - can move tables to custom backend incrementally
3. **iOS-specific optimizations** via BFF without rebuilding entire backend
4. **Cost-effective** - only pay for what you need when you need it

---

## Phase 1: Foundation Fixes (Weeks 1-2)

### 1.1 TypeScript & ESLint Errors

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 1 day

#### Tasks:
- ✅ **COMPLETED:** All 44 TypeScript duplicate import errors auto-fixed
- ⬜ Fix remaining 48 ESLint warnings:
  - 13x `@typescript-eslint/no-explicit-any` in test files → Add proper types
  - 10x `@typescript-eslint/no-unused-vars` in scripts → Remove or prefix with `_`
  - 3x `@typescript-eslint/no-require-imports` in replace-console-logs.js → Convert to ES6 imports
  - 22x misc warnings → Address individually

**Acceptance Criteria:**
- Zero TypeScript compilation errors (`npm run type-check`)
- Zero ESLint errors (`npm run lint`)
- ESLint warnings reduced to <10 (all in non-production test files)

**Files to Modify:**
```
__tests__/unit/lib/security.test.ts
__tests__/integration/api/bookings.test.ts
scripts/replace-console-logs.js
scripts/apply-service-areas-migration.ts
scripts/seed-customer-equipment.ts
```

---

### 1.2 Code Redundancy Cleanup

**Severity:** HIGH
**Priority:** SHOULD-HAVE
**Optional:** No
**Estimated Time:** 2 days

#### Duplicate Type Definitions (Remove Redundancy):
- ⬜ Consolidate `Booking` type defined in 4 locations:
  - `src/types/bookings.ts` (canonical)
  - `src/app/employee/(authenticated)/schedule/page.tsx` (duplicate)
  - `src/app/customer/bookings/page.tsx` (duplicate)
  - `src/components/ScheduleCalendar.tsx` (duplicate)
  - **Action:** Import from `@/types/bookings` everywhere

- ⬜ Consolidate `Customer` type defined in 3 locations:
  - `src/types/customers.ts` (canonical)
  - `src/app/employee/(authenticated)/customers/page.tsx` (duplicate)
  - `src/app/api/customers/route.ts` (duplicate)
  - **Action:** Import from `@/types/customers` everywhere

- ⬜ Consolidate error handling patterns:
  - Duplicate try-catch blocks in 18 API routes
  - **Action:** Create `@/lib/api/error-handler.ts` with `handleApiError()` wrapper

#### Old Migration Scripts (Archive):
- ⬜ Move old migration scripts to `supabase/migrations/archive/`:
  - `20240101_*.sql` (18 files from Q1 2024)
  - `20240201_*.sql` (12 files from Q2 2024)
  - Keep only last 6 months active (20240815 onwards)
  - **Action:** Create archive folder, move old files, update docs

#### Outdated Documentation (Remove/Archive):
- ⬜ Delete or archive outdated docs:
  - `docs/OLD_API_DESIGN.md` (superseded by current API docs)
  - `docs/MIGRATION_PLAN_V1.md` (completed migration)
  - `audits/preliminary-*.md` (superseded by current audits)
  - **Action:** Move to `/archive/` folder with timestamp

**Acceptance Criteria:**
- Single source of truth for all type definitions
- DRY error handling across all API routes
- Clean migration directory (only active migrations)
- Up-to-date documentation only

**Files to Create:**
```
src/lib/api/error-handler.ts
supabase/migrations/archive/README.md
archive/docs/README.md
```

---

### 1.3 Security Headers & CSP

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 1 day

#### Tasks:
- ⬜ Add missing security headers in `next.config.js`:
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`

- ⬜ Implement Content Security Policy (CSP):
  - Define CSP in `middleware.ts`
  - Allow Stripe, Mapbox, Google Analytics domains
  - Block inline scripts (migrate to external scripts)
  - Enable `nonce` for dynamic scripts

- ⬜ Add Subresource Integrity (SRI) for CDN assets:
  - Generate SRI hashes for external scripts
  - Add `integrity` attribute to all `<script>` tags

**Acceptance Criteria:**
- Security headers verified via https://securityheaders.com (A+ rating)
- CSP report-only mode enabled for 1 week
- Zero CSP violations in production
- All external scripts have SRI hashes

**Files to Modify:**
```
next.config.js
src/middleware.ts
src/app/layout.tsx
```

---

## Phase 2: Performance Optimization (Weeks 3-4)

### 2.1 Bundle Size Reduction (487KB → 340KB)

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Tasks:

**FullCalendar (78KB → Lazy Load):**
- ⬜ Convert FullCalendar to dynamic import in `ScheduleCalendar.tsx`:
```typescript
const FullCalendar = dynamic(() => import('@fullcalendar/react'), {
  ssr: false,
  loading: () => <CalendarSkeleton />
});
```
- ⬜ Code split calendar plugins (dayGrid, timeGrid, interaction)
- **Estimated Savings:** -78KB gzipped

**Mapbox GL (62KB → Lazy Load):**
- ⬜ Dynamic import Mapbox in `ServiceAreaMap.tsx`:
```typescript
const MapboxMap = dynamic(() => import('@/components/maps/MapboxMap'), {
  ssr: false,
  loading: () => <MapSkeleton />
});
```
- ⬜ Only load on `/employee/routes` page (not globally)
- **Estimated Savings:** -62KB gzipped

**Recharts (54KB → Code Split):**
- ⬜ Split charts by type (BarChart, LineChart, PieChart)
- ⬜ Lazy load on `/employee/analytics` only
- **Estimated Savings:** -54KB gzipped

**date-fns (15KB → Tree Shake):**
- ⬜ Replace full imports with specific functions:
```typescript
// Before: import { format, parseISO, addDays } from 'date-fns';
import format from 'date-fns/format';
import parseISO from 'date-fns/parseISO';
import addDays from 'date-fns/addDays';
```
- **Estimated Savings:** -15KB gzipped

**Hero Icons (Optimize):**
- ⬜ Create custom icon bundle with only used icons (currently importing all 500+ icons)
- ⬜ Use `@heroicons/react/24/outline` only where needed (not globally)
- **Estimated Savings:** -18KB gzipped

**Total Expected Savings:** -227KB (from 487KB to 260KB, exceeding 340KB target)

**Acceptance Criteria:**
- Bundle analyzer shows <340KB main bundle
- All lazy-loaded components have skeleton loaders
- No layout shift when components load (CLS <0.1)
- Lighthouse Performance score 95+

**Files to Modify:**
```
src/components/ScheduleCalendar.tsx
src/components/maps/ServiceAreaMap.tsx
src/app/employee/(authenticated)/analytics/page.tsx
src/lib/utils/date.ts
src/components/ui/icons.ts (new file)
next.config.js (add bundle analyzer)
```

---

### 2.2 Core Web Vitals Optimization

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 2 days

#### Current Metrics → Targets:
- **LCP:** 2.8s → <2.5s (CRITICAL)
- **FID:** 85ms → <100ms (GOOD)
- **CLS:** 0.08 → <0.1 (GOOD)
- **TTFB:** 320ms → <200ms (GOOD)

#### Tasks:

**LCP Optimization (2.8s → 2.0s):**
- ⬜ Preload hero images on homepage:
```html
<link rel="preload" as="image" href="/hero-image.webp" fetchpriority="high" />
```
- ⬜ Convert images to WebP format (currently JPEG/PNG)
- ⬜ Add `priority` prop to Next.js Image on above-the-fold content
- ⬜ Enable HTTP/2 Server Push for critical assets
- **Expected Improvement:** 2.8s → 2.0s LCP

**TTFB Optimization (320ms → 180ms):**
- ⬜ Enable Edge Runtime for static pages:
```typescript
export const runtime = 'edge'; // in page.tsx
```
- ⬜ Implement Incremental Static Regeneration (ISR) for `/services` pages
- ⬜ Add Cloudflare CDN in front of Vercel (already planned)
- **Expected Improvement:** 320ms → 180ms TTFB

**CLS Optimization (0.08 → 0.05):**
- ⬜ Add explicit width/height to all images (missing on 12 images)
- ⬜ Reserve space for dynamic content (calendar, charts)
- ⬜ Use CSS `aspect-ratio` for responsive images
- **Expected Improvement:** 0.08 → 0.05 CLS

**Acceptance Criteria:**
- Lighthouse Performance 95+ (from 88)
- Core Web Vitals pass all thresholds
- Real User Monitoring (RUM) confirms metrics
- Zero layout shift on initial load

**Files to Modify:**
```
src/app/page.tsx
src/app/services/[slug]/page.tsx
src/components/ui/Image.tsx
next.config.js (add image optimization)
```

---

### 2.3 Database Query Optimization

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** No
**Estimated Time:** 2 days

#### Current Performance Issues:
- 6 slow queries identified (>500ms p95)
- Missing indexes on frequently joined tables
- N+1 query problems in booking/customer fetches

#### Tasks:

**Add Missing Indexes:**
- ⬜ `bookings.customer_id` (FK, heavily queried) - **Priority: HIGH**
- ⬜ `invoices.booking_id` (FK, join queries) - **Priority: HIGH**
- ⬜ `payments.invoice_id` (FK, payment lookups) - **Priority: HIGH**
- ⬜ Composite index on `bookings(scheduled_start, status)` for calendar queries
- ⬜ Composite index on `customers(created_at, status)` for analytics

**Optimize Slow Queries:**
- ⬜ Refactor `getBookingsWithDetails()` to use single query with joins (currently 1+N pattern):
```sql
-- BEFORE: 1 query + N queries for customers
SELECT * FROM bookings WHERE scheduled_start >= $1;
-- Then N queries: SELECT * FROM customers WHERE id = $customer_id;

-- AFTER: Single query with JOIN
SELECT
  b.*,
  c.first_name, c.last_name, c.email, c.phone,
  a.line1, a.city, a.state,
  t.first_name as tech_first_name, t.last_name as tech_last_name
FROM bookings b
LEFT JOIN customers c ON b.customer_id = c.id
LEFT JOIN addresses a ON b.address_id = a.id
LEFT JOIN technicians t ON b.primary_tech_id = t.id
WHERE b.scheduled_start >= $1
AND b.cancelled_at IS NULL;
```

**Create Materialized Views (3 views):**
- ⬜ `mv_monthly_revenue` - Pre-aggregated revenue by month/category
- ⬜ `mv_technician_stats` - Pre-calculated technician performance metrics
- ⬜ `mv_customer_lifetime_value` - Pre-computed CLV for dashboard
- ⬜ Add refresh trigger: `REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_revenue;`

**Acceptance Criteria:**
- All queries <200ms p95 (from >500ms)
- Zero N+1 query patterns
- Materialized views refresh every 15 minutes
- Database CPU usage <50% average

**Files to Create:**
```
supabase/migrations/20251014_add_indexes.sql
supabase/migrations/20251014_create_materialized_views.sql
src/lib/database/queries/optimized-bookings.ts
```

---

## Phase 3: Accessibility & UX (Weeks 5-6)

### 3.1 WCAG 2.2 Level AA Compliance (92% → 100%)

**Severity:** CRITICAL (Legal requirement)
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Current Gaps (from UX audit):
- 16 missing ARIA labels
- 9 forms without error descriptions
- 5 components missing focus trap
- 3 insufficient color contrast ratios
- Already have: Keyboard navigation, Skip links, Screen reader testing

#### Tasks:

**Add Missing ARIA Labels (16 locations):**
- ⬜ `ScheduleCalendar.tsx` - Add `aria-label` to calendar navigation buttons
- ⬜ `SearchBar.tsx` - Add `aria-label="Search bookings, customers, and invoices"`
- ⬜ `FilterDropdown.tsx` - Add `aria-label="Filter by status"`
- ⬜ `PaginationControls.tsx` - Add `aria-label` to prev/next buttons
- ⬜ `CustomerTable.tsx` - Add `aria-sort` to sortable columns
- ⬜ (11 more locations identified in UX audit)

**Add Form Error Descriptions (9 forms):**
- ⬜ Booking form - Add `aria-describedby` linking to error messages:
```tsx
<input
  id="scheduled-start"
  aria-invalid={errors.scheduledStart ? 'true' : 'false'}
  aria-describedby={errors.scheduledStart ? 'scheduled-start-error' : undefined}
/>
{errors.scheduledStart && (
  <p id="scheduled-start-error" role="alert" className="text-red-600">
    {errors.scheduledStart}
  </p>
)}
```
- ⬜ Payment form - Add inline error announcements
- ⬜ Customer profile form - Add validation error summary
- ⬜ (6 more forms identified in UX audit)

**Add Focus Trap to Modals (5 components):**
- ✅ **COMPLETED:** `Modal.tsx` already has focus trap implementation
- ⬜ `ConfirmDialog.tsx` - Add focus trap (copy from Modal.tsx)
- ⬜ `BookingDetailsModal.tsx` - Add focus trap
- ⬜ `PaymentModal.tsx` - Add focus trap
- ⬜ `ImageLightbox.tsx` - Add focus trap
- ⬜ `FilterPanel.tsx` (mobile only) - Add focus trap

**Fix Color Contrast Issues (3 locations):**
- ⬜ `.text-gray-400` on white background (2.5:1) → Change to `.text-gray-600` (4.5:1)
- ⬜ "Pending" badge yellow text (3.2:1) → Change to darker yellow (4.5:1)
- ⬜ Disabled button text (3.8:1) → Change to darker gray (4.5:1)

**Acceptance Criteria:**
- axe-core reports zero violations
- WAVE reports zero errors
- Manual keyboard navigation test passes
- NVDA/VoiceOver screen reader test passes
- Lighthouse Accessibility score 100/100

**Files to Modify:**
```
src/components/ScheduleCalendar.tsx
src/components/ui/SearchBar.tsx
src/components/ui/ConfirmDialog.tsx
src/components/forms/BookingForm.tsx
src/components/forms/PaymentForm.tsx
tailwind.config.ts (update color tokens)
```

---

### 3.2 Apple Human Interface Guidelines (HIG) Alignment

**Severity:** HIGH
**Priority:** MUST-HAVE (for iOS app consistency)
**Optional:** No
**Estimated Time:** 3 days

#### Tasks:

**Touch Targets (Already Good):**
- ✅ All buttons meet 44px minimum (verified in Button.tsx)
- ⬜ Verify on mobile devices (real device testing)

**SF Pro Font Integration:**
- ⬜ Add SF Pro font for Apple device users:
```typescript
// src/app/layout.tsx
import localFont from 'next/font/local';

const sfPro = localFont({
  src: [
    { path: '../fonts/SF-Pro-Display-Regular.woff2', weight: '400' },
    { path: '../fonts/SF-Pro-Display-Medium.woff2', weight: '500' },
    { path: '../fonts/SF-Pro-Display-Semibold.woff2', weight: '600' },
    { path: '../fonts/SF-Pro-Display-Bold.woff2', weight: '700' },
  ],
  variable: '--font-sf-pro',
  display: 'swap',
});
```
- ⬜ License SF Pro from Apple (free for app developers)

**Haptic Feedback (iOS Safari):**
- ⬜ Add haptic feedback on button presses (iOS 13+):
```typescript
function triggerHaptic() {
  if ('vibrate' in navigator) {
    navigator.vibrate(10); // 10ms light tap
  }
}
```
- ⬜ Add to critical actions: booking confirmation, payment success, error states

**iOS-style Modals:**
- ⬜ Update modal animations to match iOS sheet presentation:
```css
/* Slide up from bottom on mobile */
@media (max-width: 768px) {
  .modal {
    animation: slideUp 0.3s cubic-bezier(0.32, 0.72, 0, 1);
  }
}
```

**Acceptance Criteria:**
- SF Pro font renders on Apple devices
- Haptic feedback works in iOS Safari
- Modal animations match iOS system modals
- Design system documented in `/docs/design-system.md`

**Files to Modify:**
```
src/app/layout.tsx
public/fonts/ (add SF Pro fonts)
src/components/ui/Modal.tsx
src/components/ui/Button.tsx
src/lib/utils/haptics.ts (new file)
```

---

## Phase 4: Testing Infrastructure (Weeks 7-8)

### 4.1 Increase Test Coverage (45% → 80%)

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 5 days

#### Current Coverage Gaps:
- **Payment processing:** 0% coverage (CRITICAL)
- **RLS policies:** 0% coverage (CRITICAL)
- **API routes:** 25% coverage
- **UI components:** 60% coverage (good)
- **Business logic:** 55% coverage

#### Tasks:

**Payment Processing Tests (src/lib/payments/stripe-integration.ts):**
- ⬜ Unit tests for `createPaymentIntent()` - mock Stripe API
- ⬜ Unit tests for `refundPayment()` - test idempotency
- ⬜ Unit tests for `verifyWebhookSignature()` - test signature verification
- ⬜ Integration tests for payment flow end-to-end
- **Target Coverage:** 0% → 85%

**RLS Policy Tests (supabase/migrations/):**
- ⬜ Create test harness for RLS policies:
```sql
-- Test file: supabase/tests/rls_bookings.test.sql
BEGIN;
  SELECT plan(10);

  -- Test 1: Employee can see all bookings
  SET request.jwt.claims = '{"role": "employee", "employee_id": "123"}';
  SELECT ok(
    (SELECT count(*) FROM bookings) > 0,
    'Employee can see bookings'
  );

  -- Test 2: Customer can only see their own bookings
  SET request.jwt.claims = '{"role": "customer", "customer_id": "456"}';
  SELECT is(
    (SELECT count(*) FROM bookings WHERE customer_id != '456'),
    0::bigint,
    'Customer cannot see other bookings'
  );

  SELECT * FROM finish();
ROLLBACK;
```
- ⬜ Test all 50+ tables with RLS policies
- ⬜ Test edge cases: expired JWT, missing claims, malicious queries
- **Target Coverage:** 0% → 100% (all RLS policies tested)

**API Route Tests:**
- ⬜ Test `/api/bookings` - query filters, pagination, authorization
- ⬜ Test `/api/payments` - Stripe integration, error handling
- ⬜ Test `/api/employee/refunds` - approval workflow, multi-level authorization
- ⬜ Test rate limiting on all routes
- **Target Coverage:** 25% → 80%

**Component Tests (React Testing Library):**
- ⬜ Test `<CommandPalette />` - keyboard navigation, search, results
- ⬜ Test `<BookingForm />` - validation, submission, error states
- ⬜ Test `<Modal />` - focus trap, escape key, backdrop click
- ⬜ Test `<ScheduleCalendar />` - date navigation, event rendering
- **Target Coverage:** 60% → 85%

**Acceptance Criteria:**
- Overall test coverage 80%+ (from 45%)
- Payment processing 85%+ coverage
- RLS policies 100% tested
- All tests pass in CI/CD
- Test execution time <2 minutes

**Files to Create:**
```
__tests__/unit/lib/payments/stripe-integration.test.ts
__tests__/integration/api/payments.test.ts
supabase/tests/rls_bookings.test.sql
supabase/tests/rls_customers.test.sql
__tests__/components/CommandPalette.test.tsx
__tests__/components/BookingForm.test.tsx
```

---

### 4.2 End-to-End (E2E) Testing with Playwright

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Tasks:

**Critical User Flows:**
- ⬜ Test booking creation flow (customer portal):
```typescript
test('Customer can create a booking', async ({ page }) => {
  await page.goto('/customer/bookings');
  await page.click('button:has-text("New Booking")');

  await page.fill('[name="service"]', 'AC Repair');
  await page.fill('[name="scheduled_date"]', '2025-11-01');
  await page.click('button:has-text("Confirm")');

  await expect(page.locator('text=Booking confirmed')).toBeVisible();
});
```

- ⬜ Test payment flow (Stripe test mode):
```typescript
test('Customer can pay invoice', async ({ page }) => {
  await page.goto('/customer/invoices/123');
  await page.click('button:has-text("Pay Now")');

  // Fill Stripe Elements iframe
  const stripeFrame = page.frameLocator('iframe[name^="__privateStripeFrame"]');
  await stripeFrame.locator('[name="cardnumber"]').fill('4242424242424242');
  await stripeFrame.locator('[name="exp-date"]').fill('12/30');
  await stripeFrame.locator('[name="cvc"]').fill('123');

  await page.click('button:has-text("Pay $150.00")');
  await expect(page.locator('text=Payment successful')).toBeVisible();
});
```

- ⬜ Test refund approval workflow (employee portal):
```typescript
test('Manager can approve refund', async ({ page }) => {
  await page.goto('/employee/refunds');
  await page.click('button:has-text("Approve")');
  await page.fill('textarea[name="notes"]', 'Customer complaint');
  await page.click('button:has-text("Confirm Approval")');

  await expect(page.locator('text=Refund approved')).toBeVisible();
});
```

**Visual Regression Testing:**
- ⬜ Set up Playwright visual testing:
```typescript
test('Homepage looks correct', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveScreenshot('homepage.png', {
    fullPage: true,
    maxDiffPixels: 100,
  });
});
```

**Acceptance Criteria:**
- 15+ E2E tests covering critical flows
- Visual regression tests for 10 key pages
- Tests run in CI/CD on every PR
- Flaky test rate <5%

**Files to Create:**
```
e2e/booking-flow.spec.ts
e2e/payment-flow.spec.ts
e2e/refund-approval.spec.ts
e2e/visual-regression.spec.ts
playwright.config.ts
```

---

## Phase 5: Architecture Improvements (Weeks 9-10)

### 5.1 Migrate API Routes to Server Actions

**Severity:** HIGH
**Priority:** MUST-HAVE (Next.js 15 best practice)
**Optional:** No
**Estimated Time:** 4 days

#### Why Migrate?
- **Performance:** Server Actions use RSC streams (faster than API routes)
- **Type Safety:** Automatic type inference from server to client
- **Caching:** Integrated with Next.js 15 cache system
- **Progressive Enhancement:** Works without JavaScript

#### Migration Plan (33 API routes → Server Actions):

**Phase 1 - Read-only APIs (15 routes, 2 days):**
- ⬜ `/api/bookings` → `src/actions/bookings/get-bookings.ts`
- ⬜ `/api/customers` → `src/actions/customers/get-customers.ts`
- ⬜ `/api/invoices` → `src/actions/invoices/get-invoices.ts`
- ⬜ `/api/technicians` → `src/actions/technicians/get-technicians.ts`
- ⬜ (11 more read APIs)

**Example Migration:**
```typescript
// BEFORE: src/app/api/bookings/route.ts
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = getSupabaseAdmin();
  const { data: bookings, error } = await supabase.from("bookings").select("*");

  return NextResponse.json({ bookings });
}

// AFTER: src/actions/bookings/get-bookings.ts
'use server';

import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

export async function getBookings(filters?: BookingFilters) {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');

  const supabase = getSupabaseAdmin();
  let query = supabase.from("bookings").select("*");

  if (filters?.startDate) query = query.gte("scheduled_start", filters.startDate);
  if (filters?.endDate) query = query.lte("scheduled_end", filters.endDate);

  const { data: bookings, error } = await query;
  if (error) throw error;

  return bookings;
}
```

**Phase 2 - Mutation APIs (18 routes, 2 days):**
- ⬜ `/api/bookings (POST/PATCH/DELETE)` → `src/actions/bookings/create-booking.ts`, `update-booking.ts`, `delete-booking.ts`
- ⬜ `/api/payments (POST)` → `src/actions/payments/create-payment.ts`
- ⬜ `/api/employee/refunds/[id]/approve` → `src/actions/refunds/approve-refund.ts`
- ⬜ (15 more mutation APIs)

**Acceptance Criteria:**
- All 33 API routes migrated to Server Actions
- Type safety verified with TypeScript strict mode
- Error handling standardized with `@/lib/actions/action-result.ts`
- Performance improved by 20% (measured via Vercel Analytics)

**Files to Create:**
```
src/actions/bookings/get-bookings.ts
src/actions/bookings/create-booking.ts
src/actions/customers/get-customers.ts
src/actions/payments/create-payment.ts
src/lib/actions/action-result.ts (Result<T, E> type)
```

---

### 5.2 Implement Optimistic UI Updates

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** Yes
**Estimated Time:** 2 days

#### Tasks:

**Optimistic Booking Creation:**
```typescript
'use client';

import { useOptimistic } from 'react';
import { createBooking } from '@/actions/bookings/create-booking';

export function BookingForm() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [optimisticBookings, addOptimisticBooking] = useOptimistic(
    bookings,
    (state, newBooking: Booking) => [...state, newBooking]
  );

  async function handleSubmit(formData: FormData) {
    const tempBooking = {
      id: crypto.randomUUID(),
      ...Object.fromEntries(formData),
      status: 'pending',
    };

    addOptimisticBooking(tempBooking);

    try {
      const booking = await createBooking(formData);
      setBookings([...bookings, booking]);
    } catch (error) {
      // Optimistic update reverted automatically
      alert('Failed to create booking');
    }
  }

  return (
    <form action={handleSubmit}>
      {/* form fields */}
    </form>
  );
}
```

**Apply to:**
- ⬜ Booking creation/updates
- ⬜ Invoice creation
- ⬜ Customer profile updates
- ⬜ Payment submission (show "Processing..." immediately)

**Acceptance Criteria:**
- Perceived performance improved (feels instant)
- Rollback handling for failed mutations
- Loading states for slow connections

**Files to Modify:**
```
src/components/forms/BookingForm.tsx
src/components/forms/InvoiceForm.tsx
src/components/forms/CustomerProfileForm.tsx
```

---

### 5.3 Implement Request Deduplication & Caching

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** No
**Estimated Time:** 2 days

#### Current Issue:
- Multiple components fetch same data independently
- No caching layer (every request hits Supabase)
- Average of 3-5 redundant requests per page load

#### Tasks:

**React Cache (RSC Deduplication):**
```typescript
// src/actions/bookings/get-bookings.ts
'use server';

import { cache } from 'react';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

export const getBookings = cache(async (filters?: BookingFilters) => {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase.from('bookings').select('*');
  return data;
});
```
- ⬜ Add `cache()` wrapper to all Server Actions
- ⬜ Deduplicates requests within single request/response cycle

**Next.js 15 Data Cache:**
```typescript
// src/actions/bookings/get-bookings.ts
'use server';

export async function getBookings(filters?: BookingFilters) {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase.from('bookings').select('*');

  return data;
}

// Mark as cacheable in component
export const revalidate = 60; // Cache for 60 seconds
```
- ⬜ Configure cache durations per data type:
  - Bookings: 30 seconds (frequently changing)
  - Customers: 5 minutes (infrequently changing)
  - Services: 1 hour (rarely changing)
  - Settings: 1 day (almost never changing)

**Client-Side Cache (React Query):**
- ⬜ Install and configure TanStack Query (React Query):
```typescript
// src/app/providers.tsx
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // 30 seconds
      cacheTime: 300_000, // 5 minutes
      refetchOnWindowFocus: false,
    },
  },
});

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
```

**Acceptance Criteria:**
- Redundant requests reduced from 3-5 to 1 per page
- Cache hit rate >70%
- Stale data never shown (proper revalidation)
- Network requests reduced by 60%

**Files to Create:**
```
src/app/providers.tsx
src/lib/query-client.ts
package.json (add @tanstack/react-query)
```

---

## Phase 6: Mobile Web Optimization (Weeks 11-12)

### 6.1 Responsive Design Improvements

**Severity:** HIGH
**Priority:** MUST-HAVE (for Stage 2 iOS app)
**Optional:** No
**Estimated Time:** 3 days

#### Current Mobile Score: 20/100 (Poor)
#### Target Mobile Score: 95/100

#### Tasks:

**Fix Touch Target Sizes:**
- ✅ Buttons already meet 44px minimum (Button.tsx)
- ⬜ Increase filter dropdown touch targets (currently 36px)
- ⬜ Increase table row touch targets (currently 40px)

**Mobile-First Calendar:**
- ⬜ Implement mobile calendar view (currently desktop-only):
```typescript
// Desktop: Week view with time slots
// Mobile: Day view with scrollable list

{isMobile ? (
  <DayListView bookings={bookings} />
) : (
  <FullCalendar view="timeGridWeek" />
)}
```

**Bottom Sheet Navigation (iOS-style):**
- ⬜ Convert mobile filters to bottom sheet:
```typescript
import { Sheet } from '@/components/ui/Sheet';

<Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
  <SheetContent side="bottom" className="h-[80vh]">
    <FilterPanel />
  </SheetContent>
</Sheet>
```

**Mobile-Optimized Tables:**
- ⬜ Convert data tables to card view on mobile:
```typescript
{isMobile ? (
  <div className="space-y-4">
    {bookings.map(booking => (
      <BookingCard key={booking.id} booking={booking} />
    ))}
  </div>
) : (
  <BookingTable bookings={bookings} />
)}
```

**Acceptance Criteria:**
- Lighthouse Mobile score 95+
- All touch targets 44px+
- No horizontal scrolling
- Bottom sheet navigation working

**Files to Modify:**
```
src/components/ScheduleCalendar.tsx
src/components/ui/Sheet.tsx (new)
src/components/ui/BookingCard.tsx (new)
src/hooks/useMediaQuery.ts (new)
```

---

### 6.2 Progressive Web App (PWA)

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** Yes
**Estimated Time:** 2 days

#### Tasks:

**Add Web App Manifest:**
```json
// public/manifest.json
{
  "name": "2 Seasons HVAC",
  "short_name": "2 Seasons",
  "description": "HVAC service management",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#1e40af",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

**Add Service Worker (Basic Caching):**
```typescript
// src/app/sw.ts
import { precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst } from 'workbox-strategies';

// Precache static assets
precacheAndRoute(self.__WB_MANIFEST);

// Cache API responses (read-only)
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkFirst({
    cacheName: 'api-cache',
    networkTimeoutSeconds: 3,
  })
);

// Cache images
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'image-cache',
    plugins: [
      {
        cacheableResponse: { statuses: [0, 200] },
        expiration: { maxEntries: 60, maxAgeSeconds: 30 * 24 * 60 * 60 }, // 30 days
      },
    ],
  })
);
```

**Add Install Prompt:**
```typescript
// src/components/InstallPrompt.tsx
'use client';

import { useEffect, useState } from 'react';

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response: ${outcome}`);
    setDeferredPrompt(null);
  };

  if (!deferredPrompt) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg">
      <p className="font-semibold">Install 2 Seasons HVAC</p>
      <p className="text-sm">Add to home screen for quick access</p>
      <button onClick={handleInstall} className="mt-2 bg-white text-blue-600 px-4 py-2 rounded">
        Install
      </button>
    </div>
  );
}
```

**Acceptance Criteria:**
- PWA installable on iOS/Android
- Basic offline support (static assets cached)
- Lighthouse PWA score 100/100

**Files to Create:**
```
public/manifest.json
src/app/sw.ts
src/components/InstallPrompt.tsx
next.config.js (add PWA plugin)
```

---

## Phase 7: Final Verification (Week 12)

### 7.1 Comprehensive QA & Testing

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Tasks:

**Automated Test Runs:**
- ⬜ Run full test suite: `npm run test` (all unit/integration tests)
- ⬜ Run E2E tests: `npm run test:e2e` (Playwright)
- ⬜ Run RLS tests: `npm run test:rls` (Supabase pgTAP)
- ⬜ Verify all tests pass (target: 100% pass rate)

**Manual QA Checklist:**
- ⬜ Test all critical user flows (booking, payment, refund)
- ⬜ Test on 5 devices: iPhone 15, iPad Pro, MacBook, Android phone, Windows PC
- ⬜ Test on 5 browsers: Safari, Chrome, Firefox, Edge, Brave
- ⬜ Test keyboard navigation (all pages)
- ⬜ Test screen reader (NVDA, VoiceOver)

**Performance Verification:**
- ⬜ Lighthouse audit (all pages): Performance 95+, Accessibility 100, Best Practices 100, SEO 95+
- ⬜ Core Web Vitals verification (Real User Monitoring)
- ⬜ Bundle size verification: <340KB main bundle

**Security Verification:**
- ⬜ Security headers check: https://securityheaders.com (A+ rating)
- ⬜ CSP violation check (zero violations in production)
- ⬜ RLS policy verification (100% coverage, all tested)
- ⬜ SQL injection testing (automated security scan)

**Acceptance Criteria:**
- All automated tests pass
- Zero critical bugs found in manual QA
- All performance targets met
- All security checks pass
- Stage 2 gate criteria met

---

### 7.2 Documentation & Handoff

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 2 days

#### Tasks:

**Update Documentation:**
- ⬜ Update `/docs/API.md` - Document all new Server Actions
- ⬜ Update `/docs/ARCHITECTURE.md` - Reflect Server Actions migration
- ⬜ Update `/docs/TESTING.md` - Document test coverage improvements
- ⬜ Update `/docs/DEPLOYMENT.md` - Add new environment variables
- ⬜ Create `/docs/STAGE_1_COMPLETION.md` - Summary of all work done

**Create Runbooks:**
- ⬜ `/runbooks/performance-monitoring.md` - How to monitor Core Web Vitals
- ⬜ `/runbooks/security-incident-response.md` - How to respond to security issues
- ⬜ `/runbooks/database-migration.md` - How to safely run migrations

**Create Stage 2 Prerequisites Document:**
- ⬜ `/docs/STAGE_2_PREREQUISITES.md` - Everything needed before app development:
  - API endpoints ready for iOS consumption
  - Authentication flow ready (OAuth 2.0 + PKCE)
  - Push notification infrastructure planned
  - Offline sync strategy defined
  - BFF architecture planned

**Acceptance Criteria:**
- All documentation up-to-date
- Runbooks created for critical operations
- Stage 2 prerequisites document complete
- Team trained on new architecture

**Files to Create:**
```
docs/STAGE_1_COMPLETION.md
docs/STAGE_2_PREREQUISITES.md
runbooks/performance-monitoring.md
runbooks/security-incident-response.md
runbooks/database-migration.md
```

---

## Stage 1 Completion Checklist

### Gate Criteria (Must Pass All):

- [ ] **Code Quality**
  - [ ] Zero TypeScript errors
  - [ ] Zero ESLint errors
  - [ ] <10 ESLint warnings (non-production only)
  - [ ] No code redundancy (DRY principle enforced)

- [ ] **Performance**
  - [ ] Lighthouse Performance 95+ (from 88)
  - [ ] Bundle size <340KB (from 487KB)
  - [ ] LCP <2.5s (from 2.8s)
  - [ ] TTFB <200ms (from 320ms)
  - [ ] CLS <0.1 (from 0.08)

- [ ] **Accessibility**
  - [ ] WCAG 2.2 Level AA 100% (from 92%)
  - [ ] Zero axe-core violations
  - [ ] Lighthouse Accessibility 100/100
  - [ ] Keyboard navigation works everywhere
  - [ ] Screen reader tested (NVDA + VoiceOver)

- [ ] **Security**
  - [ ] Security headers A+ rating
  - [ ] CSP implemented (zero violations)
  - [ ] RLS policies 100% tested
  - [ ] Zero SQL injection vulnerabilities

- [ ] **Testing**
  - [ ] Test coverage 80%+ (from 45%)
  - [ ] Payment processing 85%+ coverage
  - [ ] RLS policies 100% tested
  - [ ] 15+ E2E tests passing

- [ ] **Architecture**
  - [ ] All API routes migrated to Server Actions (33 routes)
  - [ ] Request deduplication implemented
  - [ ] React Query caching configured
  - [ ] Optimistic UI updates working

- [ ] **Mobile Web**
  - [ ] Lighthouse Mobile 95+ (from 20)
  - [ ] All touch targets 44px+
  - [ ] Bottom sheet navigation working
  - [ ] PWA installable

- [ ] **Documentation**
  - [ ] All docs updated
  - [ ] Runbooks created
  - [ ] Stage 2 prerequisites documented
  - [ ] Team trained

---

## Timeline Summary

| Week | Phase | Key Deliverables | Gate Check |
|------|-------|------------------|------------|
| 1-2 | Foundation Fixes | TypeScript errors fixed, redundancy removed, security headers added | Code quality 100% |
| 3-4 | Performance Optimization | Bundle <340KB, LCP <2.5s, database optimized | Performance 95+ |
| 5-6 | Accessibility & UX | WCAG 100%, HIG aligned, SF Pro integrated | Accessibility 100 |
| 7-8 | Testing Infrastructure | Coverage 80%+, E2E tests, RLS tests | Testing complete |
| 9-10 | Architecture Improvements | Server Actions, caching, optimistic UI | Architecture modern |
| 11-12 | Mobile Web & QA | Mobile 95+, PWA, comprehensive QA | Stage 2 ready |

**Total Duration:** 12 weeks
**Total Estimated Effort:** ~240 hours (30 hours/week × 8 weeks for 1 developer)
**Recommended Team:** 2 developers (frontend + backend) → 6 weeks calendar time

---

## Cost Estimate (Stage 1 Only)

### Development Costs:
- **Senior Full-Stack Developer:** 240 hours × $100/hr = $24,000
- **QA Engineer:** 40 hours × $75/hr = $3,000
- **Total Development:** $27,000

### Infrastructure Costs (3 months):
- **Supabase:** $100/mo × 3 = $300
- **Vercel Pro:** $20/mo × 3 = $60
- **Monitoring (Axiom):** $25/mo × 3 = $75
- **Total Infrastructure:** $435

### Total Stage 1 Cost: $27,435

---

## Risk Management

### High Risks:
1. **Server Actions Migration Complexity** - Mitigation: Migrate incrementally, test thoroughly
2. **Test Coverage Gap** - Mitigation: Use TDD approach, pair programming
3. **Performance Regression** - Mitigation: Lighthouse CI, performance budgets

### Medium Risks:
1. **Browser Compatibility Issues** - Mitigation: Test on 5 browsers, use Playwright
2. **RLS Policy Bugs** - Mitigation: Comprehensive pgTAP tests, security audit

### Low Risks:
1. **Documentation Drift** - Mitigation: Update docs in same PR as code changes
2. **Team Knowledge Transfer** - Mitigation: Pair programming, code reviews

---

## Success Metrics

### Quantitative:
- Performance score: 88 → 95 (+8%)
- Bundle size: 487KB → 340KB (-30%)
- Test coverage: 45% → 80% (+35%)
- Accessibility: 92% → 100% (+8%)
- Mobile score: 20 → 95 (+375%)

### Qualitative:
- Code maintainability improved (DRY, modern patterns)
- Developer confidence increased (comprehensive tests)
- User experience enhanced (accessibility, performance)
- Security posture strengthened (CSP, RLS tests)

---

## Next Steps After Stage 1

Once all gate criteria pass, proceed to **Stage 2: App Development** (see `STAGE_2_APP_DEVELOPMENT.md`):
1. Review Stage 2 prerequisites document
2. Set up iOS development environment (Xcode, Swift, SwiftUI)
3. Design BFF (Backend-for-Frontend) architecture
4. Begin native app development

**End of Stage 1**

*Last updated: October 14, 2025*
*Version: 1.0.0*
*Next stage: STAGE_2_APP_DEVELOPMENT.md*
