# SMS Threading System

## Overview

The SMS Threading System provides two-way SMS conversations between employees and customers, with full message history, conversation grouping, and real-time updates.

## Features

✅ **Two-way SMS Conversations**
- Inbound and outbound message handling
- Message threading by conversation
- Real-time conversation updates

✅ **Employee Message Interface**
- Conversation list with search and filtering
- Split-view message thread
- Message status indicators (sent, delivered, read)
- Unread count badges
- "Awaiting response" indicators

✅ **Conversation Management**
- Automatic conversation creation
- Customer/phone number grouping
- Message history tracking
- Read receipts and status tracking

✅ **Database Schema**
- `sms_messages` - All SMS messages
- `sms_conversations` - Grouped conversations
- Database functions for conversation management
- RLS policies for security
- Convenient views for querying

## Architecture

### Database Tables

**sms_messages**
- Stores all SMS messages (inbound and outbound)
- Links to conversations, customers, and employees
- Tracks delivery status and read receipts
- Supports MMS attachments
- Records automation flags

**sms_conversations**
- Groups related SMS messages
- Tracks conversation status (active, closed, archived)
- Maintains unread count and awaiting_response flags
- Can be assigned to specific employees
- Links to bookings and invoices for context

### Database Functions

```sql
-- Get or create a conversation
get_or_create_conversation(
  p_customer_id UUID,
  p_customer_phone TEXT,
  p_company_phone TEXT,
  p_booking_id UUID DEFAULT NULL,
  p_invoice_id UUID DEFAULT NULL
) RETURNS UUID

-- Mark conversation as read
mark_conversation_read(
  p_conversation_id UUID,
  p_employee_id UUID
) RETURNS BOOLEAN

-- Close a conversation
close_conversation(
  p_conversation_id UUID,
  p_employee_id UUID
) RETURNS BOOLEAN
```

### Database Triggers

- `trigger_update_conversation_after_message` - Auto-updates conversation metadata
- `trigger_update_sms_messages_timestamp` - Updates updated_at on changes
- `trigger_update_sms_conversations_timestamp` - Updates conversation timestamps

### API Endpoints

**Employee Endpoints**

```
GET  /api/employee/messages/conversations
     - Get list of conversations
     - Requires: Active employee authentication

GET  /api/employee/messages/[conversationId]
     - Get messages for specific conversation
     - Requires: Active employee authentication

POST /api/employee/messages/[conversationId]/read
     - Mark conversation as read
     - Requires: Active employee authentication

POST /api/employee/messages/send
     - Send SMS message to customer
     - Body: { conversationId, customerId, to, body }
     - Requires: Active employee authentication
```

**Webhook Endpoints**

```
POST /api/webhooks/twilio/sms
     - Receive incoming SMS from Twilio
     - Automatically creates/updates conversations
     - Logs messages to database
     - Sends TwiML response
```

### UI Components

**Message Interface** (`/employee/messages`)
- Conversations sidebar with search
- Message thread view
- Send message form
- Real-time auto-refresh (30 seconds)
- Status indicators and read receipts
- Customer profile quick-access

## Installation

### 1. Apply Database Migration

The SMS threading migration needs to be applied to your Supabase database.

**Option A: Supabase Dashboard** (Recommended)

1. Go to [Supabase Dashboard](https://app.supabase.com/project/uugszilvvcrjtcwkpdqc/editor)
2. Navigate to SQL Editor
3. Copy the contents of `supabase/migrations/20251015000001_sms_threading.sql`
4. Paste into SQL Editor and execute
5. Verify tables created: `sms_messages`, `sms_conversations`

**Option B: Command Line**

```bash
# Using Supabase CLI
supabase db push

# Or manually via psql (if you have direct database access)
psql "your-database-url" -f supabase/migrations/20251015000001_sms_threading.sql
```

### 2. Configure Twilio Webhook

Update your Twilio phone number configuration:

1. Go to [Twilio Console](https://console.twilio.com/)
2. Navigate to Phone Numbers → Active Numbers
3. Select your company phone number
4. Under "Messaging", set webhook URL:
   ```
   https://your-domain.com/api/webhooks/twilio/sms
   ```
5. Set HTTP Method to `POST`
6. Save changes

### 3. Verify Installation

1. Check database tables exist:
   ```sql
   SELECT * FROM sms_conversations LIMIT 1;
   SELECT * FROM sms_messages LIMIT 1;
   ```

2. Test the employee interface:
   - Navigate to `/employee/messages`
   - Should see empty conversation list
   - No errors in console

3. Test sending SMS (requires existing customer):
   - Select a conversation or create test data
   - Send a test message
   - Verify it appears in Twilio logs

## Usage

### Sending SMS Messages

**Through UI:**
1. Navigate to `/employee/messages`
2. Select conversation from sidebar
3. Type message in text area
4. Click Send or press Enter

**Programmatically:**
```typescript
import { sendSMS } from '@/lib/notifications/sms';

await sendSMS({
  to: '+12625551234',
  from: process.env.TWILIO_PHONE_NUMBER,
  body: 'Your HVAC appointment is confirmed!'
});
```

### Receiving SMS Messages

Incoming SMS are automatically:
1. Received by Twilio webhook
2. Customer identified by phone number
3. Conversation created/updated
4. Message logged to database
5. Conversation stats updated
6. TwiML response sent back

### Viewing Conversations

Employees can:
- View all active conversations
- Search by customer name or phone
- See unread count and awaiting response flags
- Access customer profile from conversation
- Mark conversations as read

### Message Status Tracking

Messages track multiple status states:
- **Queued** - Waiting to be sent
- **Sending** - Being transmitted
- **Sent** - Successfully sent to carrier
- **Delivered** - Delivered to customer's device
- **Failed** - Failed to send
- **Received** - Inbound message received

### Conversation States

Conversations can be:
- **Active** - Ongoing conversation
- **Closed** - Conversation ended
- **Archived** - Old conversation archived

## Integration Points

### With Booking System

SMS threading integrates with bookings:
- Conversations can link to specific bookings
- Booking confirmations/reminders create conversations
- Customer replies thread with booking context

### With Customer System

- Auto-identifies customers by phone number
- Creates new conversations per customer
- Links to customer profile
- Shows customer name and contact info

### With Notification System

Automated notifications create threaded messages:
- Appointment confirmations
- Appointment reminders
- Technician en route notices
- Service completion notifications
- Payment reminders

## Security

### Row Level Security (RLS)

All tables have RLS enabled:

**sms_messages**
- Employees: Can view and insert all messages
- Service role: Full access
- Customers: No direct access (use API)

**sms_conversations**
- Employees: Can view and update all conversations
- Service role: Full access
- Customers: No direct access (use API)

### Authentication

All employee endpoints require:
1. Valid Supabase auth token
2. Active employee status
3. Matching employee role/permissions

### Twilio Webhook Security

Webhook validates:
1. Twilio signature header
2. Request origin
3. Payload format

## Monitoring

### Key Metrics

Track these metrics in your monitoring system:
- Messages sent per day
- Messages received per day
- Failed message rate
- Average response time
- Conversations created per day
- Unread conversation count

### Troubleshooting

**Messages not sending:**
1. Check Twilio credentials in `.env`
2. Verify phone number format (E.164: +1234567890)
3. Check Twilio account balance
4. Review API error logs

**Incoming SMS not appearing:**
1. Verify Twilio webhook URL is correct
2. Check webhook signature validation
3. Review webhook error logs
4. Test webhook with Twilio console

**Conversations not grouping:**
1. Check customer phone number format
2. Verify conversation creation function
3. Review database function logs

## Future Enhancements

Potential improvements:
- [ ] Message templates for common responses
- [ ] Bulk SMS sending
- [ ] SMS scheduling
- [ ] Rich media messages (MMS)
- [ ] Customer-facing SMS portal
- [ ] SMS analytics dashboard
- [ ] Auto-assignment to employees
- [ ] Canned responses
- [ ] Message search
- [ ] Export conversation history

## Support

For issues or questions:
1. Check application logs
2. Review Supabase database logs
3. Check Twilio message logs
4. Contact development team

## Related Documentation

- [Booking System](./BOOKING_SYSTEM.md)
- [Payment Dunning](./DUNNING_SYSTEM.md)
- [Notification System](./NOTIFICATIONS.md)
- [Twilio Integration](./TWILIO_INTEGRATION.md)
