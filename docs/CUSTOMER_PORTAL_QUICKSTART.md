# Customer Portal Quick Start Guide

## Getting Started

This guide will help you quickly understand and work with the newly created Customer Portal.

## Project Overview

The Customer Portal is a self-service web application that allows 2 Seasons HVAC customers to:
- Book and manage service requests
- View and manage appointments
- View and pay invoices
- Track their HVAC equipment
- Update their profile and preferences

## Directory Structure

```
src/
├── app/customer/          # Customer portal pages
│   ├── (public)/         # Unauthenticated pages (login, register)
│   └── (authenticated)/  # Protected pages (dashboard, bookings, etc.)
├── app/api/customer/     # Customer API routes
├── contexts/             # CustomerAuthContext
└── types/customer.ts     # TypeScript types
```

## Key Files to Know

### 1. Authentication
- **Context**: `/src/contexts/CustomerAuthContext.tsx`
- **Login**: `/src/app/customer/(public)/login/page.tsx`
- **Register**: `/src/app/customer/(public)/register/page.tsx`

### 2. Main Pages
- **Dashboard**: `/src/app/customer/(authenticated)/dashboard/page.tsx`
- **Book Service**: `/src/app/customer/(authenticated)/book-service/page.tsx`
- **Appointments**: `/src/app/customer/(authenticated)/appointments/page.tsx`
- **Invoices**: `/src/app/customer/(authenticated)/invoices/page.tsx`

### 3. Types
- **All Types**: `/src/types/customer.ts`

## Running Locally

```bash
# Install dependencies (if not already done)
npm install

# Run development server
npm run dev

# Access customer portal
open http://localhost:3000/customer/login
```

## Common Tasks

### Adding a New Page

1. Create the page file:
```tsx
// src/app/customer/(authenticated)/my-page/page.tsx
"use client";

export default function MyPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-display text-gray-900 dark:text-white">
        My Page
      </h1>
      {/* Your content */}
    </div>
  );
}
```

2. Add to navigation in `/src/app/customer/(authenticated)/layout.tsx`:
```tsx
const navItems: NavItem[] = [
  // ... existing items
  {
    label: "My Page",
    href: "/customer/my-page",
    icon: <YourIcon />
  }
];
```

### Creating an API Route

1. Create the route file:
```typescript
// src/app/api/customer/my-endpoint/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    // Get customer from session
    const customerId = "customer-id"; // TODO: Get from session

    // Query database
    const data = []; // TODO: Implement query

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Error message" },
      { status: 500 }
    );
  }
}
```

2. Call from frontend:
```tsx
const response = await fetch("/api/customer/my-endpoint");
const result = await response.json();
```

### Using Existing Components

```tsx
import { Button } from "@/components/ui/Button";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";

function MyComponent() {
  return (
    <>
      <Button variant="primary" size="md">
        Click Me
      </Button>

      <StatusBadge status="completed" />

      <Badge variant="success" style="subtle">
        Success
      </Badge>
    </>
  );
}
```

### Styling with Design System

```tsx
function MyComponent() {
  return (
    <div className="glass p-6 space-y-4">
      <h1 className="text-display">Large Title</h1>
      <h2 className="text-title">Section Title</h2>
      <p className="text-body">Body text</p>
      <small className="text-footnote">Small text</small>
    </div>
  );
}
```

## Database Setup

### Run Migrations

```bash
# Create migration file
npm run db:migration:create customer_portal

# Edit the migration file with SQL from CUSTOMER_PORTAL_IMPLEMENTATION.md

# Run migrations
npm run db:migrate
```

### Required Tables

See `/CUSTOMER_PORTAL_IMPLEMENTATION.md` Section "Database Schema" for complete SQL.

Key tables:
- `customer_accounts`
- `service_requests`
- `customer_notifications`
- `payment_methods`

## Authentication Flow

### How It Works

1. User submits login form
2. API validates credentials at `/api/customer/auth/login`
3. API sets HTTP-only cookie with session token
4. `CustomerAuthContext` stores user state
5. Protected routes check `isAuthenticated`
6. User data available via `useCustomerAuth()` hook

### Using Auth in Components

```tsx
import { useCustomerAuth } from "@/contexts/CustomerAuthContext";

function MyComponent() {
  const { user, isAuthenticated, logout } = useCustomerAuth();

  if (!isAuthenticated) {
    return <div>Please login</div>;
  }

  return (
    <div>
      <p>Welcome, {user.email}</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

## Testing

### Manual Testing

1. **Registration Flow**:
   - Go to `/customer/register`
   - Fill in form
   - Submit
   - Check for success message

2. **Login Flow**:
   - Go to `/customer/login`
   - Enter credentials
   - Submit
   - Should redirect to dashboard

3. **Book Service**:
   - Login first
   - Go to `/customer/book-service`
   - Fill form
   - Upload photos
   - Submit

### Automated Testing

```bash
# Run all tests
npm test

# Run specific test file
npm test customer-auth

# Run with coverage
npm test -- --coverage
```

## Common Issues

### Issue: "Not authenticated" error
**Solution**: Check that session cookie is being set in login API route

### Issue: API returns empty data
**Solution**: Implement database queries in API route (currently placeholders)

### Issue: Navigation not working
**Solution**: Ensure route path matches file structure exactly

### Issue: Styles not applying
**Solution**: Check that you're using correct CSS classes from globals.css

## Next Steps

### Immediate TODOs

1. **Implement API Routes**
   - Add database queries
   - Add authentication middleware
   - Add error handling

2. **Complete Missing Pages**
   - Reset password
   - Verify email
   - Payment history
   - Documents
   - Reviews

3. **Add Stripe Integration**
   - Install Stripe SDK
   - Create payment form component
   - Implement payment API route
   - Set up webhooks

4. **Set Up Email Service**
   - Choose provider (SendGrid, AWS SES)
   - Create email templates
   - Add to API routes

### Long-term Enhancements

1. Real-time notifications (WebSocket/SSE)
2. Mobile app (React Native)
3. SMS notifications (Twilio)
4. Live chat support
5. Advanced analytics

## Resources

### Documentation
- **Implementation Guide**: `/CUSTOMER_PORTAL_IMPLEMENTATION.md` (detailed)
- **Summary**: `/CUSTOMER_PORTAL_SUMMARY.md` (overview)
- **This Guide**: `/CUSTOMER_PORTAL_QUICKSTART.md` (quick reference)

### External Docs
- [Next.js 14 Documentation](https://nextjs.org/docs)
- [Stripe Integration Guide](https://stripe.com/docs/payments/accept-a-payment)
- [Tailwind CSS](https://tailwindcss.com/docs)

### Code Examples
- Employee portal at `/src/app/employee/`
- UI components at `/src/components/ui/`
- Existing API routes at `/src/app/api/`

## Getting Help

1. **Check Existing Patterns**: Look at employee portal for similar functionality
2. **Review Documentation**: Check the implementation guide
3. **Component Library**: Use existing UI components whenever possible
4. **Ask Questions**: Document any unclear areas

## Tips & Best Practices

### Do's ✅
- Follow existing code patterns
- Use TypeScript types from `/src/types/customer.ts`
- Reuse UI components from `/src/components/ui/`
- Follow Apple HIG design system (globals.css)
- Handle errors gracefully
- Add loading states
- Make it responsive
- Ensure accessibility

### Don'ts ❌
- Don't create duplicate components
- Don't skip TypeScript types
- Don't ignore accessibility
- Don't hardcode values
- Don't skip error handling
- Don't forget mobile design
- Don't store sensitive data in localStorage
- Don't bypass authentication checks

## Code Snippets

### Fetching Data with Loading State

```tsx
function MyPage() {
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch("/api/customer/my-endpoint");
        const result = await response.json();
        if (result.success) {
          setData(result.data);
        }
      } catch (error) {
        console.error("Failed to fetch:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return <div>{/* Render data */}</div>;
}
```

### Form with Validation

```tsx
function MyForm() {
  const [formData, setFormData] = useState({ name: "" });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate
    const newErrors = {};
    if (!formData.name) newErrors.name = "Name is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/customer/endpoint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error);
      }

      // Success
    } catch (error) {
      // Handle error
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
      />
      {errors.name && <p className="text-red-600">{errors.name}</p>}
      <button disabled={isLoading}>Submit</button>
    </form>
  );
}
```

### Responsive Card Grid

```tsx
function CardGrid({ items }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((item) => (
        <div key={item.id} className="glass p-6 hover-lift">
          <h3 className="text-title">{item.title}</h3>
          <p className="text-body">{item.description}</p>
        </div>
      ))}
    </div>
  );
}
```

## Quick Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Run linter
npm run lint

# Format code
npm run format

# Run tests
npm test

# Database migration
npm run db:migrate

# Type check
npm run type-check
```

---

**Last Updated**: 2025-10-13
**Version**: 1.0

This guide is a living document. Update it as you learn more about the codebase!
