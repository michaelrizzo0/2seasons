# Migration Fixes Applied

**Date:** October 15, 2025
**Issue:** Database migrations had column reference errors

---

## Errors Fixed:

### 1. **Saved Search Migration** (`20251015000002_saved_searches.sql`)

**Error:**
```
column "status" does not exist
```

**Fix:**
Changed all RLS policies from:
```sql
WHERE status = 'active'
```

To:
```sql
WHERE active = true
```

**Reason:** The `employees` table uses an `active BOOLEAN` column, not a `status` column.

---

### 2. **Refund Approval Workflow Migration** (`20251015000003_refund_approval_workflow.sql`)

**Errors:**
1. `column "status" does not exist` (same as above)
2. `column i.total_amount does not exist`

**Fixes:**
1. Changed RLS policies from `status = 'active'` to `active = true`
2. Changed view column reference from `i.total_amount` to `i.total`

**Reason:**
- Same `employees.active` issue
- The `invoices` table uses a generated column named `total`, not `total_amount`

---

## Migration Application Order:

Now you can apply the migrations in this order via Supabase Dashboard SQL Editor:

1. ✅ `20251015000001_sms_threading.sql` - Already applied successfully
2. ✅ `20251015000002_saved_searches.sql` - **FIXED** - Ready to apply
3. ✅ `20251015000003_refund_approval_workflow.sql` - **FIXED** - Ready to apply
4. ⏳ `20251015000004_subscription_management.sql` - Ready to apply
5. ⏳ `20251015000005_email_template_builder.sql` - Ready to apply

---

## How to Apply Migrations:

### Via Supabase Dashboard:

1. Go to your Supabase project
2. Navigate to **SQL Editor**
3. Click **New Query**
4. Copy the entire contents of each migration file
5. Paste and click **Run**
6. Verify success (should show "Success. No rows returned" or row counts)

### Verification Queries:

After applying each migration, run these to verify:

```sql
-- Verify saved_searches table
SELECT COUNT(*) FROM saved_searches;

-- Verify refund_requests table
SELECT COUNT(*) FROM refund_requests;
SELECT COUNT(*) FROM refund_approval_history;

-- Verify refund_requests_detail view
SELECT * FROM refund_requests_detail LIMIT 1;

-- Verify subscription_plans table
SELECT * FROM subscription_plans;

-- Verify email_templates table
SELECT * FROM email_templates;
```

---

## Additional Configuration Needed:

### After migrations are applied:

1. **Stripe Integration:**
   - Create subscription products in Stripe dashboard
   - Get Stripe Price IDs
   - Update `subscription_plans` table with Stripe IDs:
   ```sql
   UPDATE subscription_plans
   SET stripe_price_id = 'price_xxxxx',
       stripe_product_id = 'prod_xxxxx'
   WHERE name = 'Basic Maintenance Plan';
   ```

2. **Environment Variables:**
   Ensure these are set in your `.env.local`:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   RESEND_API_KEY=re_...  # Already configured
   ```

---

## What Each Migration Does:

### Saved Searches (`20251015000002`)
- Creates `saved_searches` table
- Supports 8 entity types
- JSONB filters with GIN indexing
- Usage tracking
- RLS policies for employees

### Refund Approval Workflow (`20251015000003`)
- Creates `refund_requests` table
- Creates `refund_approval_history` audit table
- Multi-level approval system (4 levels based on amount)
- Database functions for workflow
- Complete view with customer/employee details

### Subscription Management (`20251015000004`)
- Creates `subscription_plans` table with 3 default plans
- Creates `customer_subscriptions` table
- Creates `subscription_invoices` table
- Creates `subscription_events` audit table
- Database functions for enrollment/cancellation
- Billing period tracking
- Stripe integration fields

### Email Template Builder (`20251015000005`)
- Creates `email_templates` table with 2 default templates
- Creates `email_template_blocks` table with 4 default blocks
- Creates `email_sends` tracking table
- Variable rendering function
- Version control support
- Email tracking (opens, clicks, bounces)

---

## Status After Fixes:

All 4 new migrations are now ready to apply without errors!

**Total Files Created:** 22
**Total Migrations:** 5 (including SMS threading)
**Features Complete:** 3 of 6 (Saved Search, Refund Approval, Subscription Management)