# RLS Policy Test Suite

Automated tests for Row Level Security (RLS) policies across all database tables.

## Overview

This test suite validates that all RLS policies work correctly for different user roles:
- **Customers** - Can only view/update their own data
- **Technicians** - Can view their assigned bookings and other employees
- **Dispatchers** - Can view all bookings and manage schedules
- **Admin** - Full access to manage most resources
- **CEO** - Full access including sensitive settings like discount codes

## Running Tests

```bash
# Run all RLS tests
npm run test:rls

# Run with coverage
npm run test:coverage tests/rls-policies.test.ts

# Run in watch mode
npm run test:watch tests/rls-policies.test.ts
```

## Test Setup

Before running tests, ensure you have:

1. **Environment Variables** set in `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

2. **Test Users** - The test suite automatically creates test users for each role and cleans them up after tests complete.

3. **Database** - Tests run against your Supabase database. Use a separate project/schema for testing to avoid affecting production data.

## Test Coverage

### Tables Tested

- ✅ **customers** - Customer self-service and employee access
- ✅ **bookings** - Customer bookings, technician assignments, dispatcher management
- ✅ **invoices** - Customer billing, employee access
- ✅ **employees** - Employee management, role-based access
- ✅ **payments** - Payment viewing and management
- ✅ **discount_codes** - Admin/CEO discount management, employee viewing

### Additional tables to add:
- customer_equipment
- service_areas
- technician_availability
- customer_communications
- equipment_manufacturers
- dunning_emails
- customer_discount_assignments
- discount_code_usage
- audit_logs
- compliance_records

## Test Pattern

Each table follows this test pattern:

```typescript
describe('table_name RLS', () => {
  test('users can view their own data', async () => { ... });
  test('users cannot view other users data', async () => { ... });
  test('users can update their own data', async () => { ... });
  test('employees can view all data', async () => { ... });
  test('admin can create/update/delete', async () => { ... });
});
```

## Adding New Tests

To add tests for a new table:

1. Add test data creation in `beforeAll`:
```typescript
let testRecordId: string;

beforeAll(async () => {
  const { data } = await adminClient
    .from('your_table')
    .insert({ /* test data */ })
    .select()
    .single();
  testRecordId = data!.id;
});
```

2. Add cleanup in `afterAll`:
```typescript
afterAll(async () => {
  await adminClient.from('your_table').delete().eq('id', testRecordId);
});
```

3. Add test cases for each role and operation (SELECT, INSERT, UPDATE, DELETE)

## Test Users

The suite creates the following test users:

| Role | Email | Access Level |
|------|-------|-------------|
| Customer | test-customer@example.com | Own data only |
| Technician | test-technician@example.com | Assigned bookings + employees |
| Dispatcher | test-dispatcher@example.com | All bookings + scheduling |
| Admin | test-admin@example.com | Most resources |
| CEO | test-ceo@example.com | All resources |

## Best Practices

1. **Isolation** - Each test should be independent
2. **Cleanup** - Always clean up test data in `afterAll`
3. **Assertions** - Test both success and failure cases
4. **Roles** - Test all relevant roles for each table
5. **Operations** - Test all CRUD operations (SELECT, INSERT, UPDATE, DELETE)

## Troubleshooting

### Tests failing with "Unauthorized"
- Check that RLS policies are enabled on the table
- Verify test user has correct role set
- Ensure employee status is 'active'

### Tests timing out
- Check database connection
- Verify Supabase credentials
- Ensure test cleanup is working

### Cleanup errors
- Check foreign key constraints
- Delete in correct order (children before parents)
- Use `CASCADE` delete where appropriate

## CI/CD Integration

Add to your CI pipeline:

```yaml
- name: Run RLS Tests
  run: npm run test:rls
  env:
    NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
    NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
    SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_KEY }}
```

## References

- [Supabase RLS Documentation](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL RLS Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [Jest Testing Framework](https://jestjs.io/)
