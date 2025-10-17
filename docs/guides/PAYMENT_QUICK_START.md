# Payment System - Quick Start Guide

## Setup

### 1. Environment Variables
```env
STRIPE_SECRET_KEY=sk_test_...  # Or sk_live_... for production
STRIPE_PUBLISHABLE_KEY=pk_test_...  # Or pk_live_... for production
STRIPE_WEBHOOK_SECRET=whsec_...
```

### 2. Run Database Migration
```bash
npm run db:migrate
```

### 3. Configure Stripe Webhook
In Stripe Dashboard:
1. Go to Developers → Webhooks
2. Add endpoint: `https://yourdomain.com/api/webhooks/stripe`
3. Select events to listen for
4. Copy webhook signing secret to `STRIPE_WEBHOOK_SECRET`

## Common Use Cases

### Accept a One-Time Payment

```typescript
// Step 1: Create Payment Intent (Backend)
const response = await fetch('/api/payments/create-intent', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    customer_id: 'cust_123',
    amount: 150.00,
    invoice_id: 'inv_456'
  })
});

const { client_secret } = await response.json();

// Step 2: Collect payment on frontend with Stripe Elements
// Use client_secret with Stripe.js confirmPayment()
```

### Save a Payment Method

```typescript
// Step 1: Collect payment method with Stripe Elements (Frontend)
const { setupIntent } = await stripe.confirmSetup({
  elements,
  redirect: 'if_required'
});

// Step 2: Save to database (Backend)
await fetch('/api/payments/methods', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    customer_id: 'cust_123',
    stripe_payment_method_id: setupIntent.payment_method,
    billing_name: 'John Doe',
    billing_email: 'john@example.com',
    is_default: true
  })
});
```

### Create a Monthly Subscription

```typescript
await fetch('/api/payments/recurring/subscribe', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    customer_id: 'cust_123',
    payment_method_id: 'pm_456',
    name: 'Monthly Maintenance Plan',
    frequency: 'monthly',
    amount: 99.99,
    start_date: '2024-01-01',
    trial_days: 14  // Optional 14-day trial
  })
});
```

### Create a Payment Plan

```typescript
await fetch('/api/payments/plans/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    customer_id: 'cust_123',
    invoice_id: 'inv_456',
    name: 'HVAC System Installation',
    total_amount: 5000.00,
    down_payment: 1000.00,
    number_of_installments: 12,
    frequency: 'monthly',
    interest_rate: 5.0,
    start_date: '2024-01-01'
  })
});
```

### Process a Refund

```typescript
// Small refunds (< $100) process automatically
await fetch('/api/payments/refund', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    payment_transaction_id: 'txn_123',
    customer_id: 'cust_456',
    amount: 50.00,  // Partial refund (omit for full refund)
    reason: 'requested_by_customer',
    reason_details: 'Service partially completed'
  })
});

// Large refunds require approval
await fetch('/api/payments/refund', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    refund_id: 'ref_789',
    action: 'approve',
    user_id: 'emp_123',
    notes: 'Approved by manager'
  })
});
```

## Library Usage

### Direct Library Import

```typescript
import {
  createPaymentIntent,
  createSubscription,
  createPaymentPlan,
  createRefund
} from '@/lib/payments';

// Use functions directly in server components or API routes
const result = await createPaymentIntent({
  customer_id: 'cust_123',
  amount: 150.00
});
```

## Scheduled Jobs

### Setup Cron Jobs

```typescript
// cron-jobs/process-payments.ts
import { processBillingCycle, processPendingRetries } from '@/lib/payments';

// Run daily at 2 AM - Process recurring billing
export async function processRecurringBilling() {
  const { data: schedules } = await supabase
    .from('recurring_billing_schedules')
    .select('id')
    .eq('status', 'active')
    .lte('next_billing_date', new Date().toISOString().split('T')[0]);

  for (const schedule of schedules || []) {
    await processBillingCycle(schedule.id);
  }
}

// Run every 6 hours - Process dunning retries
export async function processDunningRetries() {
  const result = await processPendingRetries();
  console.log(`Processed: ${result.processed}, Successful: ${result.successful}`);
}
```

## Testing

### Test Mode
Always test in Stripe test mode first:

```env
STRIPE_SECRET_KEY=sk_test_...
```

### Test Cards
```typescript
// Success
const card = '4242 4242 4242 4242';

// Requires 3D Secure
const card3DS = '4000 0025 0000 3155';

// Decline
const cardDecline = '4000 0000 0000 0002';

// Insufficient Funds
const cardInsufficient = '4000 0000 0000 9995';
```

### Webhook Testing
```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks to local
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Trigger test events
stripe trigger payment_intent.succeeded
```

## Error Handling

### Check for Errors
```typescript
const response = await fetch('/api/payments/create-intent', {
  method: 'POST',
  body: JSON.stringify(data)
});

const result = await response.json();

if (!result.success) {
  console.error('Payment error:', result.error);
  // Handle error in UI
}
```

### Common Errors
- `customer_not_found` - Invalid customer ID
- `invalid_payment_method` - Payment method expired or invalid
- `insufficient_funds` - Card declined due to insufficient funds
- `card_declined` - Generic card decline
- `authentication_required` - 3D Secure required

## Database Queries

### Get Customer Payment Summary
```typescript
const { data } = await supabase.rpc('get_customer_payment_summary', {
  customer_uuid: 'cust_123'
});

console.log(data.total_paid);
console.log(data.payment_success_rate);
```

### Get Payment Schedule
```typescript
const { data } = await supabase.rpc('calculate_payment_plan_schedule', {
  plan_id: 'plan_123'
});

// Returns amortization schedule with principal/interest breakdown
```

## Monitoring

### Key Metrics to Track
```sql
-- Payment success rate today
SELECT
  COUNT(*) FILTER (WHERE status = 'succeeded') * 100.0 / COUNT(*) as success_rate
FROM payment_transactions
WHERE DATE(created_at) = CURRENT_DATE;

-- Active subscriptions
SELECT COUNT(*) FROM recurring_billing_schedules WHERE status = 'active';

-- Pending refunds
SELECT COUNT(*) FROM refunds WHERE status = 'pending';

-- Dunning in progress
SELECT COUNT(*) FROM dunning_history WHERE status IN ('pending', 'in_progress');
```

## Security Best Practices

1. **Never log sensitive data**
   - No card numbers
   - No CVV codes
   - No raw Stripe keys

2. **Always verify webhooks**
   ```typescript
   const event = verifyWebhookSignature(body, signature);
   if (!event) {
     return res.status(400).json({ error: 'Invalid signature' });
   }
   ```

3. **Use idempotency keys**
   - Automatically handled by library
   - Prevents duplicate charges

4. **Validate amounts**
   ```typescript
   if (amount <= 0) {
     throw new Error('Invalid amount');
   }
   ```

## Troubleshooting

### Payment Failed
1. Check Stripe Dashboard for details
2. Review `payment_transactions` table
3. Check `failure_code` and `failure_message`
4. Verify payment method is valid

### Webhook Not Receiving Events
1. Verify webhook endpoint URL
2. Check webhook signing secret
3. Test with Stripe CLI
4. Review webhook logs in Stripe Dashboard

### Subscription Not Billing
1. Check `next_billing_date`
2. Verify `status = 'active'`
3. Ensure payment method is valid
4. Review scheduled job logs

### Refund Failed
1. Check if transaction is refundable
2. Verify refund amount doesn't exceed transaction amount
3. Check Stripe Dashboard for refund status
4. Review `refunds` table for error details

## Need Help?

1. Check `/src/lib/payments/README.md` for detailed documentation
2. Review Stripe Dashboard for transaction details
3. Check database tables for audit trail
4. Review webhook event history
5. Check application logs for errors

## Quick Reference

### Payment Flow
1. Create Payment Intent → Get client_secret
2. Collect payment on frontend → Confirm with Stripe
3. Webhook confirms success → Transaction updated
4. Customer receives receipt

### Subscription Flow
1. Save payment method
2. Create subscription → Stripe creates subscription
3. Auto-billing on schedule → Processed by cron job
4. Webhooks handle success/failure

### Payment Plan Flow
1. Create payment plan → Generates installments
2. Auto-charge on due dates → Processed by cron job
3. Track progress → Update balance
4. Early payoff available → Calculate and process

### Refund Flow
1. Create refund request
2. Approval (if required) → Manager approves
3. Process refund → Sent to Stripe
4. Customer receives refund → Receipt sent
