# 2Seasons HVAC - Payment System

Complete payment processing system with Stripe integration, recurring billing, payment plans, refunds, and dunning management.

## Features

### 1. Stripe Payment Integration
- **Payment Intent Creation**: Create secure payment intents with 3D Secure support
- **Payment Method Storage**: Tokenized payment method storage for PCI compliance
- **ACH Direct Debit**: Bank account payment support with verification
- **Webhook Handling**: Secure webhook signature verification and event processing

### 2. Recurring Billing
- **Flexible Schedules**: Weekly, biweekly, monthly, quarterly, semi-annual, and annual billing
- **Trial Periods**: Support for trial periods before first charge
- **Proration**: Automatic proration for mid-cycle changes
- **Subscription Management**: Pause, resume, and cancel subscriptions
- **Auto-Billing**: Automatic billing on schedule with retry logic

### 3. Payment Plans (Installments)
- **Flexible Terms**: Split large invoices into installments
- **Interest Calculations**: Simple interest with configurable rates
- **Early Payoff**: Calculate and process early payoffs with discounts
- **Late Fees**: Automatic late fee application with grace periods
- **Auto-Charge**: Automatic installment charging on due dates

### 4. Dunning Management
- **Automatic Retries**: 3 retry attempts over 7 days with exponential backoff
- **Customer Notifications**: Email/SMS notifications for failed payments
- **Account Suspension**: Automatic suspension after max attempts
- **Recovery Tracking**: Comprehensive metrics and recovery workflows
- **Payment Method Updates**: Support for updating payment method during dunning

### 5. Refund Processing
- **Full & Partial Refunds**: Support for complete or partial refunds
- **Approval Workflow**: Multi-level approval for refunds over threshold
- **Multiple Destinations**: Refund to original payment method or account credit
- **Receipt Generation**: Automatic refund receipt generation
- **Accounting Integration**: Hooks for accounting system sync

## Database Schema

### Tables Created
- `payment_methods` - Customer payment methods (cards, ACH)
- `recurring_billing_schedules` - Subscription billing schedules
- `payment_plans` - Installment payment plans
- `payment_installments` - Individual installment records
- `payment_transactions` - All payment attempts and completions
- `refunds` - Refund requests and processing
- `dunning_history` - Failed payment recovery attempts

## API Endpoints

### Payment Intent
```typescript
POST /api/payments/create-intent
{
  customer_id: string;
  amount: number;
  currency?: string;
  payment_method_id?: string;
  invoice_id?: string;
}
```

### Confirm Payment
```typescript
POST /api/payments/confirm
{
  payment_intent_id: string;
  payment_method_id?: string;
}
```

### Save Payment Method
```typescript
POST /api/payments/methods
{
  customer_id: string;
  stripe_payment_method_id: string;
  billing_name: string;
  billing_email: string;
  billing_address?: {...};
}
```

### Create Subscription
```typescript
POST /api/payments/recurring/subscribe
{
  customer_id: string;
  payment_method_id?: string;
  name: string;
  frequency: 'monthly' | 'quarterly' | 'annual';
  amount: number;
  start_date: string;
}
```

### Create Payment Plan
```typescript
POST /api/payments/plans/create
{
  customer_id: string;
  invoice_id?: string;
  name: string;
  total_amount: number;
  number_of_installments: number;
  frequency: 'weekly' | 'biweekly' | 'monthly';
  interest_rate?: number;
}
```

### Process Refund
```typescript
POST /api/payments/refund
{
  payment_transaction_id: string;
  customer_id: string;
  amount?: number; // Optional for partial
  reason: 'duplicate' | 'fraudulent' | 'requested_by_customer' | 'service_not_provided' | 'other';
}
```

### Stripe Webhook
```typescript
POST /api/webhooks/stripe
// Headers: stripe-signature
// Body: Raw Stripe event payload
```

## Usage Examples

### Create a Payment Intent
```typescript
import { createPaymentIntent } from '@/lib/payments';

const result = await createPaymentIntent({
  customer_id: 'cust_123',
  amount: 150.00,
  currency: 'usd',
  invoice_id: 'inv_456',
  metadata: {
    service_type: 'hvac_repair'
  }
});

if (result.success) {
  console.log('Client Secret:', result.client_secret);
}
```

### Create a Subscription
```typescript
import { createSubscription } from '@/lib/payments';

const result = await createSubscription({
  customer_id: 'cust_123',
  payment_method_id: 'pm_456',
  name: 'Monthly Maintenance Plan',
  frequency: 'monthly',
  amount: 99.99,
  start_date: '2024-01-01',
  trial_days: 14
});

if (result.success) {
  console.log('Subscription ID:', result.subscription?.id);
}
```

### Create a Payment Plan
```typescript
import { createPaymentPlan } from '@/lib/payments';

const result = await createPaymentPlan({
  customer_id: 'cust_123',
  invoice_id: 'inv_456',
  name: 'HVAC System Replacement',
  total_amount: 5000.00,
  down_payment: 1000.00,
  number_of_installments: 12,
  frequency: 'monthly',
  interest_rate: 5.0,
  start_date: '2024-01-01'
});

if (result.success) {
  console.log('Payment Plan:', result.payment_plan);
  console.log('Installments:', result.installments);
}
```

### Process a Refund
```typescript
import { createRefund } from '@/lib/payments';

const result = await createRefund({
  payment_transaction_id: 'txn_123',
  customer_id: 'cust_456',
  amount: 50.00, // Partial refund
  reason: 'requested_by_customer',
  reason_details: 'Service partially completed'
});

if (result.success) {
  console.log('Refund Status:', result.refund?.status);
}
```

### Handle Failed Payment (Dunning)
```typescript
import { initiateDunning, retryPayment } from '@/lib/payments';

// Initiate dunning after payment failure
const dunning = await initiateDunning('txn_123');

// Later, retry the payment
const retry = await retryPayment(dunning.dunning_id!);

if (retry.success) {
  console.log('Payment recovered!');
}
```

## Security Considerations

### PCI Compliance
- Never store raw card numbers or CVV codes
- All payment methods are tokenized via Stripe
- Use Stripe Elements for card collection on frontend
- Payment method details stored are display-only (last4, brand, etc.)

### Webhook Security
- Always verify webhook signatures
- Use raw body for signature verification
- Implement idempotency for webhook handlers
- Log all webhook events for audit trail

### Idempotency
- All payment operations use idempotency keys
- Format: `{operation}_{id}_{timestamp}_{random}`
- Prevents duplicate charges on retry
- Stored in transaction records

### Data Protection
- Sensitive fields encrypted at rest
- Row Level Security (RLS) enabled on all tables
- Audit logging for all payment operations
- Access controlled by user roles

## Error Handling

All payment operations return consistent error responses:

```typescript
{
  success: false,
  error: string // Human-readable error message
}
```

Common error types:
- `invalid_input` - Missing or invalid parameters
- `customer_not_found` - Customer does not exist
- `payment_method_error` - Payment method invalid or expired
- `insufficient_funds` - Payment declined due to insufficient funds
- `card_declined` - Card declined by issuer
- `authentication_error` - 3D Secure authentication failed

## Testing

### Test Mode
Set environment variables:
```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_test_...
```

### Test Cards
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`
- 3D Secure: `4000 0025 0000 3155`
- Insufficient Funds: `4000 0000 0000 9995`

### Webhook Testing
Use Stripe CLI:
```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
stripe trigger payment_intent.succeeded
```

## Monitoring & Metrics

### Key Metrics
- Payment success rate
- Average transaction amount
- Refund rate and amount
- Dunning recovery rate
- Subscription churn rate
- Failed payment reasons

### Logging
All payment operations are logged with:
- Transaction IDs
- Customer IDs
- Amounts and currencies
- Timestamps
- Success/failure status
- Error details

## Scheduled Jobs

### Required Cron Jobs

1. **Process Recurring Billing** (Daily at 2 AM)
```typescript
import { processBillingCycle } from '@/lib/payments';
// Process all due billing cycles
```

2. **Process Dunning Retries** (Every 6 hours)
```typescript
import { processPendingRetries } from '@/lib/payments';
// Retry failed payments that are due
```

3. **Send Renewal Reminders** (Daily at 9 AM)
```typescript
import { sendRenewalReminder } from '@/lib/payments';
// Remind customers 3 days before billing
```

## Configuration

### Environment Variables
```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### Dunning Configuration
```typescript
const config = {
  max_attempts: 3,
  retry_intervals_hours: [24, 72, 168], // 1d, 3d, 7d
  suspend_account_after_attempts: 3,
  send_notifications: true
};
```

## Support

For issues or questions:
1. Check Stripe Dashboard for payment details
2. Review transaction logs in `payment_transactions` table
3. Check webhook event history
4. Review error logs in application monitoring

## License

Copyright 2024 2Seasons HVAC. All rights reserved.
