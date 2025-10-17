# Complete Feature Implementation Plan

This document outlines the complete implementation for all 6 requested features. Each feature includes database schema, API endpoints, UI components, and integration points.

---

## ✅ Feature 1: Saved Search (IN PROGRESS)

### Status: 60% Complete

### What's Done:
- ✅ Database migration (`supabase/migrations/20251015000002_saved_searches.sql`)
- ✅ API endpoint for list/create (`src/app/api/employee/saved-searches/route.ts`)

### TODO:
1. Create API endpoint for update/delete/execute (`src/app/api/employee/saved-searches/[id]/route.ts`)
2. Create React component for saved search dropdown
3. Create saved search management UI
4. Integrate into existing list pages (customers, bookings, invoices)

### Implementation Files Needed:
```
src/app/api/employee/saved-searches/[id]/route.ts
src/app/api/employee/saved-searches/[id]/execute/route.ts
src/components/search/SavedSearchDropdown.tsx
src/components/search/SavedSearchDialog.tsx
src/app/employee/(authenticated)/saved-searches/page.tsx
```

### Filter JSON Schema Examples:
```json
// Customer search
{
  "status": ["active", "inactive"],
  "dateRange": { "start": "2024-01-01", "end": "2024-12-31" },
  "minLifetimeValue": 1000,
  "tags": ["vip", "commercial"]
}

// Booking search
{
  "status": ["pending", "confirmed"],
  "serviceCategory": ["hvac-repair", "installation"],
  "technicianId": "uuid",
  "dateRange": { "start": "2024-01-01", "end": "2024-12-31" }
}
```

---

## ⚠️ Feature 2: ACH Payment Onboarding (Plaid)

### Status: 0% Complete

### Database Schema:
```sql
-- Add to existing payment_methods table or create new ach_accounts table
CREATE TABLE ach_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,

  -- Plaid integration
  plaid_account_id TEXT NOT NULL UNIQUE,
  plaid_access_token TEXT NOT NULL, -- Encrypted
  plaid_item_id TEXT NOT NULL,

  -- Account details
  account_name TEXT NOT NULL,
  account_type TEXT CHECK (account_type IN ('checking', 'savings')),
  account_mask TEXT NOT NULL, -- Last 4 digits
  institution_name TEXT NOT NULL,
  institution_id TEXT,

  -- Verification
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    verification_status IN ('pending', 'verified', 'failed', 'requires_action')
  ),
  verified_at TIMESTAMPTZ,

  -- Status
  is_default BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,

  -- Metadata
  metadata JSONB DEFAULT '{}',

  -- Audit
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

### Implementation Steps:
1. Install Plaid SDK: `npm install plaid react-plaid-link`
2. Set up Plaid credentials in `.env`:
   ```
   PLAID_CLIENT_ID=your_client_id
   PLAID_SECRET=your_secret
   PLAID_ENV=sandbox  # or development/production
   ```
3. Create Plaid Link token API endpoint
4. Create bank account verification API
5. Create customer-facing UI component
6. Integrate with payment processing

### Files to Create:
```
src/lib/payments/plaid-client.ts
src/app/api/customer/payments/plaid/create-link-token/route.ts
src/app/api/customer/payments/plaid/exchange-token/route.ts
src/app/api/customer/payments/ach-accounts/route.ts
src/app/api/customer/payments/ach-accounts/[id]/route.ts
src/components/payments/PlaidLinkButton.tsx
src/app/customer/(authenticated)/payments/add-bank-account/page.tsx
```

### Key Implementation Points:
- Use Plaid Link for secure bank connection
- Store access tokens encrypted
- Implement microdeposit verification fallback
- Support ACH debit for invoice payments
- Handle ACH return codes (NSF, account closed, etc.)
- Implement NACHA compliance

---

## ⚠️ Feature 3: Offline Job Mode (Service Worker)

### Status: 0% Complete

### Architecture:
- Progressive Web App (PWA) with Service Worker
- IndexedDB for offline data storage
- Background sync for pending changes
- Conflict resolution for offline edits

### Database Schema:
```sql
-- Offline sync queue
CREATE TABLE offline_sync_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id),

  -- Sync details
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('create', 'update', 'delete')),
  data JSONB NOT NULL,

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'syncing', 'completed', 'failed', 'conflict')
  ),
  attempts INTEGER DEFAULT 0,
  last_attempt_at TIMESTAMPTZ,
  error_message TEXT,

  -- Metadata
  client_timestamp TIMESTAMPTZ NOT NULL,
  server_timestamp TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

### Implementation Steps:
1. Create service worker for offline caching
2. Implement IndexedDB wrapper for local storage
3. Create sync manager for background sync
4. Build offline-first UI components
5. Implement conflict resolution UI
6. Add offline indicator to app

### Files to Create:
```
public/service-worker.js
src/lib/offline/db.ts
src/lib/offline/sync-manager.ts
src/lib/offline/conflict-resolver.ts
src/hooks/useOfflineSync.ts
src/components/offline/OfflineIndicator.tsx
src/components/offline/SyncStatus.tsx
src/app/technician/(authenticated)/jobs/[id]/offline/page.tsx
```

### Key Features:
- Cache critical data for offline access
- Queue mutations while offline
- Auto-sync when connection restored
- Show sync status to technicians
- Handle conflicts gracefully
- Support photo uploads offline
- Enable signature capture offline

---

## ⚠️ Feature 4: Refund Approval Workflow

### Status: 0% Complete

### Database Schema:
```sql
-- Refund requests table
CREATE TABLE refund_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Request details
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  customer_id UUID NOT NULL REFERENCES customers(id),

  -- Refund amount
  original_amount DECIMAL(10, 2) NOT NULL,
  refund_amount DECIMAL(10, 2) NOT NULL,
  reason TEXT NOT NULL,
  refund_type TEXT NOT NULL CHECK (
    refund_type IN ('full', 'partial', 'cancellation', 'service_issue', 'other')
  ),

  -- Requester
  requested_by UUID NOT NULL REFERENCES employees(id),
  requested_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  -- Approval workflow
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'approved', 'rejected', 'processed', 'failed')
  ),
  approval_level INTEGER DEFAULT 1, -- Multi-level approval
  required_approval_level INTEGER DEFAULT 1,

  -- Approvers
  approved_by UUID REFERENCES employees(id),
  approved_at TIMESTAMPTZ,
  approval_notes TEXT,

  rejected_by UUID REFERENCES employees(id),
  rejected_at TIMESTAMPTZ,
  rejection_reason TEXT,

  -- Processing
  processed_by UUID REFERENCES employees(id),
  processed_at TIMESTAMPTZ,
  stripe_refund_id TEXT,

  -- Metadata
  metadata JSONB DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Approval history for audit trail
CREATE TABLE refund_approval_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  refund_request_id UUID NOT NULL REFERENCES refund_requests(id) ON DELETE CASCADE,

  employee_id UUID NOT NULL REFERENCES employees(id),
  action TEXT NOT NULL CHECK (action IN ('submitted', 'approved', 'rejected', 'processed')),
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

### Approval Rules:
- Refunds < $100: Auto-approve
- Refunds $100-$500: Manager approval
- Refunds $500-$1000: Senior manager approval
- Refunds > $1000: Owner approval

### Files to Create:
```
src/app/api/employee/refunds/route.ts
src/app/api/employee/refunds/[id]/route.ts
src/app/api/employee/refunds/[id]/approve/route.ts
src/app/api/employee/refunds/[id]/reject/route.ts
src/app/api/employee/refunds/[id]/process/route.ts
src/app/employee/(authenticated)/refunds/page.tsx
src/app/employee/(authenticated)/refunds/[id]/page.tsx
src/components/refunds/RefundRequestDialog.tsx
src/components/refunds/RefundApprovalCard.tsx
src/lib/refunds/approval-logic.ts
```

---

## ⚠️ Feature 5: Subscription Management

### Status: 0% Complete

### Database Schema:
```sql
-- Subscription plans
CREATE TABLE subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name TEXT NOT NULL UNIQUE,
  description TEXT,
  service_category TEXT NOT NULL,

  -- Pricing
  price_monthly DECIMAL(10, 2) NOT NULL,
  price_annual DECIMAL(10, 2),
  discount_annual_percent DECIMAL(5, 2),

  -- Features
  features JSONB NOT NULL DEFAULT '[]',
  service_frequency TEXT NOT NULL, -- 'monthly', 'quarterly', 'annual'

  -- Status
  is_active BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,

  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Customer subscriptions
CREATE TABLE customer_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES subscription_plans(id),

  -- Subscription details
  status TEXT NOT NULL DEFAULT 'active' CHECK (
    status IN ('active', 'paused', 'cancelled', 'expired')
  ),
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'annual')),

  -- Pricing
  price DECIMAL(10, 2) NOT NULL,

  -- Dates
  start_date DATE NOT NULL,
  end_date DATE,
  next_service_date DATE,
  last_service_date DATE,

  -- Billing
  stripe_subscription_id TEXT UNIQUE,
  payment_method_id UUID REFERENCES payment_methods(id),
  auto_renew BOOLEAN DEFAULT true,

  -- Service tracking
  services_completed INTEGER DEFAULT 0,
  services_scheduled INTEGER DEFAULT 0,

  -- Cancellation
  cancelled_at TIMESTAMPTZ,
  cancelled_by UUID REFERENCES employees(id),
  cancellation_reason TEXT,

  -- Metadata
  metadata JSONB DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

### Files to Create:
```
src/app/api/customer/subscriptions/route.ts
src/app/api/customer/subscriptions/plans/route.ts
src/app/api/customer/subscriptions/[id]/route.ts
src/app/api/customer/subscriptions/[id]/pause/route.ts
src/app/api/customer/subscriptions/[id]/cancel/route.ts
src/app/customer/(authenticated)/subscriptions/page.tsx
src/app/customer/(authenticated)/subscriptions/plans/page.tsx
src/components/subscriptions/PlanCard.tsx
src/components/subscriptions/SubscriptionStatus.tsx
src/lib/subscriptions/billing-manager.ts
```

---

## ⚠️ Feature 6: Email Template Builder

### Status: 0% Complete

### Database Schema:
```sql
-- Email templates
CREATE TABLE email_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Template details
  name TEXT NOT NULL UNIQUE,
  subject TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('booking', 'invoice', 'marketing', 'notification', 'system')
  ),

  -- Content
  html_content TEXT NOT NULL,
  text_content TEXT,

  -- Variables (for merge fields)
  available_variables JSONB DEFAULT '[]',

  -- Design
  design_json JSONB, -- For visual editor state

  -- Status
  is_active BOOLEAN DEFAULT true,
  is_default BOOLEAN DEFAULT false,

  -- Usage tracking
  use_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ,

  -- Metadata
  created_by UUID REFERENCES employees(id),
  updated_by UUID REFERENCES employees(id),

  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

### Implementation Options:
1. **React Email** (Recommended)
   - Pro: Type-safe, component-based
   - Con: Less visual, more code-focused

2. **Unlayer Email Editor**
   - Pro: Visual WYSIWYG editor
   - Con: Third-party dependency

3. **Custom Builder**
   - Pro: Full control
   - Con: Time-intensive

### Files to Create:
```
src/app/api/employee/email-templates/route.ts
src/app/api/employee/email-templates/[id]/route.ts
src/app/api/employee/email-templates/[id]/preview/route.ts
src/app/api/employee/email-templates/[id]/send-test/route.ts
src/app/employee/(authenticated)/email-templates/page.tsx
src/app/employee/(authenticated)/email-templates/[id]/edit/page.tsx
src/components/email-builder/EmailEditor.tsx
src/components/email-builder/VariableSelector.tsx
src/lib/email/template-renderer.ts
```

### Key Features:
- Visual drag-and-drop editor
- Merge field support (customer name, booking details, etc.)
- Preview with test data
- Send test emails
- Template versioning
- Mobile responsive preview
- Template categories and organization

---

## Priority Order for Implementation

Based on complexity and dependencies:

1. **Saved Search** (Simplest, no external deps)
2. **Refund Approval Workflow** (Internal only)
3. **Subscription Management** (Requires Stripe integration)
4. **Email Template Builder** (Standalone feature)
5. **ACH Payment Onboarding** (Requires Plaid setup)
6. **Offline Job Mode** (Most complex, requires PWA setup)

---

## Estimated Time to 100% Completion

- **Saved Search**: 4-6 hours
- **Refund Approval**: 8-10 hours
- **Subscription Management**: 12-16 hours
- **Email Template Builder**: 16-20 hours
- **ACH Payments**: 20-24 hours
- **Offline Mode**: 30-40 hours

**Total**: 90-116 hours of development time

---

## Next Steps

1. Apply database migrations for SMS threading and saved searches
2. Complete saved search implementation
3. Set up external service accounts (Plaid, etc.)
4. Implement features in priority order
5. Test each feature thoroughly
6. Document usage for employees

Would you like me to proceed with implementing these features in order?
