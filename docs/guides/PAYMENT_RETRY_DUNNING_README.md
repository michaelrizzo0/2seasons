# Payment Retry & Dunning System

Complete implementation of automatic payment retry and customer dunning management for 2Seasons HVAC.

## Overview

The Payment Retry & Dunning system automatically handles failed payments by:
- Scheduling intelligent retry attempts with exponential backoff
- Sending progressive dunning notifications (email + SMS)
- Escalating through 4 dunning levels
- Suspending service after max retry attempts
- Tracking comprehensive recovery metrics

## Database Schema

### Migration File
**Location:** `/Users/mrizzo/Desktop/2seasons/supabase/migrations/20251013092040_payment_retry_dunning.sql`

### Tables Created

1. **payment_retries** - Tracks payment retry attempts
   - Retry scheduling with exponential backoff
   - Failure tracking and reason codes
   - Customer notification status
   - Retry strategy configuration

2. **dunning_emails** - Logs all dunning emails sent
   - Email delivery tracking
   - Engagement metrics (opens, clicks)
   - Provider integration (Resend)

3. **subscriptions** - Maintenance plan subscriptions
   - Recurring billing management
   - Service status tracking
   - Cancellation handling

### Database Functions

- `schedule_next_payment_retry()` - Calculates next retry time
- `get_customer_subscription_benefits()` - Returns subscription benefits
- `get_customer_dunning_stats()` - Returns dunning statistics

## Core Library

**File:** `/Users/mrizzo/Desktop/2seasons/src/lib/payment-dunning.ts`

### Key Functions

#### `schedulePaymentRetry(transactionId, config?)`
Schedules automatic retry for failed payment.

```typescript
const result = await schedulePaymentRetry(transactionId, {
  max_attempts: 3,
  retry_strategy: 'exponential_backoff',
  retry_intervals_hours: [24, 72, 168], // 1d, 3d, 7d
  send_email_notifications: true,
  send_sms_notifications: true,
  late_fee_per_attempt: 10.0,
});
```

#### `retryPayment(retryId, paymentMethodId?)`
Attempts to charge payment method again.

```typescript
const result = await retryPayment(retryId);
// Returns: { success, transaction_id?, error? }
```

#### `sendDunningEmail(retryId, level)`
Sends dunning email notification (Level 1-4).

```typescript
await sendDunningEmail(retryId, 1); // Friendly reminder
await sendDunningEmail(retryId, 2); // Warning
await sendDunningEmail(retryId, 3); // Final notice
await sendDunningEmail(retryId, 4); // Service suspended
```

#### `sendDunningSMS(retryId, level)`
Sends dunning SMS notification.

```typescript
await sendDunningSMS(retryId, 2); // Warning SMS
```

#### `escalateDunning(retryId)`
Escalates to next dunning level and sends notifications.

```typescript
await escalateDunning(retryId);
```

#### `suspendService(customerId, retryId, reason)`
Suspends customer service after max retries failed.

```typescript
await suspendService(customerId, retryId, 'Max payment attempts exceeded');
```

#### `calculateLateFees(attemptNumber, feePerAttempt)`
Calculates late fees based on retry attempts.

```typescript
const lateFees = calculateLateFees(3, 10.0); // $20 (attempts 2 & 3)
```

## API Endpoints

### 1. Manual Retry
**POST** `/api/payments/retry`

Manually trigger payment retry (employee only).

```json
{
  "retry_id": "uuid",
  "payment_method_id": "uuid" // optional
}
```

### 2. Schedule Automatic Retries
**POST** `/api/payments/retry/schedule`

Schedule automatic retries for failed payment.

```json
{
  "transaction_id": "uuid",
  "config": {
    "max_attempts": 3,
    "retry_strategy": "exponential_backoff"
  }
}
```

### 3. Get Dunning Status
**GET** `/api/payments/dunning/status?customer_id=uuid`

Retrieve customer's dunning status and history.

**Response:**
```json
{
  "active_retries": [...],
  "history": [...],
  "statistics": {
    "total_failed_payments": 5,
    "total_recovered_payments": 4,
    "recovery_rate": 80.0
  },
  "suspended_services": [...],
  "has_suspended_service": false
}
```

### 4. Pause Dunning
**POST** `/api/payments/dunning/pause`

Pause dunning for customer (employee only).

```json
{
  "customer_id": "uuid", // or retry_id
  "reason": "Customer contacted support"
}
```

### 5. Resume Dunning
**POST** `/api/payments/dunning/resume`

Resume dunning for customer (employee only).

```json
{
  "customer_id": "uuid", // or retry_id
  "hours_until_retry": 24
}
```

## Cron Job

**File:** `/Users/mrizzo/Desktop/2seasons/src/app/api/cron/process-payment-retries/route.ts`

### Configuration

**Vercel Cron:** Runs hourly
```json
{
  "path": "/api/cron/process-payment-retries",
  "schedule": "0 * * * *"
}
```

### What It Does

1. Fetches all payment retries due for processing
2. Attempts to charge each payment method
3. Sends dunning notifications based on level
4. Updates retry status and schedules next attempt
5. Suspends service after max attempts
6. Logs comprehensive metrics

### Security

Set `CRON_SECRET` environment variable and include in Authorization header:
```
Authorization: Bearer {CRON_SECRET}
```

## UI Components

### 1. PaymentRetryPanel
**File:** `/Users/mrizzo/Desktop/2seasons/src/components/payments/PaymentRetryPanel.tsx`

Displays retry history and schedule.

```tsx
<PaymentRetryPanel
  customerId="uuid"
  isEmployee={true}
  onRetrySuccess={() => console.log('Retry successful')}
/>
```

**Features:**
- Shows active retry attempts
- Displays retry schedule with countdown
- Progress bar for retry attempts
- Manual retry button (employee only)
- Failure reason display

### 2. DunningStatusBadge
**File:** `/Users/mrizzo/Desktop/2seasons/src/components/payments/DunningStatusBadge.tsx`

Visual indicator of dunning status.

```tsx
<DunningStatusBadge level={2} showDescription={true} />
```

**Levels:**
- **Level 1:** 💳 Friendly Reminder (Blue)
- **Level 2:** ⚠️ Warning (Yellow)
- **Level 3:** 🚨 Final Notice (Orange)
- **Level 4:** 🚫 Service Suspended (Red)

### 3. ManualRetryButton
**File:** `/Users/mrizzo/Desktop/2seasons/src/components/payments/ManualRetryButton.tsx`

Trigger manual payment retry.

```tsx
<ManualRetryButton
  retryId="uuid"
  onSuccess={() => alert('Success!')}
  onError={(error) => alert(error)}
  variant="primary"
  size="md"
/>
```

## Retry Strategy

### Exponential Backoff (Default)

| Attempt | Wait Time | Dunning Level | Notifications |
|---------|-----------|---------------|---------------|
| 1       | 1 day     | Level 1       | Email         |
| 2       | 3 days    | Level 2       | Email + SMS   |
| 3       | 7 days    | Level 3       | Email + SMS   |
| Failed  | -         | Level 4       | Suspension    |

### Total Timeline: 11 days from initial failure to suspension

## Dunning Levels

### Level 1: Friendly Reminder
**Sent:** Immediately after payment failure
**Message:** "We attempted to process your payment but it was unsuccessful."
**Action:** Update payment method
**Tone:** Helpful and understanding

### Level 2: Warning
**Sent:** After 2nd failed attempt (3 days later)
**Message:** "This is our second attempt. Service may be suspended."
**Action:** Update payment method immediately
**Tone:** Urgent but professional
**Channels:** Email + SMS

### Level 3: Final Notice
**Sent:** After 3rd failed attempt (7 days later)
**Message:** "FINAL NOTICE: Service will be suspended in 48 hours."
**Action:** Update payment or contact support
**Tone:** Very urgent
**Channels:** Email + SMS

### Level 4: Service Suspended
**Sent:** After max attempts exceeded
**Message:** "Your service has been suspended due to non-payment."
**Action:** Pay outstanding balance + contact support
**Status:** All subscriptions moved to `past_due`

## Email Templates

### Template Structure

All emails include:
- Customer name personalization
- Amount owed
- Failure reason (user-friendly)
- Invoice number (if applicable)
- Link to update payment method
- Link to pay manually
- Late fees (if applicable)
- Contact information
- Company branding

### Example: Level 1 Email

**Subject:** Payment Failed - Please Update Your Payment Method

**Body:**
```
Hi [Customer Name],

We attempted to process your payment of $[amount], but it was unsuccessful.

Reason: [Human-readable failure reason]
Invoice: [invoice_number]

We'll automatically retry your payment in 1 day. To avoid any service
interruption, please update your payment method:

[Update Payment Method Button]

Or pay manually now: [Pay Now Link]

If you have questions, contact us at [phone] or [email].

Thank you,
2Seasons Heating & Cooling
```

## SMS Templates

### Level 1
```
Hi [Name], your payment of $[amount] failed. We'll retry in 1 day.
Update payment method: [url] - 2Seasons
```

### Level 2
```
WARNING: [Name], 2nd payment attempt of $[amount] failed. Service may
be suspended. Update payment now: [url] - 2Seasons
```

### Level 3
```
FINAL NOTICE: [Name], service will be SUSPENDED in 48hrs if $[amount]
is not paid. Update payment immediately: [url] - 2Seasons
```

### Level 4
```
SERVICE SUSPENDED: [Name], your service is suspended due to non-payment.
Pay $[amount] to restore. Call [phone] - 2Seasons
```

## Late Fees

**Default:** $10 per failed attempt (configurable)

**Calculation:**
- Attempt 1: No fee
- Attempt 2: $10 late fee
- Attempt 3: $20 total late fees ($10 + $10)

**Implementation:**
```typescript
const lateFees = calculateLateFees(attemptNumber, 10.0);
const totalAmount = originalAmount + lateFees;
```

## Testing

### Test Manual Retry
```bash
curl -X POST http://localhost:3000/api/payments/retry \
  -H "Content-Type: application/json" \
  -d '{"retry_id": "uuid"}'
```

### Test Schedule Retry
```bash
curl -X POST http://localhost:3000/api/payments/retry/schedule \
  -H "Content-Type: application/json" \
  -d '{"transaction_id": "uuid"}'
```

### Test Cron Job
```bash
curl -X GET http://localhost:3000/api/cron/process-payment-retries \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

### Test Dunning Status
```bash
curl http://localhost:3000/api/payments/dunning/status?customer_id=uuid
```

## Environment Variables

Required environment variables:

```env
# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email (Resend)
RESEND_API_KEY=re_...
FROM_EMAIL=noreply@2seasons.com
FROM_NAME=2Seasons Heating & Cooling

# SMS (Twilio)
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=+1234567890

# Cron Security
CRON_SECRET=your-secret-key

# Application
NEXT_PUBLIC_BASE_URL=https://yourdomain.com
```

## Monitoring

### Key Metrics to Track

1. **Recovery Rate:** % of failed payments that are recovered
2. **Average Recovery Time:** Hours from failure to recovery
3. **Abandonment Rate:** % of payments abandoned after max attempts
4. **Notification Engagement:** Email open/click rates
5. **Service Suspensions:** Number of customers suspended

### Database Queries

**Get Recovery Rate:**
```sql
SELECT * FROM get_customer_dunning_stats('customer-uuid');
```

**Get Active Retries:**
```sql
SELECT * FROM payment_retries
WHERE status IN ('pending', 'retrying')
ORDER BY next_retry_at;
```

**Get Dunning Statistics:**
```sql
SELECT
  COUNT(*) as total_retries,
  COUNT(*) FILTER (WHERE status = 'succeeded') as recovered,
  COUNT(*) FILTER (WHERE status = 'abandoned') as abandoned,
  AVG(attempt_number) as avg_attempts
FROM payment_retries;
```

## Integration with Existing Systems

### Stripe Webhooks
Handle `payment_intent.payment_failed` webhook:

```typescript
if (event.type === 'payment_intent.payment_failed') {
  const paymentIntent = event.data.object;

  // Get transaction
  const transaction = await getTransaction(paymentIntent.id);

  // Schedule retry
  await schedulePaymentRetry(transaction.id);
}
```

### Customer Portal
Add to customer dashboard:

```tsx
<PaymentRetryPanel customerId={customer.id} />
<DunningStatusBadge level={customer.dunningLevel} />
```

### Employee Dashboard
Add to customer profile:

```tsx
<PaymentRetryPanel
  customerId={customer.id}
  isEmployee={true}
/>
<ManualRetryButton retryId={retry.id} />
```

## Best Practices

1. **Always notify customers** before suspending service
2. **Provide clear instructions** on how to resolve issues
3. **Make it easy to update** payment methods
4. **Track engagement metrics** to optimize messaging
5. **Offer support options** in all communications
6. **Be compliant** with payment card industry (PCI) standards
7. **Test thoroughly** in staging before production
8. **Monitor cron job** for failures and performance
9. **Review metrics regularly** to optimize recovery rates
10. **Update templates** based on customer feedback

## Troubleshooting

### Retries Not Processing
1. Check cron job is configured in `vercel.json`
2. Verify `CRON_SECRET` is set and matches
3. Check logs in Vercel dashboard
4. Verify `next_retry_at` is set correctly

### Emails Not Sending
1. Verify `RESEND_API_KEY` is set
2. Check email service status
3. Review email logs in Resend dashboard
4. Verify email templates render correctly

### SMS Not Sending
1. Verify Twilio credentials are set
2. Check phone number format (E.164)
3. Verify Twilio account has credits
4. Review SMS logs in Twilio dashboard

### Retries Failing
1. Check Stripe API connectivity
2. Verify payment method is valid
3. Review Stripe logs for decline reasons
4. Check customer has sufficient funds

## Support

For questions or issues with the Payment Retry & Dunning system:

1. Check this README
2. Review database schema and functions
3. Check application logs
4. Review Stripe/Resend/Twilio dashboards
5. Contact development team

## Version History

- **v1.0.0** (2025-10-13) - Initial implementation
  - Payment retry scheduling
  - Dunning level system
  - Email & SMS notifications
  - Cron job for automatic processing
  - UI components
  - Complete API endpoints

## License

Proprietary - 2Seasons HVAC
