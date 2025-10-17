# Access & Operations Guide

This quick reference collects the day-to-day credentials and the scripts you need to keep the portals running.

---

## Portal Logins

| Portal | Email | Password | Notes |
| ------ | ----- | -------- | ----- |
| Employee Admin | `admin@2seasons.com` | `Seasons!2025` | Full employee permissions (calendar, finances, user management, etc.) |
| Customer Portal (admin account) | `admin@2seasons.com` | `Seasons!2025` | Mirrored customer-record for testing invoices, bookings, and portal flows |

> **Tip:** The employee and customer records intentionally share the same email/password so single password rotations keep both portals accessible.

---

## Resetting the Admin Account

Run this reset any time the admin record is deleted or the password gets out of sync:

```bash
npm install            # if dependencies are not yet installed
npx tsx scripts/reset-admin-account.ts
```

What the script does:
1. Removes any existing `admin@2seasons.com` employee/customer rows.
2. Recreates the employee with full admin permissions.
3. Recreates the customer portal record with the same credentials.

After running the script you can log into:
- Employee portal → `/login?portal=employee`
- Customer portal → `/login?portal=customer`

---

## Creating Additional Customer Logins

1. Visit `/customer/register` and create a new account (email verification is optional in development).
2. Alternatively, invite a customer from the employee portal (Customers → “Send Portal Invite”).
3. Use “Forgot password?” from `/login?portal=customer` if you ever need to reset the customer’s password.

---

## Starting the Stack (Local)

```bash
# Install and prepare
npm install
npx supabase start     # if you are running Supabase locally
npm run db:migrate     # or npm run db:setup for full seed

# Launch the app
npm run dev
```

The development server runs at <http://localhost:3000>.  
Use the credentials above to verify both portals after each reset or deployment.

---

**Last updated:** October 2025
