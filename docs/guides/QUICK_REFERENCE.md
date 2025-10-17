# Quick Reference Guide - Completed Features

## 🚀 Quick Access

### Command Palette (⌘K)
**Keyboard Shortcut:** `⌘K` (Mac) or `Ctrl+K` (Windows)

**Available Commands:**
- Navigation: Dashboard, Service Dashboard, Clients, Equipment, Invoices, Refunds, Settings, Sync Status
- Actions: Create Booking, Add Client, Create Invoice
- Views: Today's Schedule, Pending Refunds
- Search: Real-time search across customers, bookings, equipment, invoices, refunds

---

## 🔒 Security Testing

### Run RLS Policy Tests
```bash
npm run test:rls
```

**Coverage:**
- Customers, Bookings, Invoices, Employees
- Discount Codes, Payments
- Refund Requests (NEW)
- Offline Sync Queue (NEW)

---

## 📱 Offline Mode

### Access Sync Status
Navigate to: `/employee/sync` or press `⌘K` → "Go to Sync Status"

### How It Works
1. **Automatic Caching**: Recent bookings & customer data cached
2. **Offline Actions**: API calls queued when offline
3. **Photo Storage**: Images stored locally, uploaded when online
4. **Background Sync**: Auto-syncs when connection restored

### Check Status
- Bottom-right corner shows online/offline status
- Badge shows pending items count
- Click for quick sync

---

## 💸 Refund Workflow

### Access Refunds
Navigate to: `/employee/refunds` or press `⌘K` → "Go to Refund Requests"

### Approval Levels (Auto-calculated)
| Amount | Level | Approver |
|--------|-------|----------|
| < $100 | 1 | Auto/Manager |
| $100-$500 | 2 | Manager |
| $500-$1000 | 3 | Senior Manager |
| > $1000 | 4 | Owner/Director |

### Process Flow
1. **Submit**: Employee creates refund request
2. **Review**: Appropriate level manager reviews
3. **Approve/Reject**: Manager makes decision
4. **Process**: Approved refunds processed via Stripe
5. **Notify**: Customer receives email at each step

### Filter Options
- All
- Pending
- Approved
- Processed
- Rejected

---

## 🎯 API Endpoints

### Search
```
GET /api/employee/search?q={query}
```

### Refunds
```
GET  /api/employee/refunds
GET  /api/employee/refunds?status=pending
POST /api/employee/refunds
POST /api/employee/refunds/{id}/approve
POST /api/employee/refunds/{id}/reject
POST /api/employee/refunds/{id}/process
```

---

## 📊 Database Functions

### Refund Functions
- `submit_refund_request()`
- `approve_refund_request()`
- `reject_refund_request()`
- `mark_refund_processed()`
- `calculate_required_approval_level()`

### Offline Functions
- `process_sync_queue_item()`
- `mark_sync_queue_synced()`
- `mark_sync_queue_failed()`
- `get_pending_sync_items()`

---

## 🧪 Testing Checklist

### Command Palette
- [ ] Open with ⌘K
- [ ] Search for "John" (customer)
- [ ] Navigate with arrow keys
- [ ] Execute command with Enter
- [ ] Close with Escape

### Offline Mode
- [ ] View sync status page
- [ ] Go offline (disable network)
- [ ] Perform an action
- [ ] Check sync status shows pending
- [ ] Go online
- [ ] Verify auto-sync completes

### Refund Workflow
- [ ] Create refund request
- [ ] View in pending filter
- [ ] Approve refund
- [ ] Process refund
- [ ] Check email received
- [ ] Verify Stripe transaction

### RLS Policies
- [ ] Run test suite
- [ ] All tests pass
- [ ] No permission leaks

---

## 🔧 Troubleshooting

### Command Palette Not Opening
- Check keyboard shortcut conflicts
- Verify employee is authenticated
- Check browser console for errors

### Offline Sync Not Working
- Verify Service Worker registered: `navigator.serviceWorker.controller`
- Check IndexedDB: Open DevTools → Application → IndexedDB
- View pending items at `/employee/sync`

### Refund Processing Failed
- Check Stripe configuration
- Verify payment intent exists
- Review error message in UI
- Check server logs for details

### RLS Tests Failing
- Verify database migrations applied
- Check test user credentials
- Ensure test data cleanup runs
- Review RLS policies in Supabase dashboard

---

## 📦 Environment Variables

Required for full functionality:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Stripe (for refund processing)
STRIPE_SECRET_KEY=

# Email (for notifications)
RESEND_API_KEY=
```

---

## 🚦 Status Indicators

### Command Palette
- **Open**: Visible modal with search input
- **Loading**: Spinner during search
- **Empty**: "No commands found" message

### Offline Mode
- **Online**: Green dot, no pending items
- **Pending**: Blue badge with count
- **Syncing**: Animated spinner

### Refund Status
- **Pending**: Yellow badge with clock icon
- **Approved**: Green badge with checkmark
- **Processed**: Blue badge with dollar icon
- **Rejected**: Red badge with X icon
- **Failed**: Red badge with X icon

---

## 💡 Pro Tips

1. **Command Palette**: Type partial words for faster search (e.g., "cust" finds customers)
2. **Offline Mode**: Load bookings before going to low-signal areas
3. **Refunds**: Use "pending" filter to see items requiring action
4. **Testing**: Run RLS tests after any permission changes

---

## 📞 Support

For issues or questions:
1. Check browser console for errors
2. Review server logs
3. Verify database migrations applied
4. Test with different roles/permissions

---

**Last Updated**: December 2024
**Version**: 1.0.0 (100% Complete)
