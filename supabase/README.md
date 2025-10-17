# 2 Seasons HVAC - Database Documentation

## Overview

This database schema supports a complete HVAC service management system with:
- Customer management with PII protection
- Technician scheduling and skills tracking
- Service area coverage with geocoding
- Booking/appointment system
- OTP-based verification
- Comprehensive audit logging

## Security Model

### Row Level Security (RLS)

All tables have RLS enabled. Access is controlled through:

1. **Service Role** - Full access for server-side API operations
2. **Authenticated Users** - Limited access to their own data
3. **Anonymous Users** - Read-only access to public data (service areas, technicians)

### Key Security Features

- **PII Protection**: Customer data only accessible via service role or by the customer themselves
- **OTP Codes**: No public access - server-side verification only
- **Rate Limiting**: Built-in protection against abuse
- **Audit Logging**: All changes to customers and bookings are logged
- **Data Masking**: Functions available for safe display of PII in logs/exports

## Tables

### customers

Stores customer information with consent tracking.

**Key Fields:**
- `first_name`, `last_name` - Required
- `email`, `phone` - At least one required
- `verified_email`, `verified_phone` - Verification status
- `opted_in_sms`, `opted_in_email`, `opted_in_marketing` - Consent flags
- `communication_preferences` - JSONB for detailed preferences

**Security:**
- RLS: Customers can only view/edit their own profile
- Service role has full access for admin operations
- Verification fields cannot be self-modified

**Constraints:**
- Email OR phone required
- Email must be valid format
- Phone must be E.164 format
- Soft delete support (`deleted_at`)

### addresses

Normalized address storage with geocoding support.

**Key Fields:**
- `customer_id` - Foreign key to customers
- `line1`, `line2`, `city`, `state`, `zip` - Address components
- `lat`, `lng` - Coordinates for mapping
- `location` - PostGIS geography point
- `validated` - Whether address has been geocoded/verified
- `is_primary` - Primary address flag

**Features:**
- Automatic location field update from lat/lng
- Spatial indexing for proximity queries
- Support for multiple addresses per customer

**Security:**
- RLS: Customers can only access their own addresses
- Service role has full access

### technicians

Staff management with scheduling and skills.

**Key Fields:**
- `first_name`, `last_name`, `email`, `phone`
- `role` - Enum: lead_technician, technician, apprentice, manager
- `skills` - Array of skills (e.g., ['heating', 'cooling'])
- `work_days` - Array of days available
- `work_start_time`, `work_end_time` - Daily schedule
- `max_daily_bookings` - Capacity limit
- `active` - Employment status

**Features:**
- Public view available (`public_technicians` view)
- Certification tracking
- Emergency availability flag

**Security:**
- RLS: Public can view active technicians (limited fields)
- Full details only via service role

### service_areas

Geographic service coverage with polygon support.

**Key Fields:**
- `name` - Area name (e.g., "Lake Geneva Region")
- `center_point` - PostGIS geography point
- `radius_miles` - Circular coverage radius
- `geometry` - PostGIS polygon for precise boundaries
- `geojson_polygon` - JSONB polygon data
- `active` - Whether area is currently serviced

**Features:**
- Spatial indexing for fast lookups
- Helper function: `is_address_in_service_area(lat, lng)`
- Support for multiple overlapping areas

**Security:**
- RLS: Public read access for active areas
- Service role for management

### approved_zips

ZIP code whitelist for service coverage.

**Key Fields:**
- `zip`, `city`, `state` - Geographic identifiers
- `service_area_id` - Link to service area
- `requires_travel_fee` - Whether additional fee applies
- `travel_fee_amount` - Fee amount if applicable
- `estimated_travel_time` - Minutes from main office

**Features:**
- Helper function: `is_zip_approved(zip)`
- CSV import/export support
- Fast lookup index on (zip, state)

**Security:**
- RLS: Public read access
- Service role for management

### bookings

Core appointment and job scheduling.

**Key Fields:**
- `customer_id`, `address_id` - Relationships
- `service_category` - Enum: heating, cooling, mini_split, etc.
- `subservices` - Array of specific services
- `scheduled_start`, `scheduled_end` - Time slot
- `tech_ids` - Array of assigned technician UUIDs
- `status` - Enum: pending, confirmed, in_progress, completed, cancelled, no_show
- `is_emergency` - Priority flag
- `estimated_cost`, `actual_cost` - Pricing

**Features:**
- Multi-technician support
- Helper function: `get_available_technicians(start, end, skills)`
- Automatic duration calculation
- Audit logging enabled

**Security:**
- RLS: Customers can view their own bookings
- Customers can only update pending bookings
- Service role has full access

### otp_codes

One-time password codes for verification.

**Key Fields:**
- `customer_lookup` - Email or phone to verify
- `channel` - Enum: sms, email
- `code_hash` - Bcrypt hash of the code
- `attempts` - Failed verification attempts
- `expires_at` - Expiration timestamp
- `consumed_at` - When code was used

**Features:**
- Max attempts protection (default: 3)
- Automatic cleanup of expired codes
- Rate limiting built-in

**Security:**
- **NO PUBLIC ACCESS** - Service role only
- All verification via server-side API
- Never return plaintext codes

## Helper Functions

### Spatial Queries

```sql
-- Check if coordinates are in service area
SELECT is_address_in_service_area(43.0, -88.0);

-- Check if ZIP is approved
SELECT is_zip_approved('53184');
```

### Technician Availability

```sql
-- Get available techs for time slot with required skills
SELECT * FROM get_available_technicians(
  '2024-10-10 09:00:00',
  '2024-10-10 11:00:00',
  ARRAY['heating', 'mini_split']
);
```

### Data Masking

```sql
-- Mask PII for display
SELECT
  mask_email('user@example.com'),  -- us***@example.com
  mask_phone('+12625551234');      -- ***-***-1234
```

## API Integration

### Using Service Role (Server-Side Only)

```typescript
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { customers, bookings } from '@/lib/db-helpers';

// In an API route
export async function POST(req: Request) {
  // Find or create customer
  const customer = await customers.upsert({
    first_name: 'John',
    last_name: 'Doe',
    email: 'john@example.com',
    phone: '+12625551234',
  });

  // Create booking
  const booking = await bookings.create({
    customer_id: customer.id,
    service_category: 'heating',
    scheduled_start: '2024-10-10T09:00:00Z',
    scheduled_end: '2024-10-10T11:00:00Z',
    is_emergency: false,
  });

  return Response.json({ success: true, booking });
}
```

### CSV Operations

```typescript
import { zipCodeCSV } from '@/lib/csv-utils';

// Export ZIPs
const csv = await zipCodeCSV.export({ state: 'WI' });

// Import ZIPs
const result = await zipCodeCSV.import(csvContent);
console.log(`Imported: ${result.imported}, Errors: ${result.errors.length}`);

// Generate template
const template = zipCodeCSV.template();
```

## Running Migrations

### Using Supabase CLI

```bash
# Install Supabase CLI
npm install -g supabase

# Link project
supabase link --project-ref <your-project-ref>

# Run migrations
supabase db push

# OR manually via Supabase Dashboard:
# 1. Copy contents of migration files
# 2. Paste into SQL Editor
# 3. Execute in order (001_init_schema, then 002_rls_policies)
```

### Post-Migration Checklist

- [ ] Verify all tables created
- [ ] Confirm RLS enabled on all tables
- [ ] Test service role access via API
- [ ] Test anon access (should be restricted)
- [ ] Import initial approved ZIPs
- [ ] Create initial service areas
- [ ] Add technicians

## Environment Variables

Required in `.env.local`:

```bash
# Public (safe to expose)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Private (server-side only)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Optional
MAPBOX_TOKEN=your-mapbox-token
```

## Maintenance

### Scheduled Tasks

Set up Supabase Edge Functions or cron jobs for:

```sql
-- Cleanup expired OTPs (daily)
SELECT cleanup_expired_otps();

-- Cleanup rate limit logs (daily)
SELECT cleanup_rate_limit_log();

-- Cleanup old audit logs (weekly)
DELETE FROM audit_log WHERE changed_at < NOW() - INTERVAL '90 days';
```

### Backup Strategy

1. Enable Point-in-Time Recovery (PITR) in Supabase
2. Weekly full backups
3. Export critical data (customers, bookings) monthly

### Monitoring

Key metrics to track:
- Failed OTP attempts (potential abuse)
- Rate limit hits
- RLS policy violations (check logs)
- Booking creation rate
- Average response time for spatial queries

## Schema Evolution

When adding new fields:

1. Create new migration file: `supabase/migrations/YYYYMMDD_description.sql`
2. Add new columns with appropriate constraints
3. Update RLS policies if needed
4. Update TypeScript types
5. Update helper functions
6. Test migration in staging first

## Troubleshooting

### RLS Errors

If getting "permission denied" errors:

1. Verify RLS is enabled: `SELECT tablename FROM pg_tables WHERE rowsecurity = true;`
2. Check service role key is used in API routes
3. Verify JWT claims in policies match your auth setup

### Performance Issues

If queries are slow:

1. Check indexes: `SELECT * FROM pg_indexes WHERE tablename = 'your_table';`
2. Analyze query plans: `EXPLAIN ANALYZE SELECT ...`
3. Consider adding indexes on frequently filtered columns
4. Use materialized views for complex aggregations

### Data Integrity

If encountering constraint violations:

1. Check foreign key relationships
2. Verify enum values match schema
3. Ensure required fields are provided
4. Check for unique constraint conflicts

## Support

For issues with:
- **Schema/Migrations**: Check Supabase logs and pg_catalog
- **RLS Policies**: Test with `psql` using different roles
- **Helpers**: Check function definitions in `information_schema.routines`
- **Performance**: Use `pg_stat_statements` extension

## Version History

- **v1.0.0** (2024-10-09) - Initial schema with customers, technicians, bookings, service areas, approved ZIPs, OTP codes
