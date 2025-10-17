# Customer Portal Implementation Guide

## Overview

This document provides a comprehensive overview of the Customer Portal implementation for the 2 Seasons HVAC platform. The Customer Portal allows customers to manage their HVAC services, view appointments, pay invoices, and communicate with the service team.

## Project Structure

### Directory Structure

```
src/
├── app/
│   ├── customer/
│   │   ├── (public)/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   ├── forgot-password/page.tsx
│   │   │   ├── reset-password/[token]/page.tsx (TODO)
│   │   │   └── verify-email/[token]/page.tsx (TODO)
│   │   └── (authenticated)/
│   │       ├── layout.tsx
│   │       ├── dashboard/page.tsx
│   │       ├── book-service/page.tsx
│   │       ├── requests/page.tsx
│   │       ├── appointments/page.tsx
│   │       ├── invoices/page.tsx
│   │       ├── payment-history/page.tsx (TODO)
│   │       ├── equipment/page.tsx
│   │       ├── maintenance-history/page.tsx (TODO)
│   │       ├── documents/page.tsx (TODO)
│   │       ├── reviews/page.tsx (TODO)
│   │       └── settings/
│   │           ├── profile/page.tsx
│   │           ├── billing/page.tsx (TODO)
│   │           ├── security/page.tsx (TODO)
│   │           └── notifications/page.tsx (TODO)
│   │
│   └── api/
│       └── customer/
│           ├── auth/
│           │   ├── login/route.ts
│           │   ├── register/route.ts
│           │   ├── me/route.ts (TODO)
│           │   ├── logout/route.ts (TODO)
│           │   ├── forgot-password/route.ts (TODO)
│           │   ├── reset-password/route.ts (TODO)
│           │   └── verify-email/route.ts (TODO)
│           ├── profile/route.ts (TODO)
│           ├── requests/route.ts
│           ├── appointments/route.ts
│           ├── invoices/route.ts
│           ├── equipment/route.ts (TODO)
│           ├── documents/route.ts (TODO)
│           ├── dashboard/
│           │   ├── stats/route.ts
│           │   └── activity/route.ts
│           └── [additional routes]
│
├── contexts/
│   └── CustomerAuthContext.tsx
│
└── types/
    └── customer.ts
```

## Database Schema

### New Tables Required

#### 1. customer_accounts
```sql
CREATE TABLE customer_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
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
```

#### 2. service_requests
```sql
CREATE TABLE service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer_accounts(id),
  client_id UUID NOT NULL REFERENCES clients(id),
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  priority VARCHAR(20) CHECK (priority IN ('low', 'medium', 'high', 'emergency')),
  status VARCHAR(30) CHECK (status IN ('submitted', 'assigned', 'scheduled', 'in-progress', 'completed', 'cancelled')),
  category VARCHAR(30),
  preferred_date DATE,
  preferred_time VARCHAR(20),
  assigned_to UUID REFERENCES employees(id),
  scheduled_appointment_id UUID REFERENCES appointments(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);
```

#### 3. service_request_messages
```sql
CREATE TABLE service_request_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES service_requests(id),
  sender_type VARCHAR(20) CHECK (sender_type IN ('customer', 'employee')),
  sender_id UUID NOT NULL,
  sender_name VARCHAR(255),
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### 4. service_request_attachments
```sql
CREATE TABLE service_request_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES service_requests(id),
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL,
  file_type VARCHAR(100),
  file_size BIGINT,
  uploaded_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### 5. customer_notifications
```sql
CREATE TABLE customer_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer_accounts(id),
  type VARCHAR(30),
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  read_at TIMESTAMP
);
```

#### 6. notification_preferences
```sql
CREATE TABLE notification_preferences (
  customer_id UUID PRIMARY KEY REFERENCES customer_accounts(id),
  email_notifications BOOLEAN DEFAULT TRUE,
  sms_notifications BOOLEAN DEFAULT TRUE,
  appointment_reminders BOOLEAN DEFAULT TRUE,
  payment_reminders BOOLEAN DEFAULT TRUE,
  service_updates BOOLEAN DEFAULT TRUE,
  marketing_emails BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### 7. customer_reviews
```sql
CREATE TABLE customer_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer_accounts(id),
  appointment_id UUID NOT NULL REFERENCES appointments(id),
  technician_id UUID REFERENCES employees(id),
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  title VARCHAR(255),
  comment TEXT,
  would_recommend BOOLEAN,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  published BOOLEAN DEFAULT FALSE
);
```

#### 8. payment_methods
```sql
CREATE TABLE payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer_accounts(id),
  stripe_payment_method_id VARCHAR(255) NOT NULL,
  type VARCHAR(20) CHECK (type IN ('card', 'bank_account')),
  last_four VARCHAR(4),
  brand VARCHAR(50),
  exp_month INTEGER,
  exp_year INTEGER,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### 9. documents
```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customer_accounts(id),
  client_id UUID NOT NULL REFERENCES clients(id),
  type VARCHAR(30) CHECK (type IN ('invoice', 'estimate', 'report', 'warranty', 'manual', 'photo', 'other')),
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
```

### Modified Existing Tables

#### appointments (add customer_id column)
```sql
ALTER TABLE appointments ADD COLUMN customer_id UUID REFERENCES customer_accounts(id);
ALTER TABLE appointments ADD COLUMN service_request_id UUID REFERENCES service_requests(id);
```

#### invoices (add customer_id column)
```sql
ALTER TABLE invoices ADD COLUMN customer_id UUID REFERENCES customer_accounts(id);
```

## Features Implemented

### 1. Authentication System

#### Pages Created:
- **Login** (`/customer/login`) - Email/password authentication
- **Register** (`/customer/register`) - Account creation with client information
- **Forgot Password** (`/customer/forgot-password`) - Password reset flow
- **Reset Password** (`/customer/reset-password/[token]`) - TODO
- **Verify Email** (`/customer/verify-email/[token]`) - TODO

#### Context:
- `CustomerAuthContext` - Manages authentication state, login, logout, and user session

#### API Routes:
- `POST /api/customer/auth/login` - Authenticate customer
- `POST /api/customer/auth/register` - Create new customer account
- `POST /api/customer/auth/forgot-password` - Send password reset email
- `POST /api/customer/auth/reset-password` - Reset password with token
- `GET /api/customer/auth/me` - Get current user session
- `POST /api/customer/auth/logout` - End user session
- `POST /api/customer/auth/verify-email` - Verify email address

### 2. Dashboard

#### Features:
- Overview statistics (appointments, invoices, requests, equipment)
- Quick action buttons (book service, pay invoice, leave review)
- Recent activity feed
- Emergency contact banner

#### API Routes:
- `GET /api/customer/dashboard/stats` - Get dashboard statistics
- `GET /api/customer/dashboard/activity` - Get recent activity

### 3. Service Booking

#### Features:
- Create new service request
- Upload photos (up to 5 files)
- Set priority and preferred date/time
- Select service category

#### API Routes:
- `POST /api/customer/requests` - Create service request
- `POST /api/customer/documents/upload` - Upload files

### 4. Service Requests

#### Features:
- List all service requests
- Filter by status
- View request details
- Message thread with staff
- View attachments

#### API Routes:
- `GET /api/customer/requests` - List requests
- `GET /api/customer/requests/[id]` - Get request details
- `POST /api/customer/requests/[id]/messages` - Send message

### 5. Appointments

#### Features:
- List upcoming and past appointments
- Filter by status
- View appointment details
- Technician information
- Reschedule/cancel options

#### API Routes:
- `GET /api/customer/appointments` - List appointments
- `GET /api/customer/appointments/[id]` - Get appointment details
- `PUT /api/customer/appointments/[id]` - Update appointment

### 6. Invoices & Payments

#### Features:
- List all invoices
- Filter by payment status
- View invoice details
- Pay invoices online (Stripe integration)
- Save payment methods
- Payment history

#### API Routes:
- `GET /api/customer/invoices` - List invoices
- `GET /api/customer/invoices/[id]` - Get invoice details
- `POST /api/customer/invoices/[id]/pay` - Process payment
- `GET /api/customer/payments` - Get payment history

### 7. Equipment Management

#### Features:
- List customer's equipment
- View equipment details
- Maintenance history
- Warranty information

#### API Routes:
- `GET /api/customer/equipment` - List equipment
- `GET /api/customer/equipment/[id]` - Get equipment details

### 8. Settings

#### Features:
- **Profile** - Update personal information and address
- **Billing** - Manage payment methods (TODO)
- **Security** - Change password, 2FA (TODO)
- **Notifications** - Email/SMS preferences (TODO)

#### API Routes:
- `GET /api/customer/profile` - Get profile
- `PUT /api/customer/profile` - Update profile
- `GET /api/customer/settings/notifications` - Get notification preferences
- `PUT /api/customer/settings/notifications` - Update preferences

## UI/UX Implementation

### Design System

The Customer Portal follows the same Apple HIG-inspired design system as the employee portal:

- **Typography Classes**: `.text-display`, `.text-title`, `.text-body`, `.text-footnote`, `.text-caption`
- **Spacing Tokens**: `--space-1` through `--space-10`
- **Animation Classes**: `.animate-fadeIn`, `.animate-slideUp`, `.hover-lift`
- **Glass Morphism**: `.glass` class for card backgrounds

### Components Used

- **Button** - From `/src/components/ui/Button.tsx`
- **Badge/StatusBadge** - From `/src/components/ui/Badge.tsx`
- **Modal** - From `/src/components/ui/Modal.tsx`
- **MobileNavigation** - From `/src/components/ui/MobileNavigation.tsx`
- **EmergencyBadge** - From `/src/components/ui/EmergencyBadge.tsx`

### Responsive Design

- **Mobile (<640px)**: Bottom navigation bar with 5 key items
- **Tablet (640-1024px)**: Collapsible sidebar
- **Desktop (>1024px)**: Full sidebar navigation

### Accessibility

- Proper ARIA labels and roles
- Keyboard navigation support
- Screen reader compatibility
- Focus management in modals
- Form error announcements using `useAnnouncer` hook

## Integration Points with Employee Portal

### 1. Service Requests
- Customer service requests appear in employee dashboard
- Employees can assign requests to technicians
- Message threads are shared between customer and employee portals

### 2. Appointments
- Appointments created from service requests sync with employee calendar
- Technicians can update appointment status
- Customers receive real-time status updates

### 3. Invoices
- Invoices created by employees appear in customer portal
- Payment status updates in real-time
- Payment notifications sent to accounting staff

### 4. Reviews
- Customer reviews are visible to management in employee portal
- Reviews can be published/unpublished by staff
- Reviews affect technician ratings

## Stripe Integration

### Setup Required

1. Install Stripe SDK:
```bash
npm install @stripe/stripe-js stripe
```

2. Add environment variables:
```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### Payment Flow

1. Customer selects invoice to pay
2. Frontend creates payment intent via API
3. Customer enters payment details (Stripe Elements)
4. Payment is processed
5. Webhook confirms payment
6. Invoice status updated to "paid"
7. Customer receives confirmation email

### Implementation Files Needed

- `/src/lib/stripe.ts` - Stripe client configuration
- `/src/app/api/customer/invoices/[id]/pay/route.ts` - Payment processing
- `/src/app/api/webhooks/stripe/route.ts` - Webhook handler
- `/src/components/ui/PaymentForm.tsx` - Payment form component

## Security Considerations

### Authentication
- Passwords hashed with bcrypt (10+ rounds)
- HTTP-only cookies for session management
- CSRF protection
- Email verification required

### Authorization
- Customers can only access their own data
- API routes check customer_id from session
- Row-level security policies in database

### Data Protection
- Sensitive data encrypted at rest
- Payment data handled by Stripe (PCI compliant)
- Personal information access logged
- GDPR compliance considerations

## Email Notifications

### Email Types Required

1. **Welcome Email** - On registration
2. **Email Verification** - With verification link
3. **Password Reset** - With reset link
4. **Service Request Confirmation** - After booking
5. **Appointment Reminder** - 24 hours before
6. **Appointment Confirmation** - When scheduled
7. **Invoice Available** - New invoice issued
8. **Payment Confirmation** - Payment successful
9. **Review Request** - After service completion

### Implementation

Use existing email service (e.g., SendGrid, AWS SES):
```typescript
import { sendEmail } from '@/lib/email';

await sendEmail({
  to: customer.email,
  template: 'appointment-reminder',
  data: {
    customerName: customer.name,
    appointmentDate: appointment.date,
    technicianName: appointment.technician.name,
  },
});
```

## Testing Checklist

### Functional Testing

- [ ] User registration flow
- [ ] Email verification
- [ ] Login/logout
- [ ] Password reset
- [ ] Create service request
- [ ] Upload photos
- [ ] View appointments
- [ ] View invoices
- [ ] Process payment
- [ ] Update profile
- [ ] Notification preferences

### UI/UX Testing

- [ ] Mobile navigation works
- [ ] Desktop sidebar navigation
- [ ] Tablet collapsible sidebar
- [ ] Dark mode compatibility
- [ ] Forms validate correctly
- [ ] Loading states display
- [ ] Error messages clear

### Security Testing

- [ ] Authentication required for protected routes
- [ ] Users can't access other customers' data
- [ ] CSRF protection working
- [ ] SQL injection prevention
- [ ] XSS protection
- [ ] Password requirements enforced

### Performance Testing

- [ ] Page load times < 2 seconds
- [ ] API response times < 500ms
- [ ] Image optimization
- [ ] Code splitting effective
- [ ] Database queries optimized

## Deployment Steps

### 1. Database Migration

```bash
# Run migrations to create new tables
npm run db:migrate

# Seed initial data if needed
npm run db:seed
```

### 2. Environment Configuration

Add customer portal environment variables:
```env
CUSTOMER_PORTAL_URL=https://portal.2seasons.com
JWT_SECRET=your-secure-secret-key
SESSION_SECRET=your-session-secret
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
```

### 3. Build and Deploy

```bash
# Build application
npm run build

# Run tests
npm test

# Deploy to production
npm run deploy
```

### 4. Post-Deployment

- [ ] Verify all API routes working
- [ ] Test payment processing with test card
- [ ] Send test emails
- [ ] Monitor error logs
- [ ] Set up analytics tracking

## Future Enhancements

### Phase 2 Features

1. **SMS Notifications** - Twilio integration for text reminders
2. **Live Chat** - Real-time chat with support staff
3. **Video Calls** - Virtual consultations
4. **Maintenance Plans** - Subscription-based service plans
5. **Loyalty Program** - Points and rewards system
6. **Referral Program** - Customer referral tracking
7. **Equipment Monitoring** - IoT device integration
8. **Smart Scheduling** - AI-powered appointment suggestions

### Phase 3 Features

1. **Mobile App** - Native iOS/Android apps
2. **Voice Assistant** - Alexa/Google Home integration
3. **Predictive Maintenance** - ML-based equipment failure prediction
4. **Energy Dashboard** - Usage tracking and recommendations
5. **Service Marketplace** - Additional service offerings
6. **Community Forum** - Customer discussion board

## Support and Documentation

### Customer Help Resources

- In-app help tooltips
- FAQ page
- Video tutorials
- Knowledge base articles
- Contact support form
- Live chat support

### Developer Documentation

- API documentation (Swagger/OpenAPI)
- Component storybook
- Database schema diagrams
- Architecture decision records
- Contributing guidelines

## Monitoring and Analytics

### Metrics to Track

1. **User Engagement**
   - Daily/Monthly active users
   - Session duration
   - Feature usage rates
   - Conversion rates

2. **Performance**
   - Page load times
   - API response times
   - Error rates
   - Uptime percentage

3. **Business**
   - Service requests created
   - Invoices paid online
   - Review submission rate
   - Customer satisfaction scores

### Tools

- **Application Monitoring**: Vercel Analytics, Sentry
- **User Analytics**: Google Analytics, Mixpanel
- **Error Tracking**: Sentry, LogRocket
- **Uptime Monitoring**: Pingdom, UptimeRobot

## Conclusion

The Customer Portal provides a comprehensive self-service platform for 2 Seasons HVAC customers. It follows established design patterns from the employee portal, integrates seamlessly with existing systems, and provides a foundation for future enhancements.

### Next Steps

1. Complete TODO items marked in this document
2. Implement Stripe payment processing
3. Set up email notification system
4. Perform comprehensive testing
5. Deploy to staging environment
6. Conduct user acceptance testing
7. Deploy to production
8. Monitor and iterate based on feedback

---

**Document Version**: 1.0
**Last Updated**: 2025-10-13
**Author**: Claude Code Assistant
