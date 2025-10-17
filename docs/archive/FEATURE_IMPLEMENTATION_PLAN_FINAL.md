# Feature Implementation Plan - Final Phase

## Completed ✅

1. **`.env` Formatting Guidelines**
   - Created comprehensive documentation: `docs/ENV_FORMATTING_GUIDELINES.md`
   - Created utility library: `src/lib/env-formatter.ts`

## Remaining Features (100% Implementation Required)

### 1. Employee Settings API - .env Integration

**File:** `src/app/api/employee/settings/api/[service]/route.ts`

**Requirements:**
- Auto-format all values using `env-formatter.ts`
- Write to `.env` file with proper quoting
- Remove inline comments
- Validate before writing

**Implementation:** See `scripts/update-employee-settings-api.ts`

---

### 2. Route Optimization 🚗

**Purpose:** Calculate optimal routes for technicians visiting multiple job sites

**Database Migration:** `supabase/migrations/20251015000008_route_optimization.sql`

**Tables:**
- `optimized_routes` - Store calculated route plans
- `route_waypoints` - Individual stops in a route
- `route_optimization_jobs` - Background job tracking

**API Endpoints:**
- `POST /api/employee/routes/optimize` - Calculate optimal route
- `GET /api/employee/routes` - List saved routes
- `GET /api/employee/routes/[id]` - Get route details
- `PUT /api/employee/routes/[id]` - Update route
- `DELETE /api/employee/routes/[id]` - Delete route

**UI Components:**
- `src/components/routes/RouteOptimizer.tsx`
- `src/components/routes/RouteMap.tsx`
- `src/app/employee/(authenticated)/routes/page.tsx`

**Integration:**
- Mapbox Directions API
- Google Maps Routes API (alternative)

---

### 3. Weather Integration ☁️

**Purpose:** Service planning alerts based on weather conditions

**Database Migration:** `supabase/migrations/20251015000009_weather_integration.sql`

**Tables:**
- `weather_alerts` - Store weather warnings
- `weather_impact_log` - Track weather impact on bookings
- `service_weather_preferences` - Which services can't be done in what weather

**API Endpoints:**
- `GET /api/weather/current` - Current weather for service area
- `GET /api/weather/forecast` - 7-day forecast
- `POST /api/weather/alerts` - Create weather alert
- `GET /api/weather/impact` - Get bookings affected by weather

**UI Components:**
- `src/components/weather/WeatherWidget.tsx`
- `src/components/weather/WeatherAlerts.tsx`
- `src/components/weather/ServiceImpactPanel.tsx`

**Integration:**
- OpenWeather API
- Weather.gov API (backup)

---

### 4. Mapbox Visual Service Area Map 🗺️

**Purpose:** Visual, editable service area boundaries on map

**Database Migration:** `supabase/migrations/20251015000010_mapbox_service_areas.sql`

**Tables:**
- `service_area_polygons` - GeoJSON polygon data
- `service_area_zones` - Named zones with pricing tiers
- `service_area_coverage` - ZIP code coverage mapping

**API Endpoints:**
- `GET /api/service-areas/map` - Get all service areas as GeoJSON
- `POST /api/service-areas/polygon` - Create/update polygon
- `GET /api/service-areas/check` - Check if address is in service area
- `POST /api/service-areas/calculate-fee` - Calculate trip fee for address

**UI Components:**
- `src/components/maps/ServiceAreaEditor.tsx`
- `src/components/maps/ServiceAreaViewer.tsx`
- `src/components/maps/ZonePricingPanel.tsx`

**Integration:**
- Mapbox GL JS
- Mapbox Draw plugin
- Turf.js for geometric calculations

---

### 5. QuickBooks Sync 💼

**Purpose:** Two-way sync with QuickBooks Online

**Database Migration:** `supabase/migrations/20251015000011_quickbooks_sync.sql`

**Tables:**
- `quickbooks_sync_log` - Sync history
- `quickbooks_mappings` - Entity ID mappings (customer, invoice, etc.)
- `quickbooks_config` - OAuth tokens and settings

**API Endpoints:**
- `GET /api/integrations/quickbooks/auth` - OAuth flow start
- `GET /api/integrations/quickbooks/callback` - OAuth callback
- `POST /api/integrations/quickbooks/sync/customers` - Sync customers
- `POST /api/integrations/quickbooks/sync/invoices` - Sync invoices
- `POST /api/integrations/quickbooks/sync/payments` - Sync payments
- `GET /api/integrations/quickbooks/status` - Sync status

**UI Components:**
- `src/components/integrations/QuickBooksConnect.tsx`
- `src/components/integrations/QuickBooksSyncPanel.tsx`
- `src/app/employee/(authenticated)/integrations/quickbooks/page.tsx`

**Integration:**
- QuickBooks Online API v3
- OAuth 2.0
- Webhooks for real-time updates

---

### 6. Google Calendar Sync 📅

**Purpose:** Sync employee schedules with personal Google Calendar

**Database Migration:** `supabase/migrations/20251015000012_google_calendar_sync.sql`

**Tables:**
- `google_calendar_connections` - OAuth tokens per employee
- `calendar_sync_log` - Sync history
- `calendar_event_mappings` - Booking ID to Google Event ID

**API Endpoints:**
- `GET /api/integrations/google/auth` - OAuth flow start
- `GET /api/integrations/google/callback` - OAuth callback
- `POST /api/integrations/google/sync` - Manual sync trigger
- `GET /api/integrations/google/events` - List synced events
- `DELETE /api/integrations/google/disconnect` - Disconnect calendar

**UI Components:**
- `src/components/integrations/GoogleCalendarConnect.tsx`
- `src/components/integrations/CalendarSyncSettings.tsx`
- `src/app/employee/(authenticated)/integrations/calendar/page.tsx`

**Integration:**
- Google Calendar API v3
- OAuth 2.0
- Webhooks for two-way sync

---

### 7. Bulk Operations ⚡

**Purpose:** Mass operations on customers, bookings, and invoices

**Database Migration:** `supabase/migrations/20251015000013_bulk_operations.sql`

**Tables:**
- `bulk_operations` - Track bulk operation jobs
- `bulk_operation_items` - Individual items in bulk operation
- `bulk_operation_results` - Results/errors for each item

**API Endpoints:**
- `POST /api/bulk/email` - Send bulk emails
- `POST /api/bulk/tag` - Apply tags to multiple records
- `POST /api/bulk/export` - Export multiple records
- `POST /api/bulk/update` - Update multiple records
- `GET /api/bulk/operations` - List bulk operations
- `GET /api/bulk/operations/[id]` - Get operation status

**UI Components:**
- `src/components/bulk/BulkEmailComposer.tsx`
- `src/components/bulk/BulkTagEditor.tsx`
- `src/components/bulk/BulkExporter.tsx`
- `src/components/bulk/BulkOperationStatus.tsx`
- `src/app/employee/(authenticated)/bulk-operations/page.tsx`

**Features:**
- Background processing with progress tracking
- Error handling and retry logic
- CSV export
- Email templating
- Tag management

---

## Implementation Order

1. **Employee Settings API** (30 min) - Update to use env-formatter
2. **Mapbox Visual Service Areas** (2 hours) - Visual map editor
3. **Route Optimization** (3 hours) - Route planning
4. **Weather Integration** (2 hours) - Weather alerts
5. **Bulk Operations** (4 hours) - Mass operations
6. **QuickBooks Sync** (4 hours) - Accounting integration
7. **Google Calendar Sync** (3 hours) - Calendar integration

**Total Estimated Time:** 18-20 hours

---

## File Structure

```
src/
├── app/
│   ├── api/
│   │   ├── bulk/
│   │   │   ├── email/route.ts
│   │   │   ├── tag/route.ts
│   │   │   ├── export/route.ts
│   │   │   └── operations/
│   │   │       ├── route.ts
│   │   │       └── [id]/route.ts
│   │   ├── employee/
│   │   │   └── routes/
│   │   │       ├── optimize/route.ts
│   │   │       ├── route.ts
│   │   │       └── [id]/route.ts
│   │   ├── integrations/
│   │   │   ├── quickbooks/
│   │   │   │   ├── auth/route.ts
│   │   │   │   ├── callback/route.ts
│   │   │   │   └── sync/
│   │   │   │       ├── customers/route.ts
│   │   │   │       ├── invoices/route.ts
│   │   │   │       └── payments/route.ts
│   │   │   └── google/
│   │   │       ├── auth/route.ts
│   │   │       ├── callback/route.ts
│   │   │       └── sync/route.ts
│   │   ├── service-areas/
│   │   │   ├── map/route.ts
│   │   │   ├── polygon/route.ts
│   │   │   ├── check/route.ts
│   │   │   └── calculate-fee/route.ts
│   │   └── weather/
│   │       ├── current/route.ts
│   │       ├── forecast/route.ts
│   │       ├── alerts/route.ts
│   │       └── impact/route.ts
│   └── employee/(authenticated)/
│       ├── routes/page.tsx
│       ├── bulk-operations/page.tsx
│       └── integrations/
│           ├── quickbooks/page.tsx
│           └── calendar/page.tsx
├── components/
│   ├── bulk/
│   │   ├── BulkEmailComposer.tsx
│   │   ├── BulkTagEditor.tsx
│   │   ├── BulkExporter.tsx
│   │   └── BulkOperationStatus.tsx
│   ├── integrations/
│   │   ├── QuickBooksConnect.tsx
│   │   ├── QuickBooksSyncPanel.tsx
│   │   ├── GoogleCalendarConnect.tsx
│   │   └── CalendarSyncSettings.tsx
│   ├── maps/
│   │   ├── ServiceAreaEditor.tsx
│   │   ├── ServiceAreaViewer.tsx
│   │   └── ZonePricingPanel.tsx
│   ├── routes/
│   │   ├── RouteOptimizer.tsx
│   │   └── RouteMap.tsx
│   └── weather/
│       ├── WeatherWidget.tsx
│       ├── WeatherAlerts.tsx
│       └── ServiceImpactPanel.tsx
└── lib/
    ├── env-formatter.ts ✅
    ├── quickbooks.ts
    ├── google-calendar.ts
    ├── route-optimizer.ts
    └── weather-service.ts

supabase/migrations/
├── 20251015000008_route_optimization.sql
├── 20251015000009_weather_integration.sql
├── 20251015000010_mapbox_service_areas.sql
├── 20251015000011_quickbooks_sync.sql
├── 20251015000012_google_calendar_sync.sql
└── 20251015000013_bulk_operations.sql
```

---

## Environment Variables Required

Add to `.env`:

```bash
# =======================
# ROUTE OPTIMIZATION
# =======================

# Mapbox Directions API (already have MAPBOX_TOKEN)
MAPBOX_DIRECTIONS_PROFILE="driving-traffic"

# =======================
# WEATHER
# =======================

# OpenWeather API key
OPENWEATHER_API_KEY="your_api_key_here"

# Weather.gov (no key needed, but needs User-Agent)
WEATHER_GOV_USER_AGENT="(2SeasonsHVAC, contact@2seasonshvac.com)"

# =======================
# QUICKBOOKS
# =======================

QUICKBOOKS_CLIENT_ID="your_client_id"
QUICKBOOKS_CLIENT_SECRET="your_client_secret"
QUICKBOOKS_REDIRECT_URI="https://yourdomain.com/api/integrations/quickbooks/callback"
QUICKBOOKS_ENVIRONMENT="sandbox"
QUICKBOOKS_MINOR_VERSION="65"

# =======================
# GOOGLE CALENDAR
# =======================

GOOGLE_CALENDAR_CLIENT_ID="your_client_id.apps.googleusercontent.com"
GOOGLE_CALENDAR_CLIENT_SECRET="your_client_secret"
GOOGLE_CALENDAR_REDIRECT_URI="https://yourdomain.com/api/integrations/google/callback"

# =======================
# BULK OPERATIONS
# =======================

# Max items per bulk operation
BULK_OPERATION_MAX_ITEMS=1000

# Background job queue
BULK_OPERATION_QUEUE_URL="redis://localhost:6379"
```

---

## Testing Checklist

### Employee Settings API
- [ ] Settings written to .env with proper quoting
- [ ] No inline comments in generated .env
- [ ] Special characters properly escaped
- [ ] .env can be sourced in bash: `source .env`

### Route Optimization
- [ ] Can optimize route with multiple stops
- [ ] Route displayed on map with turn-by-turn
- [ ] Estimated time and distance shown
- [ ] Can save and load routes

### Weather Integration
- [ ] Current weather displayed for service area
- [ ] 7-day forecast shown
- [ ] Weather alerts created when severe weather detected
- [ ] Bookings flagged when weather unsuitable

### Mapbox Service Areas
- [ ] Can draw polygon on map
- [ ] Polygon saved to database
- [ ] Address checking works (in/out of area)
- [ ] Trip fee calculated based on distance

### QuickBooks Sync
- [ ] OAuth flow connects successfully
- [ ] Customers sync to QuickBooks
- [ ] Invoices sync to QuickBooks
- [ ] Payments sync to QuickBooks
- [ ] Webhooks receive QuickBooks updates

### Google Calendar Sync
- [ ] OAuth flow connects successfully
- [ ] Bookings appear in Google Calendar
- [ ] Calendar events sync back to bookings
- [ ] Two-way sync works (create/update/delete)

### Bulk Operations
- [ ] Can send bulk emails to 100+ customers
- [ ] Can apply tags to multiple customers
- [ ] Can export data to CSV
- [ ] Progress bar shows operation status
- [ ] Errors reported per-item

---

## Next Steps

1. Run migration scripts (in order 008-013)
2. Update `.env` with new API keys
3. Implement API endpoints (see individual feature sections)
4. Create UI components
5. Test each feature thoroughly
6. Deploy to production

---

**Created:** October 2025
**Status:** Ready for Implementation
**Priority:** HIGH - All features 100% completion required
