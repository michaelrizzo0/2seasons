# Customer Portal - Backend Integration Roadmap

## 📋 Overview

This document provides a **comprehensive, component-by-component roadmap** for implementing the backend integration for the 2 Seasons HVAC Customer Portal.

**Current Status:**
- ✅ Frontend: 100% Complete (26 files, ~4,640 lines)
- ⏳ Backend: ~40% Complete (API structure in place, implementation needed)

**Timeline:** 6-8 weeks for full implementation
**Effort:** ~160-200 developer hours

---

## 🎯 Phase 1: Database Setup (Week 1)

### Estimated Time: 20-25 hours

### 1.1 Create New Tables

**File to create:** `/supabase/migrations/YYYYMMDD_customer_portal_tables.sql`

**Tables to create (9):**

```sql
-- 1. customer_accounts (Authentication and profile)
CREATE TABLE customer_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email_verified BOOLEAN DEFAULT FALSE,
  email_verification_token VARCHAR(255),
  email_verification_expires TIMESTAMP,
  reset_password_token VARCHAR(255),
  reset_password_expires TIMESTAMP,
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_customer_accounts_client_id ON customer_accounts(client_id);
CREATE INDEX idx_customer_accounts_email ON customer_accounts(email);
CREATE INDEX idx_customer_accounts_verification_token ON customer_accounts(email_verification_token);
CREATE INDEX idx_customer_accounts_reset_token ON customer_accounts(reset_password_token);

-- 2. service_requests (Service booking requests)
CREATE TABLE service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients(id),
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  priority VARCHAR(20) CHECK (priority IN ('low', 'medium', 'high', 'emergency')) NOT NULL,
  status VARCHAR(30) CHECK (status IN ('submitted', 'assigned', 'scheduled', 'in-progress', 'completed', 'cancelled')) DEFAULT 'submitted',
  category VARCHAR(30) CHECK (category IN ('heating', 'cooling', 'maintenance', 'repair', 'installation', 'emergency', 'other')),
  preferred_date DATE,
  preferred_time VARCHAR(20),
  assigned_to UUID REFERENCES employees(id),
  scheduled_appointment_id UUID REFERENCES appointments(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

CREATE INDEX idx_service_requests_customer_id ON service_requests(customer_id);
CREATE INDEX idx_service_requests_status ON service_requests(status);
CREATE INDEX idx_service_requests_assigned_to ON service_requests(assigned_to);
CREATE INDEX idx_service_requests_created_at ON service_requests(created_at DESC);

-- 3. service_request_messages (Communication thread)
CREATE TABLE service_request_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  sender_type VARCHAR(20) CHECK (sender_type IN ('customer', 'employee')) NOT NULL,
  sender_id UUID NOT NULL,
  sender_name VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_service_request_messages_request_id ON service_request_messages(request_id);
CREATE INDEX idx_service_request_messages_created_at ON service_request_messages(created_at);

-- 4. service_request_attachments (Photo uploads)
CREATE TABLE service_request_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL,
  file_type VARCHAR(100),
  file_size BIGINT,
  uploaded_by UUID NOT NULL REFERENCES customer_accounts(id),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_service_request_attachments_request_id ON service_request_attachments(request_id);

-- 5. customer_notifications (In-app notifications)
CREATE TABLE customer_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  type VARCHAR(30) CHECK (type IN ('appointment', 'invoice', 'payment', 'service_request', 'system', 'review_request')),
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  read_at TIMESTAMP
);

CREATE INDEX idx_customer_notifications_customer_id ON customer_notifications(customer_id);
CREATE INDEX idx_customer_notifications_read ON customer_notifications(read);
CREATE INDEX idx_customer_notifications_created_at ON customer_notifications(created_at DESC);

-- 6. notification_preferences (Email/SMS settings)
CREATE TABLE notification_preferences (
  customer_id UUID PRIMARY KEY REFERENCES customer_accounts(id) ON DELETE CASCADE,
  email_notifications BOOLEAN DEFAULT TRUE,
  sms_notifications BOOLEAN DEFAULT TRUE,
  appointment_reminders BOOLEAN DEFAULT TRUE,
  payment_reminders BOOLEAN DEFAULT TRUE,
  service_updates BOOLEAN DEFAULT TRUE,
  marketing_emails BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 7. customer_reviews (Service reviews)
CREATE TABLE customer_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  appointment_id UUID NOT NULL REFERENCES appointments(id),
  technician_id UUID REFERENCES employees(id),
  rating INTEGER CHECK (rating BETWEEN 1 AND 5) NOT NULL,
  title VARCHAR(255),
  comment TEXT,
  would_recommend BOOLEAN,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  published BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_customer_reviews_customer_id ON customer_reviews(customer_id);
CREATE INDEX idx_customer_reviews_appointment_id ON customer_reviews(appointment_id);
CREATE INDEX idx_customer_reviews_technician_id ON customer_reviews(technician_id);
CREATE INDEX idx_customer_reviews_published ON customer_reviews(published);

-- 8. payment_methods (Saved cards - Stripe tokens)
CREATE TABLE payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  stripe_payment_method_id VARCHAR(255) NOT NULL,
  type VARCHAR(20) CHECK (type IN ('card', 'bank_account')) NOT NULL,
  last_four VARCHAR(4),
  brand VARCHAR(50),
  exp_month INTEGER,
  exp_year INTEGER,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_payment_methods_customer_id ON payment_methods(customer_id);
CREATE INDEX idx_payment_methods_stripe_id ON payment_methods(stripe_payment_method_id);

-- 9. documents (File storage metadata)
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients(id),
  type VARCHAR(30) CHECK (type IN ('invoice', 'estimate', 'report', 'warranty', 'manual', 'photo', 'other')) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL,
  file_size BIGINT,
  mime_type VARCHAR(100),
  equipment_id UUID REFERENCES equipment(id),
  appointment_id UUID REFERENCES appointments(id),
  invoice_id UUID REFERENCES invoices(id),
  uploaded_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_documents_customer_id ON documents(customer_id);
CREATE INDEX idx_documents_type ON documents(type);
CREATE INDEX idx_documents_equipment_id ON documents(equipment_id);
CREATE INDEX idx_documents_appointment_id ON documents(appointment_id);
CREATE INDEX idx_documents_invoice_id ON documents(invoice_id);
```

### 1.2 Modify Existing Tables

```sql
-- Add customer_id to appointments
ALTER TABLE appointments ADD COLUMN customer_id UUID REFERENCES customer_accounts(id);
ALTER TABLE appointments ADD COLUMN service_request_id UUID REFERENCES service_requests(id);
CREATE INDEX idx_appointments_customer_id ON appointments(customer_id);
CREATE INDEX idx_appointments_service_request_id ON appointments(service_request_id);

-- Add customer_id to invoices
ALTER TABLE invoices ADD COLUMN customer_id UUID REFERENCES customer_accounts(id);
CREATE INDEX idx_invoices_customer_id ON invoices(customer_id);
```

### 1.3 Run Migrations

```bash
# Using Supabase CLI
npx supabase db push

# Or manually
psql -h your-supabase-host -U postgres -d postgres -f supabase/migrations/YYYYMMDD_customer_portal_tables.sql
```

### 1.4 Verify Tables

**Create verification script:** `/scripts/verify-customer-portal-db.ts`

```typescript
import { createClient } from '@supabase/supabase-js';

const tables = [
  'customer_accounts',
  'service_requests',
  'service_request_messages',
  'service_request_attachments',
  'customer_notifications',
  'notification_preferences',
  'customer_reviews',
  'payment_methods',
  'documents',
];

async function verifyTables() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  for (const table of tables) {
    const { data, error } = await supabase.from(table).select('*').limit(1);
    console.log(`Table ${table}:`, error ? '❌ ERROR' : '✅ EXISTS');
  }
}

verifyTables();
```

**Checklist:**
- [ ] All 9 tables created successfully
- [ ] All indexes created
- [ ] Foreign key constraints working
- [ ] Existing tables modified
- [ ] Verification script passes

---

## 🔐 Phase 2: Authentication System (Week 2)

### Estimated Time: 25-30 hours

### 2.1 Install Dependencies

```bash
npm install bcryptjs jsonwebtoken
npm install --save-dev @types/bcryptjs @types/jsonwebtoken
```

### 2.2 Create Authentication Library

**File to create:** `/src/lib/customer-auth.ts`

```typescript
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { createServerSupabaseClient } from '@/lib/supabase-server';

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_EXPIRES_IN = '30d'; // 30 days for customer sessions

export interface CustomerTokenPayload {
  customerId: string;
  email: string;
  clientId: string;
  iat: number;
  exp: number;
}

/**
 * Hash password with bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
}

/**
 * Verify password against hash
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate JWT token
 */
export function generateToken(payload: Omit<CustomerTokenPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

/**
 * Verify and decode JWT token
 */
export function verifyToken(token: string): CustomerTokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as CustomerTokenPayload;
  } catch (error) {
    return null;
  }
}

/**
 * Generate email verification token
 */
export function generateVerificationToken(): {
  token: string;
  expires: Date;
} {
  const token = uuidv4();
  const expires = new Date();
  expires.setHours(expires.getHours() + 24); // 24 hour expiry

  return { token, expires };
}

/**
 * Generate password reset token
 */
export function generateResetToken(): {
  token: string;
  expires: Date;
} {
  const token = uuidv4();
  const expires = new Date();
  expires.setHours(expires.getHours() + 1); // 1 hour expiry

  return { token, expires };
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
```

### 2.3 Create Authentication Middleware

**File to create:** `/src/middleware/customer-auth.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/customer-auth';

export async function customerAuthMiddleware(request: NextRequest) {
  // Get token from cookie
  const token = request.cookies.get('customer_token')?.value;

  if (!token) {
    return NextResponse.json(
      { success: false, error: 'Authentication required' },
      { status: 401 }
    );
  }

  // Verify token
  const payload = verifyToken(token);

  if (!payload) {
    return NextResponse.json(
      { success: false, error: 'Invalid or expired token' },
      { status: 401 }
    );
  }

  // Add customer info to request headers
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-customer-id', payload.customerId);
  requestHeaders.set('x-customer-email', payload.email);
  requestHeaders.set('x-client-id', payload.clientId);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}
```

### 2.4 Implement API Routes

#### 2.4.1 Login Route

**File to update:** `/src/app/api/customer/auth/login/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import {
  verifyPassword,
  generateToken,
} from '@/lib/customer-auth';

export async function POST(request: NextRequest) {
  try {
    const { email, password, rememberMe } = await request.json();

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get customer account
    const { data: account, error } = await supabase
      .from('customer_accounts')
      .select('*, clients(*)')
      .eq('email', email.toLowerCase())
      .single();

    if (error || !account) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Verify password
    const isValid = await verifyPassword(password, account.password_hash);

    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Check email verification
    if (!account.email_verified) {
      return NextResponse.json(
        {
          success: false,
          error: 'Please verify your email address',
          requiresVerification: true,
        },
        { status: 403 }
      );
    }

    // Generate JWT token
    const token = generateToken({
      customerId: account.id,
      email: account.email,
      clientId: account.client_id,
    });

    // Update last login
    await supabase
      .from('customer_accounts')
      .update({ last_login: new Date().toISOString() })
      .eq('id', account.id);

    // Create response
    const response = NextResponse.json({
      success: true,
      data: {
        customer: {
          id: account.id,
          email: account.email,
          first_name: account.clients.first_name,
          last_name: account.clients.last_name,
          phone: account.clients.phone,
          address: account.clients.address,
          city: account.clients.city,
          state: account.clients.state,
          zip_code: account.clients.zip_code,
        },
      },
    });

    // Set HTTP-only cookie
    const cookieExpiry = rememberMe ? 30 * 24 * 60 * 60 : 24 * 60 * 60; // 30 days or 1 day
    response.cookies.set('customer_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: cookieExpiry,
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'Login failed' },
      { status: 500 }
    );
  }
}
```

#### 2.4.2 Register Route

**File to update:** `/src/app/api/customer/auth/register/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import {
  hashPassword,
  validatePassword,
  generateVerificationToken,
} from '@/lib/customer-auth';
import { sendEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      phone,
      address,
      city,
      state,
      zipCode,
    } = await request.json();

    // Validate input
    if (!email || !password || !firstName || !lastName || !address) {
      return NextResponse.json(
        { success: false, error: 'All required fields must be provided' },
        { status: 400 }
      );
    }

    // Validate password
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          error: 'Password does not meet requirements',
          details: passwordValidation.errors,
        },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Check if email already exists
    const { data: existingAccount } = await supabase
      .from('customer_accounts')
      .select('id')
      .eq('email', email.toLowerCase())
      .single();

    if (existingAccount) {
      return NextResponse.json(
        { success: false, error: 'Email already registered' },
        { status: 409 }
      );
    }

    // Create client record first
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .insert({
        first_name: firstName,
        last_name: lastName,
        email: email.toLowerCase(),
        phone,
        address,
        city,
        state,
        zip_code: zipCode,
      })
      .select()
      .single();

    if (clientError || !client) {
      console.error('Client creation error:', clientError);
      return NextResponse.json(
        { success: false, error: 'Failed to create account' },
        { status: 500 }
      );
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Generate verification token
    const { token, expires } = generateVerificationToken();

    // Create customer account
    const { data: account, error: accountError } = await supabase
      .from('customer_accounts')
      .insert({
        client_id: client.id,
        email: email.toLowerCase(),
        password_hash: passwordHash,
        email_verification_token: token,
        email_verification_expires: expires.toISOString(),
      })
      .select()
      .single();

    if (accountError || !account) {
      console.error('Account creation error:', accountError);
      // Rollback: delete client
      await supabase.from('clients').delete().eq('id', client.id);
      return NextResponse.json(
        { success: false, error: 'Failed to create account' },
        { status: 500 }
      );
    }

    // Create default notification preferences
    await supabase.from('notification_preferences').insert({
      customer_id: account.id,
    });

    // Send verification email
    const verificationUrl = `${process.env.NEXT_PUBLIC_APP_URL}/customer/verify-email/${token}`;
    await sendEmail({
      to: email,
      template: 'customer-verification',
      data: {
        firstName,
        verificationUrl,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Account created successfully. Please check your email to verify your account.',
      data: {
        customerId: account.id,
        requiresVerification: true,
      },
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { success: false, error: 'Registration failed' },
      { status: 500 }
    );
  }
}
```

#### 2.4.3 Other Auth Routes

**Files to implement:**
- `/src/app/api/customer/auth/me/route.ts` - Get current session
- `/src/app/api/customer/auth/logout/route.ts` - Clear session
- `/src/app/api/customer/auth/forgot-password/route.ts` - Request reset
- `/src/app/api/customer/auth/reset-password/route.ts` - Reset with token
- `/src/app/api/customer/auth/verify-email/route.ts` - Verify email

**Checklist:**
- [ ] bcrypt and JWT dependencies installed
- [ ] Authentication library created
- [ ] Middleware implemented
- [ ] All 7 auth routes completed
- [ ] Password hashing working
- [ ] JWT tokens generating
- [ ] Cookie management working
- [ ] Email verification flow ready

---

## 📊 Phase 3: Core Features Implementation (Weeks 3-4)

### Estimated Time: 35-40 hours

### 3.1 Dashboard API

**File to update:** `/src/app/api/customer/dashboard/stats/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const customerId = request.headers.get('x-customer-id');
    const clientId = request.headers.get('x-client-id');

    if (!customerId || !clientId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get counts
    const [appointments, invoices, requests, equipment] = await Promise.all([
      // Upcoming appointments
      supabase
        .from('appointments')
        .select('id', { count: 'exact' })
        .eq('customer_id', customerId)
        .gte('scheduled_time', new Date().toISOString())
        .neq('status', 'cancelled'),

      // Pending invoices
      supabase
        .from('invoices')
        .select('id', { count: 'exact' })
        .eq('customer_id', customerId)
        .in('status', ['unpaid', 'partial']),

      // Open requests
      supabase
        .from('service_requests')
        .select('id', { count: 'exact' })
        .eq('customer_id', customerId)
        .in('status', ['submitted', 'assigned', 'scheduled', 'in-progress']),

      // Equipment count
      supabase
        .from('equipment')
        .select('id', { count: 'exact' })
        .eq('customer_id', clientId),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        upcomingAppointments: appointments.count || 0,
        pendingInvoices: invoices.count || 0,
        openRequests: requests.count || 0,
        equipmentCount: equipment.count || 0,
      },
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
```

### 3.2 Service Requests API

**File to update:** `/src/app/api/customer/requests/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { sendNotification } from '@/lib/notifications';

export async function GET(request: NextRequest) {
  try {
    const customerId = request.headers.get('x-customer-id');
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    if (!customerId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const supabase = createServerSupabaseClient();

    let query = supabase
      .from('service_requests')
      .select(`
        *,
        employees:assigned_to(first_name, last_name, phone),
        appointments:scheduled_appointment_id(scheduled_time, status)
      `)
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Requests fetch error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch requests' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { requests: data },
    });
  } catch (error) {
    console.error('Requests error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch requests' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const customerId = request.headers.get('x-customer-id');
    const clientId = request.headers.get('x-client-id');

    if (!customerId || !clientId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const {
      title,
      description,
      category,
      priority,
      preferredDate,
      preferredTime,
    } = await request.json();

    // Validate input
    if (!title || !description || !category || !priority) {
      return NextResponse.json(
        { success: false, error: 'All required fields must be provided' },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Create service request
    const { data: serviceRequest, error } = await supabase
      .from('service_requests')
      .insert({
        customer_id: customerId,
        client_id: clientId,
        title,
        description,
        category,
        priority,
        preferred_date: preferredDate,
        preferred_time: preferredTime,
        status: 'submitted',
      })
      .select()
      .single();

    if (error || !serviceRequest) {
      console.error('Request creation error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to create service request' },
        { status: 500 }
      );
    }

    // Create notification for customer
    await supabase.from('customer_notifications').insert({
      customer_id: customerId,
      type: 'service_request',
      title: 'Service Request Submitted',
      message: `Your ${category} service request has been submitted and is being reviewed by our team.`,
      action_url: `/customer/requests/${serviceRequest.id}`,
    });

    // TODO: Notify staff about new request
    await sendNotification({
      type: 'new_service_request',
      data: serviceRequest,
      recipients: 'dispatchers',
    });

    return NextResponse.json({
      success: true,
      message: 'Service request submitted successfully',
      data: { request: serviceRequest },
    }, { status: 201 });
  } catch (error) {
    console.error('Request creation error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create service request' },
      { status: 500 }
    );
  }
}
```

### 3.3 Appointments API

**File to update:** `/src/app/api/customer/appointments/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const customerId = request.headers.get('x-customer-id');
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const upcoming = searchParams.get('upcoming') === 'true';

    if (!customerId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const supabase = createServerSupabaseClient();

    let query = supabase
      .from('appointments')
      .select(`
        *,
        clients(*),
        employees:technician_id(first_name, last_name, phone, email),
        service_requests:service_request_id(title, description, priority)
      `)
      .eq('customer_id', customerId)
      .order('scheduled_time', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    if (upcoming) {
      query = query.gte('scheduled_time', new Date().toISOString());
    }

    const { data, error } = await query;

    if (error) {
      console.error('Appointments fetch error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch appointments' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { appointments: data },
    });
  } catch (error) {
    console.error('Appointments error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch appointments' },
      { status: 500 }
    );
  }
}
```

### 3.4 Equipment API

**File to update:** `/src/app/api/customer/equipment/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const clientId = request.headers.get('x-client-id');

    if (!clientId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { data, error } = await supabase
      .from('equipment')
      .select('*')
      .eq('customer_id', clientId)
      .order('installation_date', { ascending: false });

    if (error) {
      console.error('Equipment fetch error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch equipment' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { equipment: data },
    });
  } catch (error) {
    console.error('Equipment error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch equipment' },
      { status: 500 }
    );
  }
}
```

### 3.5 Invoices API

**File to update:** `/src/app/api/customer/invoices/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const customerId = request.headers.get('x-customer-id');
    const clientId = request.headers.get('x-client-id');
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    if (!customerId || !clientId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const supabase = createServerSupabaseClient();

    let query = supabase
      .from('invoices')
      .select(`
        *,
        invoice_items(*),
        invoice_payments(*)
      `)
      .or(`customer_id.eq.${customerId},client_id.eq.${clientId}`)
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Invoices fetch error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch invoices' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { invoices: data },
    });
  } catch (error) {
    console.error('Invoices error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch invoices' },
      { status: 500 }
    );
  }
}
```

**Checklist:**
- [ ] Dashboard stats API working
- [ ] Service requests API (GET and POST)
- [ ] Appointments API
- [ ] Equipment API
- [ ] Invoices API
- [ ] All queries optimized with indexes
- [ ] Error handling implemented
- [ ] Authentication middleware applied

---

## 💳 Phase 4: Payments & File Storage (Week 5)

### Estimated Time: 30-35 hours

### 4.1 Stripe Integration

#### 4.1.1 Install Stripe

```bash
npm install stripe @stripe/stripe-js
```

#### 4.1.2 Create Stripe Client

**File to create:** `/src/lib/stripe.ts`

```typescript
import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
});

export const stripePromise = () => {
  if (typeof window !== 'undefined') {
    const { loadStripe } = require('@stripe/stripe-js');
    return loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);
  }
  return null;
};
```

#### 4.1.3 Payment Intent API

**File to create:** `/src/app/api/customer/invoices/[id]/payment-intent/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { stripe } from '@/lib/stripe';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const customerId = request.headers.get('x-customer-id');

    if (!customerId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get invoice
    const { data: invoice, error } = await supabase
      .from('invoices')
      .select('*, clients(*)')
      .eq('id', params.id)
      .eq('customer_id', customerId)
      .single();

    if (error || !invoice) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // Check if already paid
    if (invoice.status === 'paid') {
      return NextResponse.json(
        { success: false, error: 'Invoice already paid' },
        { status: 400 }
      );
    }

    // Calculate amount due
    const amountDue = invoice.total - (invoice.amount_paid || 0);

    // Create Stripe Payment Intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amountDue * 100), // Convert to cents
      currency: 'usd',
      metadata: {
        invoiceId: invoice.id,
        customerId: customerId,
        customerEmail: invoice.clients.email,
      },
      description: `Invoice ${invoice.invoice_number}`,
    });

    return NextResponse.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        amount: amountDue,
      },
    });
  } catch (error: any) {
    console.error('Payment intent error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create payment intent' },
      { status: 500 }
    );
  }
}
```

#### 4.1.4 Stripe Webhook Handler

**File to create:** `/src/app/api/webhooks/stripe/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { sendEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature')!;

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (error: any) {
    console.error('Webhook signature verification failed:', error.message);
    return NextResponse.json(
      { error: 'Webhook signature verification failed' },
      { status: 400 }
    );
  }

  // Handle the event
  switch (event.type) {
    case 'payment_intent.succeeded':
      await handlePaymentSuccess(event.data.object);
      break;
    case 'payment_intent.payment_failed':
      await handlePaymentFailed(event.data.object);
      break;
    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  return NextResponse.json({ received: true });
}

async function handlePaymentSuccess(paymentIntent: any) {
  const supabase = createServerSupabaseClient();
  const { invoiceId, customerId } = paymentIntent.metadata;

  try {
    // Get invoice
    const { data: invoice } = await supabase
      .from('invoices')
      .select('*, clients(*)')
      .eq('id', invoiceId)
      .single();

    if (!invoice) return;

    const amountPaid = paymentIntent.amount / 100; // Convert from cents

    // Record payment
    await supabase.from('invoice_payments').insert({
      invoice_id: invoiceId,
      amount: amountPaid,
      payment_method: 'card',
      payment_date: new Date().toISOString(),
      stripe_payment_intent_id: paymentIntent.id,
    });

    // Update invoice
    const newAmountPaid = (invoice.amount_paid || 0) + amountPaid;
    const newStatus = newAmountPaid >= invoice.total ? 'paid' : 'partial';

    await supabase
      .from('invoices')
      .update({
        amount_paid: newAmountPaid,
        status: newStatus,
        paid_at: newStatus === 'paid' ? new Date().toISOString() : null,
      })
      .eq('id', invoiceId);

    // Create notification
    await supabase.from('customer_notifications').insert({
      customer_id: customerId,
      type: 'payment',
      title: 'Payment Successful',
      message: `Your payment of $${amountPaid.toFixed(2)} has been processed successfully.`,
      action_url: `/customer/invoices/${invoiceId}`,
    });

    // Send confirmation email
    await sendEmail({
      to: invoice.clients.email,
      template: 'payment-confirmation',
      data: {
        customerName: `${invoice.clients.first_name} ${invoice.clients.last_name}`,
        invoiceNumber: invoice.invoice_number,
        amount: amountPaid,
      },
    });
  } catch (error) {
    console.error('Payment success handler error:', error);
  }
}

async function handlePaymentFailed(paymentIntent: any) {
  const supabase = createServerSupabaseClient();
  const { customerId } = paymentIntent.metadata;

  // Create notification
  await supabase.from('customer_notifications').insert({
    customer_id: customerId,
    type: 'payment',
    title: 'Payment Failed',
    message: 'Your payment could not be processed. Please try again or contact support.',
  });
}
```

### 4.2 File Upload (AWS S3)

#### 4.2.1 Install AWS SDK

```bash
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

#### 4.2.2 Create S3 Client

**File to create:** `/src/lib/s3.ts`

```typescript
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET!;

export async function uploadFile(
  file: Buffer,
  key: string,
  contentType: string
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    Body: file,
    ContentType: contentType,
  });

  await s3Client.send(command);

  return `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
}

export async function getSignedDownloadUrl(key: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });

  return getSignedUrl(s3Client, command, { expiresIn: 3600 }); // 1 hour
}

export async function deleteFile(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });

  await s3Client.send(command);
}
```

#### 4.2.3 File Upload API

**File to update:** `/src/app/api/customer/documents/upload/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { uploadFile } from '@/lib/s3';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    const customerId = request.headers.get('x-customer-id');
    const clientId = request.headers.get('x-client-id');

    if (!customerId || !clientId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const type = formData.get('type') as string;
    const title = formData.get('title') as string;
    const requestId = formData.get('requestId') as string | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file size (10MB max)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: 'File size must be less than 10MB' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate unique key
    const fileExt = file.name.split('.').pop();
    const key = `customers/${clientId}/${uuidv4()}.${fileExt}`;

    // Upload to S3
    const fileUrl = await uploadFile(buffer, key, file.type);

    const supabase = createServerSupabaseClient();

    // Save to database
    if (requestId) {
      // Service request attachment
      const { data, error } = await supabase
        .from('service_request_attachments')
        .insert({
          request_id: requestId,
          file_name: file.name,
          file_url: fileUrl,
          file_type: file.type,
          file_size: file.size,
          uploaded_by: customerId,
        })
        .select()
        .single();

      if (error) {
        console.error('Attachment save error:', error);
        return NextResponse.json(
          { success: false, error: 'Failed to save attachment' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        data: { attachment: data },
      });
    } else {
      // General document
      const { data, error } = await supabase
        .from('documents')
        .insert({
          customer_id: customerId,
          client_id: clientId,
          type: type || 'other',
          title: title || file.name,
          file_name: file.name,
          file_url: fileUrl,
          file_size: file.size,
          mime_type: file.type,
          uploaded_by: customerId,
        })
        .select()
        .single();

      if (error) {
        console.error('Document save error:', error);
        return NextResponse.json(
          { success: false, error: 'Failed to save document' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        data: { document: data },
      });
    }
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { success: false, error: 'Upload failed' },
      { status: 500 }
    );
  }
}
```

**Checklist:**
- [ ] Stripe SDK installed and configured
- [ ] Payment Intent API working
- [ ] Webhook handler implemented
- [ ] Payment confirmation emails sent
- [ ] AWS S3 SDK installed
- [ ] File upload API working
- [ ] File size validation (10MB max)
- [ ] Unique file naming (UUIDs)
- [ ] Database records for uploads

---

## 📧 Phase 5: Email & Notifications (Week 5 cont.)

### Estimated Time: 15-20 hours

### 5.1 Email Service Setup

**Choose an email provider:**
- SendGrid (Recommended)
- AWS SES
- Resend
- Postmark

### 5.2 Email Library

**File to create:** `/src/lib/email.ts`

```typescript
import { Resend } from 'resend'; // or your chosen provider

const resend = new Resend(process.env.RESEND_API_KEY);

interface EmailOptions {
  to: string;
  template: string;
  data: Record<string, any>;
}

const templates = {
  'customer-verification': {
    subject: 'Verify Your Email - 2 Seasons HVAC',
    getHtml: (data: any) => `
      <h1>Welcome to 2 Seasons HVAC!</h1>
      <p>Hi ${data.firstName},</p>
      <p>Thank you for creating an account. Please verify your email address by clicking the link below:</p>
      <a href="${data.verificationUrl}" style="display: inline-block; padding: 12px 24px; background: #3B82F6; color: white; text-decoration: none; border-radius: 8px;">Verify Email</a>
      <p>This link will expire in 24 hours.</p>
    `,
  },
  'password-reset': {
    subject: 'Reset Your Password - 2 Seasons HVAC',
    getHtml: (data: any) => `
      <h1>Password Reset Request</h1>
      <p>Hi ${data.firstName},</p>
      <p>We received a request to reset your password. Click the link below to reset it:</p>
      <a href="${data.resetUrl}" style="display: inline-block; padding: 12px 24px; background: #3B82F6; color: white; text-decoration: none; border-radius: 8px;">Reset Password</a>
      <p>This link will expire in 1 hour.</p>
      <p>If you didn't request this, you can safely ignore this email.</p>
    `,
  },
  'appointment-reminder': {
    subject: 'Appointment Reminder - 2 Seasons HVAC',
    getHtml: (data: any) => `
      <h1>Appointment Reminder</h1>
      <p>Hi ${data.customerName},</p>
      <p>This is a reminder about your upcoming appointment:</p>
      <ul>
        <li><strong>Date:</strong> ${data.appointmentDate}</li>
        <li><strong>Time:</strong> ${data.appointmentTime}</li>
        <li><strong>Technician:</strong> ${data.technicianName}</li>
        <li><strong>Service:</strong> ${data.serviceType}</li>
      </ul>
      <p>Our technician will arrive within the scheduled time window.</p>
    `,
  },
  'payment-confirmation': {
    subject: 'Payment Confirmation - 2 Seasons HVAC',
    getHtml: (data: any) => `
      <h1>Payment Received</h1>
      <p>Hi ${data.customerName},</p>
      <p>Thank you for your payment!</p>
      <ul>
        <li><strong>Invoice:</strong> ${data.invoiceNumber}</li>
        <li><strong>Amount:</strong> $${data.amount.toFixed(2)}</li>
        <li><strong>Payment Method:</strong> ${data.paymentMethod}</li>
      </ul>
      <p>You can view your invoice and payment history in your customer portal.</p>
    `,
  },
  'service-request-confirmation': {
    subject: 'Service Request Received - 2 Seasons HVAC',
    getHtml: (data: any) => `
      <h1>Service Request Received</h1>
      <p>Hi ${data.customerName},</p>
      <p>We've received your service request and will review it shortly.</p>
      <ul>
        <li><strong>Request ID:</strong> #${data.requestId}</li>
        <li><strong>Category:</strong> ${data.category}</li>
        <li><strong>Priority:</strong> ${data.priority}</li>
      </ul>
      <p>You'll receive a notification when we assign a technician.</p>
      <p><a href="${data.requestUrl}">View Request</a></p>
    `,
  },
};

export async function sendEmail(options: EmailOptions): Promise<void> {
  const template = templates[options.template as keyof typeof templates];

  if (!template) {
    throw new Error(`Email template "${options.template}" not found`);
  }

  try {
    await resend.emails.send({
      from: 'noreply@2seasons.com',
      to: options.to,
      subject: template.subject,
      html: template.getHtml(options.data),
    });

    console.log(`Email sent: ${options.template} to ${options.to}`);
  } catch (error) {
    console.error('Email send error:', error);
    throw error;
  }
}
```

### 5.3 Notification Library

**File to create:** `/src/lib/notifications.ts`

```typescript
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { sendEmail } from '@/lib/email';

interface NotificationOptions {
  type: string;
  data: Record<string, any>;
  recipients: string | string[];
}

export async function sendNotification(options: NotificationOptions) {
  // Implementation for sending notifications to staff/employees
  // This would integrate with your employee notification system

  console.log('Notification sent:', options);
}

export async function createCustomerNotification(
  customerId: string,
  type: string,
  title: string,
  message: string,
  actionUrl?: string
) {
  const supabase = createServerSupabaseClient();

  await supabase.from('customer_notifications').insert({
    customer_id: customerId,
    type,
    title,
    message,
    action_url: actionUrl,
  });
}
```

**Checklist:**
- [ ] Email service configured
- [ ] 5+ email templates created
- [ ] Email sending working
- [ ] Notification helper functions created
- [ ] Error handling for failed emails

---

## ✅ Phase 6: Testing & Launch (Week 6)

### Estimated Time: 25-30 hours

### 6.1 Integration Testing

**Create test script:** `/tests/customer-portal-integration.test.ts`

```typescript
import { describe, it, expect } from '@jest/globals';

describe('Customer Portal Integration Tests', () => {
  describe('Authentication', () => {
    it('should register a new customer', async () => {
      // Test registration flow
    });

    it('should login with valid credentials', async () => {
      // Test login flow
    });

    it('should reject invalid credentials', async () => {
      // Test security
    });
  });

  describe('Service Requests', () => {
    it('should create a service request', async () => {
      // Test request creation
    });

    it('should upload photos with request', async () => {
      // Test file upload
    });
  });

  describe('Payments', () => {
    it('should create payment intent', async () => {
      // Test Stripe integration
    });

    it('should process successful payment', async () => {
      // Test payment flow
    });
  });
});
```

### 6.2 Security Audit

**Checklist:**
- [ ] All API routes require authentication
- [ ] Customer can only access their own data
- [ ] SQL injection prevention verified
- [ ] XSS protection in place
- [ ] CSRF protection enabled
- [ ] Rate limiting implemented
- [ ] Password requirements enforced
- [ ] JWT tokens expire correctly
- [ ] HTTP-only cookies set properly
- [ ] Sensitive data not logged

### 6.3 Performance Optimization

**Checklist:**
- [ ] Database queries use indexes
- [ ] N+1 queries eliminated
- [ ] Images optimized
- [ ] Code splitting implemented
- [ ] API response times < 500ms
- [ ] Page load times < 2 seconds
- [ ] Caching implemented where appropriate

### 6.4 User Acceptance Testing

**Test scenarios:**
1. New customer registration
2. Email verification
3. Login and logout
4. Password reset
5. Book a service request with photos
6. View appointments
7. Pay an invoice online
8. Update profile
9. View equipment
10. Upload documents

### 6.5 Deployment

**Steps:**
1. Run database migrations on production
2. Set environment variables
3. Test in staging environment
4. Deploy to production
5. Monitor error logs
6. Test all critical flows
7. Enable monitoring and alerts

**Checklist:**
- [ ] All tests passing
- [ ] Security audit complete
- [ ] Performance benchmarks met
- [ ] UAT completed successfully
- [ ] Staging deployment tested
- [ ] Production deployment successful
- [ ] Monitoring enabled
- [ ] Documentation updated

---

## 📊 Summary

### Total Implementation Effort

| Phase | Estimated Hours | Key Deliverables |
|-------|----------------|------------------|
| **Phase 1: Database** | 20-25 | 9 tables, migrations, indexes |
| **Phase 2: Authentication** | 25-30 | bcrypt, JWT, 7 auth routes |
| **Phase 3: Core Features** | 35-40 | Dashboard, requests, appointments, equipment, invoices |
| **Phase 4: Payments & Files** | 30-35 | Stripe, S3, webhooks |
| **Phase 5: Email & Notifications** | 15-20 | Email templates, notification system |
| **Phase 6: Testing & Launch** | 25-30 | Testing, security, deployment |
| **TOTAL** | **150-180 hours** | **Full backend integration** |

### Timeline

**6-8 weeks** with 1 full-time developer
**3-4 weeks** with 2 developers working in parallel

### Key Milestones

- **Week 1:** Database ready
- **Week 2:** Authentication working
- **Week 4:** Core features functional
- **Week 5:** Payments and file uploads working
- **Week 6:** Production ready

### Success Criteria

- [ ] All 26 frontend pages functional
- [ ] All 16 API endpoints working
- [ ] Authentication secure
- [ ] Payments processing successfully
- [ ] Files uploading to S3
- [ ] Emails sending
- [ ] Zero TypeScript errors
- [ ] All tests passing
- [ ] Performance benchmarks met
- [ ] Security audit passed

---

## 🎯 Priority Tasks

### Must Have (Before Launch)
1. ✅ Authentication (login, register, password reset)
2. ✅ Dashboard with stats
3. ✅ Service request creation
4. ✅ File upload for service requests
5. ✅ Invoice viewing
6. ✅ Stripe payment processing

### Should Have (First Month)
7. ✅ Equipment list
8. ✅ Appointment viewing
9. ✅ Profile updates
10. ✅ Email notifications
11. ✅ Document management

### Nice to Have (Future)
12. ⏳ Message threads on requests
13. ⏳ Real-time notifications
14. ⏳ SMS notifications
15. ⏳ Review moderation
16. ⏳ Two-factor authentication

---

## 📚 Additional Resources

**Documentation:**
- `CUSTOMER_PORTAL_IMPLEMENTATION.md` - Detailed technical guide
- `UI_GUIDELINES.md` - Design system and patterns
- `CUSTOMER_PORTAL_QUICKSTART.md` - Quick start guide

**External Documentation:**
- [Stripe API Documentation](https://stripe.com/docs/api)
- [AWS S3 SDK Documentation](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/clients/client-s3/)
- [Supabase Documentation](https://supabase.com/docs)
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)

---

**Document Version:** 1.0
**Last Updated:** October 13, 2025
**Status:** Ready for Implementation
