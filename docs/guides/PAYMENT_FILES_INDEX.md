# Payment System - Complete File Index

## Database Layer

### Migration File
```
/supabase/migrations/20241014000003_payment_system.sql (979 lines)
```
**Purpose:** Complete database schema for payment system
**Contains:**
- 7 tables: payment_methods, recurring_billing_schedules, payment_plans, payment_installments, payment_transactions, refunds, dunning_history
- 40+ indexes for performance
- Row Level Security (RLS) policies
- Helper functions for calculations
- Automatic triggers
- Table comments and documentation

## Library Layer (/src/lib/payments/)

### Core Files

#### types.ts (663 lines)
**Purpose:** TypeScript type definitions
**Exports:**
- Payment method types and interfaces
- Recurring billing types
- Payment plan types
- Transaction types
- Refund types
- Dunning types
- API response types
- Error classes

#### stripe-integration.ts (675 lines)
**Purpose:** Stripe API integration
**Key Functions:**
- `createPaymentIntent()` - Create payment intent
- `confirmPaymentIntent()` - Confirm payment
- `setupACHPayment()` - Setup bank account
- `savePaymentMethod()` - Store payment method
- `deletePaymentMethod()` - Remove payment method
- `verifyWebhookSignature()` - Verify webhook
- `handleWebhookEvent()` - Process webhook
- `calculateProcessingFee()` - Calculate fees

#### recurring-billing.ts (763 lines)
**Purpose:** Subscription management
**Key Functions:**
- `createSubscription()` - Create subscription
- `updateSubscription()` - Update with proration
- `cancelSubscription()` - Cancel subscription
- `pauseSubscription()` - Pause billing
- `resumeSubscription()` - Resume billing
- `processBillingCycle()` - Auto-billing
- `sendRenewalReminder()` - Send reminders

#### installment-plans.ts (708 lines)
**Purpose:** Payment plan management
**Key Functions:**
- `createPaymentPlan()` - Create plan
- `processInstallmentPayment()` - Charge installment
- `calculateEarlyPayoff()` - Calculate payoff
- `processEarlyPayoff()` - Process payoff
- `getPaymentSchedule()` - Get schedule

#### dunning.ts (705 lines)
**Purpose:** Failed payment recovery
**Key Functions:**
- `initiateDunning()` - Start dunning
- `retryPayment()` - Retry failed payment
- `processPendingRetries()` - Batch processing
- `getDunningMetrics()` - Get statistics
- `cancelDunning()` - Cancel dunning

#### refunds.ts (761 lines)
**Purpose:** Refund processing
**Key Functions:**
- `createRefund()` - Create refund request
- `processRefund()` - Process refund
- `approveRefund()` - Approve refund
- `rejectRefund()` - Reject refund
- `cancelRefund()` - Cancel refund
- `getRefundStatus()` - Check status
- `syncRefundToAccounting()` - Sync to accounting
- `getCustomerRefunds()` - Get history
- `getPendingRefunds()` - Get pending
- `getRefundStatistics()` - Get metrics

#### index.ts (67 lines)
**Purpose:** Central export point
**Exports:** All functions from all modules

## API Layer (/src/app/api/)

### Payment Endpoints

#### /api/payments/create-intent/route.ts (60 lines)
**Method:** POST
**Purpose:** Create Stripe Payment Intent
**Request:**
```typescript
{
  customer_id: string;
  amount: number;
  currency?: string;
  payment_method_id?: string;
  invoice_id?: string;
}
```
**Response:**
```typescript
{
  success: boolean;
  client_secret: string;
  payment_intent_id: string;
  transaction_id: string;
}
```

#### /api/payments/confirm/route.ts (44 lines)
**Method:** POST
**Purpose:** Confirm payment intent
**Request:**
```typescript
{
  payment_intent_id: string;
  payment_method_id?: string;
}
```

#### /api/payments/methods/route.ts (126 lines)
**Methods:** POST, GET, DELETE
**Purpose:** Manage payment methods
**POST:** Save payment method
**GET:** List customer payment methods
**DELETE:** Delete payment method

### Subscription Endpoints

#### /api/payments/recurring/subscribe/route.ts (73 lines)
**Method:** POST
**Purpose:** Create subscription
**Request:**
```typescript
{
  customer_id: string;
  payment_method_id?: string;
  name: string;
  frequency: 'monthly' | 'quarterly' | 'annual';
  amount: number;
  start_date: string;
  trial_days?: number;
}
```

#### /api/payments/recurring/cancel/route.ts (46 lines)
**Method:** POST
**Purpose:** Cancel subscription
**Request:**
```typescript
{
  schedule_id: string;
  cancel_at_period_end?: boolean;
  reason?: string;
}
```

### Payment Plan Endpoints

#### /api/payments/plans/create/route.ts (79 lines)
**Method:** POST
**Purpose:** Create payment plan
**Request:**
```typescript
{
  customer_id: string;
  name: string;
  total_amount: number;
  number_of_installments: number;
  frequency: 'weekly' | 'biweekly' | 'monthly';
  interest_rate?: number;
  down_payment?: number;
}
```

#### /api/payments/plans/payoff/route.ts (79 lines)
**Methods:** GET, POST
**Purpose:** Early payoff
**GET:** Calculate payoff amount
**POST:** Process early payoff

### Refund Endpoints

#### /api/payments/refund/route.ts (145 lines)
**Methods:** POST, PUT
**Purpose:** Refund management
**POST:** Create refund
```typescript
{
  payment_transaction_id: string;
  customer_id: string;
  amount?: number;
  reason: 'duplicate' | 'fraudulent' | 'requested_by_customer' | 'service_not_provided' | 'other';
}
```
**PUT:** Approve or reject refund
```typescript
{
  refund_id: string;
  action: 'approve' | 'reject';
  user_id: string;
  notes?: string;
  reason?: string;
}
```

### Webhook Endpoint

#### /api/webhooks/stripe/route.ts (256 lines)
**Method:** POST
**Purpose:** Handle Stripe webhooks
**Features:**
- Signature verification
- Event handling for 12+ event types
- Custom business logic
- Error handling
- Status synchronization

**Handled Events:**
- payment_intent.succeeded
- payment_intent.payment_failed
- payment_intent.requires_action
- customer.subscription.created
- customer.subscription.updated
- customer.subscription.deleted
- invoice.payment_succeeded
- invoice.payment_failed
- charge.refunded
- charge.dispute.created
- payment_method.attached
- payment_method.detached

## Documentation

### README.md (363 lines)
**Location:** /src/lib/payments/README.md
**Sections:**
- Feature overview
- Database schema
- API documentation
- Usage examples
- Security considerations
- Testing guide
- Configuration
- Scheduled jobs

### PAYMENT_SYSTEM_SUMMARY.md
**Location:** /PAYMENT_SYSTEM_SUMMARY.md
**Content:**
- Complete implementation summary
- File descriptions with line counts
- Feature list
- Statistics
- Deployment checklist
- Support information

### PAYMENT_QUICK_START.md
**Location:** /PAYMENT_QUICK_START.md
**Content:**
- Setup instructions
- Common use cases
- Code examples
- Testing guide
- Troubleshooting

### PAYMENT_FILES_INDEX.md (This file)
**Location:** /PAYMENT_FILES_INDEX.md
**Content:**
- Complete file listing
- Purpose of each file
- Key functions
- API documentation

## Summary Statistics

### By Category
- **Database:** 1 file, 979 lines
- **Libraries:** 6 files, 4,342 lines
- **Types:** 1 file, 663 lines
- **API Routes:** 8 files, 656 lines
- **Webhooks:** 1 file, 256 lines
- **Documentation:** 4 files, ~1,400 lines

### Total
- **Code Files:** 16
- **Documentation Files:** 4
- **Total Lines:** ~6,600
- **Total Characters:** ~240,000

## Import Paths Reference

```typescript
// Types
import { PaymentMethod, CreatePaymentIntentInput } from '@/lib/payments/types';

// All functions
import { createPaymentIntent, createSubscription } from '@/lib/payments';

// Specific modules
import { createPaymentIntent } from '@/lib/payments/stripe-integration';
import { createSubscription } from '@/lib/payments/recurring-billing';
import { createPaymentPlan } from '@/lib/payments/installment-plans';
import { initiateDunning } from '@/lib/payments/dunning';
import { createRefund } from '@/lib/payments/refunds';
```

## API Endpoints Reference

```typescript
// Payment Operations
POST   /api/payments/create-intent      // Create payment
POST   /api/payments/confirm            // Confirm payment
POST   /api/payments/methods            // Save payment method
GET    /api/payments/methods            // List payment methods
DELETE /api/payments/methods            // Delete payment method

// Subscription Operations
POST   /api/payments/recurring/subscribe    // Create subscription
POST   /api/payments/recurring/cancel       // Cancel subscription

// Payment Plan Operations
POST   /api/payments/plans/create       // Create payment plan
GET    /api/payments/plans/payoff       // Calculate payoff
POST   /api/payments/plans/payoff       // Process payoff

// Refund Operations
POST   /api/payments/refund             // Create refund
PUT    /api/payments/refund             // Approve/Reject refund

// Webhooks
POST   /api/webhooks/stripe             // Stripe webhook handler
```

## Database Tables Reference

```sql
-- Tables
payment_methods                 -- Customer payment methods
recurring_billing_schedules     -- Subscription schedules
payment_plans                   -- Installment plans
payment_installments            -- Individual installments
payment_transactions            -- All transactions
refunds                         -- Refund records
dunning_history                 -- Failed payment recovery

-- Helper Functions
calculate_next_billing_date()
calculate_payment_plan_schedule()
get_customer_payment_summary()
```

## Environment Variables Reference

```env
# Required
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Optional
DATABASE_URL=postgresql://...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

## Scheduled Jobs Reference

```typescript
// Daily at 2:00 AM
processRecurringBilling()

// Every 6 hours
processDunningRetries()

// Daily at 9:00 AM
sendRenewalReminders()
```
