# How to Create admin@2seasons.com Employee Account in Supabase

## Option 1: Using Supabase Dashboard (Recommended)

### Step 1: Log into Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Select your project: `2seasons` (uugszilvvcrjtcwkpdqc)

### Step 2: Navigate to Table Editor
1. Click on **"Table Editor"** in the left sidebar
2. Select the **"employees"** table

### Step 3: Insert New Employee Record
Click **"Insert row"** and fill in these values:

**Required Fields:**
- `email`: `admin@2seasons.com`
- `first_name`: `Admin`
- `last_name`: `User`
- `position`: `Admin`
- `phone_number`: `555-0100` (or any valid phone)
- `hire_date`: `2025-10-14` (today's date)
- `hourly_rate`: `50.00`
- `active`: `true` ✓

**Leave these blank (will auto-generate):**
- `id` (auto-generated UUID)
- `created_at` (auto-generated timestamp)
- `updated_at` (auto-generated timestamp)

**Optional fields to leave blank for now:**
- `password_hash` (leave empty - will be set during first login setup)
- All other fields can remain `null`

Click **"Save"** to create the employee.

### Step 4: Create Employee Permissions
1. Still in Table Editor, select the **"employee_permissions"** table
2. Click **"Insert row"**
3. Fill in:
   - `employee_id`: (Copy the UUID from the employee you just created)
   - Set ALL permission fields to `admin`:
     - `calendar_access`: `admin`
     - `client_database_access`: `admin`
     - `equipment_database_access`: `admin`
     - `supplier_database_access`: `admin`
     - `employee_management_access`: `admin`
     - `financial_dashboard_access`: `admin`
     - `unpaid_balance_access`: `admin`
     - `service_areas_access`: `admin`
     - `audit_log_access`: `admin`

Click **"Save"**.

### Step 5: Set Password (Two Options)

#### Option A: Generate Password Reset Link
1. Go to your application at http://localhost:3000/employee/forgot-password
2. Enter `admin@2seasons.com`
3. Check your email for the password reset link
4. Click the link and set a new password

#### Option B: Set Password Hash Directly (Advanced)
1. Generate a bcrypt hash for your desired password:
   ```bash
   # In your terminal:
   node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('your_password_here', 12, (err, hash) => console.log(hash));"
   ```
2. Copy the hash output
3. In Supabase Table Editor, edit the employee row
4. Paste the hash into the `password_hash` field
5. Save

---

## Option 2: Using SQL Editor

### Navigate to SQL Editor
1. In Supabase Dashboard, click **"SQL Editor"** in the left sidebar
2. Click **"New query"**

### Run This SQL:

```sql
-- Step 1: Create the employee
INSERT INTO employees (
  email,
  first_name,
  last_name,
  position,
  phone_number,
  hire_date,
  hourly_rate,
  active
) VALUES (
  'admin@2seasons.com',
  'Admin',
  'User',
  'Admin',
  '555-0100',
  CURRENT_DATE,
  50.00,
  true
) RETURNING id;

-- Step 2: Copy the returned ID and use it below
-- Replace 'YOUR_EMPLOYEE_ID_HERE' with the actual UUID from above

INSERT INTO employee_permissions (
  employee_id,
  calendar_access,
  client_database_access,
  equipment_database_access,
  supplier_database_access,
  employee_management_access,
  financial_dashboard_access,
  unpaid_balance_access,
  service_areas_access,
  audit_log_access
) VALUES (
  'YOUR_EMPLOYEE_ID_HERE',  -- Replace this with the ID from step 1
  'admin',
  'admin',
  'admin',
  'admin',
  'admin',
  'admin',
  'admin',
  'admin',
  'admin'
);
```

### Set Password
After creating the account, use **Option A** (forgot password) from above to set the password.

---

## Option 3: Temporarily Disable RLS (Not Recommended)

If you need to use the seed script, you can temporarily disable RLS:

```sql
-- Disable RLS
ALTER TABLE employees DISABLE ROW LEVEL SECURITY;
ALTER TABLE employee_permissions DISABLE ROW LEVEL SECURITY;

-- Run your seed script here
-- Then immediately re-enable:

ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_permissions ENABLE ROW LEVEL SECURITY;
```

**⚠️ WARNING:** Only do this in development, and re-enable immediately after!

---

## Verification

After creating the account, verify it works:

1. Go to http://localhost:3000/login?portal=employee
2. Enter:
   - Email: `admin@2seasons.com`
   - Password: (the one you set)
3. Click "Sign In"

If the password isn't set, you'll get an error: "Account not activated. Please check your email for setup instructions."

In that case, use the forgot password flow to set it up.

---

## Troubleshooting

### "Permission denied for table employees"
- You're using RLS-protected tables
- Use the Supabase Dashboard (Option 1) instead of direct SQL

### "Account not activated"
- The `password_hash` field is empty
- Use the forgot password flow or set the hash directly

### "Invalid email or password"
- Check that the email is exactly `admin@2seasons.com` (lowercase)
- Verify the password hash was set correctly
- Check that `active` is set to `true`

### Need to Reset Password
1. Delete the password_hash value in the employees table
2. Use the forgot password flow again

---

## Quick Reference

**Supabase Project URL:** https://uugszilvvcrjtcwkpdqc.supabase.co
**Dashboard:** https://supabase.com/dashboard/project/uugszilvvcrjtcwkpdqc

**Login Page:** http://localhost:3000/login?portal=employee
**Forgot Password:** http://localhost:3000/employee/forgot-password

**Test Credentials:**
- Email: admin@2seasons.com
- Password: (set during account creation)
