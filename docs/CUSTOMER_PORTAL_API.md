# Customer Portal API Documentation

## Table of Contents
1. [Authentication](#authentication)
2. [Notifications API](#notifications-api)
3. [Messages API](#messages-api)
4. [Reviews API](#reviews-api)
5. [Two-Factor Authentication API](#two-factor-authentication-api)
6. [Error Handling](#error-handling)
7. [Rate Limiting](#rate-limiting)

---

## Authentication

All API requests require a valid Supabase authentication token in the request headers.

### Headers
```
Authorization: Bearer {supabase_access_token}
Content-Type: application/json
```

### Getting a Token
Use the Supabase auth client to obtain a token:
```typescript
const { data } = await supabase.auth.getSession();
const token = data.session?.access_token;
```

---

## Notifications API

### GET /api/customer/notifications
Get customer notifications with optional filters.

**Query Parameters:**
- `limit` (number, optional): Number of notifications to return (default: 50, max: 100)
- `unread_only` (boolean, optional): Only return unread notifications (default: false)

**Response:**
```json
{
  "notifications": [
    {
      "id": "uuid",
      "type": "appointment_confirmed",
      "title": "Appointment Confirmed",
      "message": "Your HVAC service appointment is confirmed...",
      "priority": "medium",
      "read": false,
      "action_url": "/customer/appointments",
      "action_label": "View Appointment",
      "created_at": "2025-01-15T10:30:00Z"
    }
  ],
  "unread_count": 5
}
```

**Status Codes:**
- `200`: Success
- `401`: Unauthorized
- `404`: Customer not found
- `500`: Server error

---

### POST /api/customer/notifications
Mark all notifications as read.

**Request Body:**
```json
{
  "action": "mark_all_read"
}
```

**Response:**
```json
{
  "success": true,
  "marked_count": 5
}
```

---

### PATCH /api/customer/notifications/[id]
Mark a specific notification as read.

**Response:**
```json
{
  "success": true
}
```

**Status Codes:**
- `200`: Success
- `403`: Forbidden (not your notification)
- `404`: Notification not found

---

### DELETE /api/customer/notifications/[id]
Delete a specific notification.

**Response:**
```json
{
  "success": true
}
```

---

## Messages API

### GET /api/customer/messages
Get all message threads for the customer.

**Query Parameters:**
- `status` (string, optional): Filter by status (active, archived, closed)

**Response:**
```json
{
  "threads": [
    {
      "id": "uuid",
      "subject": "Question about service estimate",
      "status": "active",
      "employee_id": "uuid",
      "employee_name": "John Smith",
      "unread_count": 2,
      "last_message_at": "2025-01-15T14:30:00Z",
      "created_at": "2025-01-15T10:00:00Z"
    }
  ]
}
```

---

### POST /api/customer/messages
Send a new message (creates a thread if needed).

**Request Body:**
```json
{
  "subject": "Question about service",
  "content": "I have a question about my recent service...",
  "service_request_id": "uuid (optional)",
  "attachments": []
}
```

**Response:**
```json
{
  "success": true,
  "thread": {
    "id": "uuid",
    "subject": "Question about service",
    "status": "active"
  },
  "message": {
    "id": "uuid",
    "content": "I have a question...",
    "created_at": "2025-01-15T15:00:00Z"
  }
}
```

**Validation:**
- Subject: Required, max 200 characters
- Content: Required, max 5000 characters

---

### GET /api/customer/messages/[threadId]
Get messages in a specific thread. Automatically marks messages as read.

**Query Parameters:**
- `limit` (number, optional): Messages per page (default: 100)
- `offset` (number, optional): Pagination offset (default: 0)
- `order` (string, optional): Sort order - 'asc' or 'desc' (default: 'asc')

**Response:**
```json
{
  "thread": {
    "id": "uuid",
    "subject": "Question about service",
    "status": "active",
    "employee_name": "John Smith"
  },
  "messages": [
    {
      "id": "uuid",
      "sender_type": "customer",
      "sender_name": "Jane Doe",
      "content": "I have a question...",
      "read": true,
      "created_at": "2025-01-15T15:00:00Z"
    }
  ]
}
```

---

### POST /api/customer/messages/[threadId]
Reply to an existing thread.

**Request Body:**
```json
{
  "content": "Thank you for the information!",
  "attachments": []
}
```

**Response:**
```json
{
  "success": true,
  "message": {
    "id": "uuid",
    "content": "Thank you for the information!",
    "created_at": "2025-01-15T16:00:00Z"
  }
}
```

**Error Cases:**
- `400`: Cannot send messages in closed threads
- `403`: Not your thread
- `404`: Thread not found

---

## Reviews API

### GET /api/customer/reviews
Get customer's reviews.

**Query Parameters:**
- `status` (string, optional): Filter by status (pending, approved, rejected, flagged)

**Response:**
```json
{
  "reviews": [
    {
      "id": "uuid",
      "service_request_id": "uuid",
      "rating": 5,
      "title": "Excellent Service!",
      "comment": "The technician was professional and efficient...",
      "status": "approved",
      "created_at": "2025-01-15T18:00:00Z"
    }
  ],
  "statistics": {
    "total_reviews": 5,
    "average_rating": 4.8,
    "pending_count": 1,
    "approved_count": 4
  }
}
```

---

### POST /api/customer/reviews
Submit a new review. Automatically moderated for spam and profanity.

**Request Body:**
```json
{
  "service_request_id": "uuid",
  "rating": 5,
  "title": "Great Service",
  "comment": "Very satisfied with the heating repair..."
}
```

**Response:**
```json
{
  "success": true,
  "review": {
    "id": "uuid",
    "rating": 5,
    "title": "Great Service",
    "status": "pending",
    "created_at": "2025-01-15T18:00:00Z"
  }
}
```

**Validation:**
- Rating: Required, integer 1-5
- Title: Required, max 200 characters
- Comment: Required, max 5000 characters
- Service must be completed
- Cannot submit duplicate reviews

**Automatic Moderation:**
- Profanity filtered and flagged
- Spam score calculated (0-100)
- Auto-flagged if spam score > 50
- Auto-flagged if contains profanity

---

### GET /api/customer/reviews/[id]
Get a specific review.

**Response:**
```json
{
  "review": {
    "id": "uuid",
    "rating": 5,
    "title": "Great Service",
    "comment": "Very satisfied...",
    "status": "approved",
    "created_at": "2025-01-15T18:00:00Z"
  }
}
```

---

### PATCH /api/customer/reviews/[id]
Update a review. Review will be re-moderated after update.

**Request Body:**
```json
{
  "rating": 5,
  "title": "Updated Title",
  "comment": "Updated comment..."
}
```

**Response:**
```json
{
  "success": true,
  "review": {
    "id": "uuid",
    "status": "pending",
    "updated_at": "2025-01-15T19:00:00Z"
  }
}
```

**Notes:**
- Only pending or approved reviews can be updated
- Review status resets to "pending" after update
- At least one field must be provided

---

### DELETE /api/customer/reviews/[id]
Delete a review.

**Response:**
```json
{
  "success": true
}
```

**Error Cases:**
- `403`: Not your review
- `404`: Review not found

---

## Two-Factor Authentication API

### POST /api/customer/2fa/enable
Enable 2FA for the customer account.

**Request Body:**
```json
{
  "method": "sms",
  "contact": "+12345678900"
}
```

**Methods:**
- `sms`: SMS verification
- `totp`: Time-based One-Time Password (Google Authenticator)
- `email`: Email verification

**Response (SMS/Email):**
```json
{
  "success": true,
  "backup_codes": [
    "ABCD1234",
    "EFGH5678",
    "..."
  ],
  "message": "Verification code sent"
}
```

**Response (TOTP):**
```json
{
  "success": true,
  "secret": "base32_encoded_secret",
  "qr_code_url": "otpauth://totp/2Seasons:customer@email.com?secret=...",
  "backup_codes": ["..."]
}
```

**Important:**
- Store backup codes securely
- Backup codes can be used if primary method fails
- Each backup code is single-use

---

### GET /api/customer/2fa/verify
Request a new verification code (for SMS/Email methods).

**Response:**
```json
{
  "success": true,
  "expires_at": "2025-01-15T15:10:00Z",
  "message": "Code sent"
}
```

---

### POST /api/customer/2fa/verify
Verify a 2FA code or request resend.

**Request Body (Verify):**
```json
{
  "code": "123456"
}
```

**Request Body (Resend):**
```json
{
  "action": "resend"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Code verified"
}
```

**Error Cases:**
- `400`: Invalid code
- `400`: Code expired (10 minutes)
- `400`: 2FA not enabled

---

### GET /api/customer/2fa/disable
Get 2FA status and settings.

**Response:**
```json
{
  "enabled": true,
  "method": "sms",
  "contact": "+1234567****",
  "backup_codes_remaining": 8
}
```

**Note:** Contact info is masked for security

---

### POST /api/customer/2fa/disable
Disable 2FA. Requires verification code.

**Request Body:**
```json
{
  "code": "123456",
  "password": "current_password (optional)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "2FA disabled"
}
```

**Security:**
- Requires valid verification code
- Optional password confirmation
- Logged as security event

---

## Error Handling

### Standard Error Response
```json
{
  "error": "Error message",
  "code": "ERROR_CODE (optional)",
  "details": {}
}
```

### Common Error Codes
- `401`: Unauthorized - Invalid or missing auth token
- `403`: Forbidden - Access denied to resource
- `404`: Not Found - Resource doesn't exist
- `400`: Bad Request - Invalid input data
- `422`: Unprocessable Entity - Validation failed
- `429`: Too Many Requests - Rate limit exceeded
- `500`: Internal Server Error - Server-side error

### Error Examples

**Validation Error:**
```json
{
  "error": "Validation failed",
  "details": {
    "rating": "Rating must be between 1 and 5",
    "title": "Title is required"
  }
}
```

**Authorization Error:**
```json
{
  "error": "Forbidden",
  "message": "You don't have permission to access this resource"
}
```

---

## Rate Limiting

### SMS Operations
- **Limit:** 5 SMS per hour per customer
- **Reset:** Rolling window
- **Exceeded Response:**
```json
{
  "error": "Rate limit exceeded",
  "retry_after": 1800,
  "message": "Please try again in 30 minutes"
}
```

### 2FA Verification Attempts
- **Limit:** 5 attempts per code
- **Lockout:** 15 minutes after 5 failed attempts
- **Exceeded Response:**
```json
{
  "error": "Too many attempts",
  "locked_until": "2025-01-15T15:30:00Z",
  "message": "Account temporarily locked"
}
```

### General API
- **Limit:** 100 requests per minute per customer
- **Burst:** 20 concurrent requests

---

## Best Practices

### Authentication
1. Always check token expiry before requests
2. Refresh tokens before expiry
3. Handle 401 errors by redirecting to login

### Notifications
1. Poll every 30-60 seconds (not real-time)
2. Use `unread_only=true` for badge counts
3. Mark as read when user views

### Messages
1. Fetch threads list first
2. Load messages on thread open
3. Implement pagination for long threads
4. Show typing indicators (future)

### Reviews
1. Check if service is completed before allowing reviews
2. Show review guidelines before submission
3. Warn about re-moderation when editing
4. Display current status to user

### 2FA
1. Always verify before enabling
2. Display backup codes prominently
3. Warn users to save backup codes
4. Provide recovery flow
5. Log all 2FA changes

---

## WebSocket Events (Future)

Real-time events via Supabase Realtime:

### Subscribe to Notifications
```typescript
const channel = supabase
  .channel('customer-notifications')
  .on('postgres_changes',
    {
      event: 'INSERT',
      schema: 'public',
      table: 'notifications',
      filter: `user_id=eq.${customerId}`
    },
    (payload) => {
      // New notification received
      console.log('New notification:', payload.new);
    }
  )
  .subscribe();
```

### Subscribe to Messages
```typescript
const channel = supabase
  .channel('customer-messages')
  .on('postgres_changes',
    {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: `thread_id=eq.${threadId}`
    },
    (payload) => {
      // New message in thread
      console.log('New message:', payload.new);
    }
  )
  .subscribe();
```

---

## Testing

### Using cURL

**Get Notifications:**
```bash
curl -X GET \
  https://yourdomain.com/api/customer/notifications \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

**Send Message:**
```bash
curl -X POST \
  https://yourdomain.com/api/customer/messages \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subject": "Test message",
    "content": "This is a test message"
  }'
```

**Submit Review:**
```bash
curl -X POST \
  https://yourdomain.com/api/customer/reviews \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "service_request_id": "uuid",
    "rating": 5,
    "title": "Great Service",
    "comment": "Very satisfied with the service"
  }'
```

---

## Support

For API questions or issues:
- **Email:** dev@2seasonsheating.com
- **Documentation:** https://docs.2seasonsheating.com
- **Status Page:** https://status.2seasonsheating.com

---

**Last Updated:** January 2025
**API Version:** 2.0.0
**Status:** Production Ready
