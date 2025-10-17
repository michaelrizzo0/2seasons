# Migration Application Instructions

## SMS Threading Migration

The SMS threading migration (`supabase/migrations/20251015000001_sms_threading.sql`) needs to be applied to your database.

### Apply via Supabase Dashboard (Recommended)

1. Go to https://app.supabase.com/project/uugszilvvcrjtcwkpdqc/sql
2. Click "New Query"
3. Copy the entire contents of `supabase/migrations/20251015000001_sms_threading.sql`
4. Paste into the SQL editor
5. Click "Run"
6. Verify success - should see "Success. No rows returned"

### Verify Migration Applied

Run this query to verify tables were created:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('sms_messages', 'sms_conversations');
```

Should return 2 rows.

### Verify Functions Created

```sql
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name LIKE '%conversation%';
```

Should return:
- get_or_create_conversation
- update_conversation_after_message
- mark_conversation_read
- close_conversation

## After Migration

1. Configure Twilio webhook: `https://your-domain.com/api/webhooks/twilio/sms`
2. Test by visiting `/employee/messages`
3. Send a test SMS to verify threading works
