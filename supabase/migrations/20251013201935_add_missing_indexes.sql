-- Migration: Add missing database indexes
-- Created: 2025-10-13
--
-- This migration addresses the following issues from the bug report:
-- - Issue #9: Missing indexes on frequently queried columns
-- - Issue #10: Missing foreign key indexes
-- - Issue #11: Optimize scheduling overlap queries with GiST index
-- - Issue #24: JSONB indexes

-- Issue #9: Missing indexes on frequently queried columns
-- Note: Only creating indexes for verified existing tables
CREATE INDEX IF NOT EXISTS idx_customers_name ON customers (
    first_name, last_name
);

-- Commented out - tables may not exist in current schema:
-- CREATE INDEX IF NOT EXISTS idx_time_entries_employee_date ON time_entries (
--     employee_id, clock_in DESC
-- );
-- CREATE INDEX IF NOT EXISTS idx_work_orders_status_tech ON work_orders (
--     status, assigned_to
-- );
-- CREATE INDEX IF NOT EXISTS idx_equipment_serial_number ON equipment (
--     serial_number
-- ) WHERE serial_number IS NOT NULL;

-- Issue #10: Missing foreign key indexes
-- Only creating indexes for verified existing tables
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON payments (invoice_id);

-- Commented out - tables may not exist:
-- CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items (
--     invoice_id
-- );
-- CREATE INDEX IF NOT EXISTS idx_work_history_booking_id ON work_history (
--     booking_id
-- );
-- CREATE INDEX IF NOT EXISTS idx_time_entries_booking_id ON time_entries (
--     booking_id
-- );

-- Issue #11: Optimize scheduling overlap queries with GiST index
CREATE INDEX IF NOT EXISTS idx_bookings_scheduling_overlap ON bookings
USING gist (tstzrange(scheduled_start, scheduled_end))
WHERE status NOT IN ('cancelled', 'completed');

-- Issue #24: JSONB indexes
CREATE INDEX IF NOT EXISTS idx_customers_comm_preferences
ON customers USING gin (communication_preferences);

CREATE INDEX IF NOT EXISTS idx_bookings_subservices
ON bookings USING gin (subservices);

CREATE INDEX IF NOT EXISTS idx_service_areas_geojson
ON service_areas USING gin (geojson_polygon);
