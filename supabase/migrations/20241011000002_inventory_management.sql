-- =====================================================
-- Inventory Management System
-- Version 6.0 Feature Addition
-- =====================================================

-- Warehouse/Storage locations
CREATE TABLE IF NOT EXISTS inventory_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    location_type TEXT NOT NULL CHECK (location_type IN (
        'warehouse', 'truck', 'office', 'supplier', 'customer_site'
    )),
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    contact_person TEXT,
    contact_phone TEXT,
    is_active BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Inventory items (actual physical stock)
CREATE TABLE IF NOT EXISTS inventory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    equipment_id UUID REFERENCES equipment (id), -- links to product catalog
    sku TEXT UNIQUE,
    barcode TEXT UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL CHECK (category IN (
        'hvac_unit', 'furnace', 'ac', 'heat_pump', 'mini_split',
        'thermostat', 'humidifier', 'dehumidifier', 'air_purifier',
        'part', 'filter', 'refrigerant', 'tool', 'supply', 'other'
    )),
    unit_of_measure TEXT DEFAULT 'each' CHECK (unit_of_measure IN (
        'each', 'box', 'case', 'pound', 'gallon', 'foot', 'pair', 'set'
    )),
    -- trigger reorder when qty drops below this
    reorder_point INTEGER DEFAULT 5,
    reorder_quantity INTEGER DEFAULT 10, -- how many to order
    min_stock_level INTEGER DEFAULT 0,
    max_stock_level INTEGER,
    unit_cost DECIMAL(10, 2) NOT NULL DEFAULT 0,
    selling_price DECIMAL(10, 2),
    supplier_id UUID REFERENCES suppliers (id),
    supplier_part_number TEXT,
    lead_time_days INTEGER DEFAULT 7,
    is_serialized BOOLEAN DEFAULT false, -- track individual serial numbers
    is_active BOOLEAN DEFAULT true,
    discontinued_at TIMESTAMPTZ,
    image_url TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Stock levels by location
CREATE TABLE IF NOT EXISTS inventory_stock (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES inventory_items (id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES inventory_locations (
        id
    ) ON DELETE CASCADE,
    quantity_on_hand INTEGER NOT NULL DEFAULT 0,
    quantity_allocated INTEGER NOT NULL DEFAULT 0, -- reserved for jobs
    quantity_available INTEGER GENERATED ALWAYS AS (
        quantity_on_hand - quantity_allocated
    ) STORED,
    quantity_on_order INTEGER DEFAULT 0,
    last_counted_at TIMESTAMPTZ,
    last_counted_by UUID REFERENCES employees (id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (item_id, location_id)
);

-- Individual serial number tracking
CREATE TABLE IF NOT EXISTS inventory_serial_numbers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES inventory_items (id) ON DELETE CASCADE,
    serial_number TEXT NOT NULL UNIQUE,
    status TEXT DEFAULT 'in_stock' CHECK (status IN (
        'in_stock',
        'allocated',
        'installed',
        'returned',
        'defective',
        'warranty_claim'
    )),
    location_id UUID REFERENCES inventory_locations (id),
    purchase_date DATE,
    purchase_price DECIMAL(10, 2),
    warranty_expires_at DATE,
    allocated_to_booking_id UUID REFERENCES bookings (id),
    installed_at_customer_id UUID REFERENCES customers (id),
    installed_at_equipment_id UUID REFERENCES customer_equipment (id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Purchase orders to suppliers
CREATE TABLE IF NOT EXISTS purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    po_number TEXT UNIQUE NOT NULL,
    supplier_id UUID NOT NULL REFERENCES suppliers (id),
    order_date DATE NOT NULL DEFAULT current_date,
    expected_delivery_date DATE,
    actual_delivery_date DATE,
    status TEXT DEFAULT 'draft' CHECK (status IN (
        'draft',
        'sent',
        'confirmed',
        'partially_received',
        'received',
        'cancelled'
    )),
    subtotal DECIMAL(10, 2) DEFAULT 0,
    tax DECIMAL(10, 2) DEFAULT 0,
    shipping DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) DEFAULT 0,
    ordered_by UUID REFERENCES employees (id),
    shipping_address TEXT,
    shipping_city TEXT,
    shipping_state TEXT,
    shipping_zip TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Purchase order line items
CREATE TABLE IF NOT EXISTS purchase_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    po_id UUID NOT NULL REFERENCES purchase_orders (id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES inventory_items (id),
    quantity_ordered INTEGER NOT NULL,
    quantity_received INTEGER DEFAULT 0,
    unit_price DECIMAL(10, 2) NOT NULL,
    line_total DECIMAL(10, 2) GENERATED ALWAYS AS (
        quantity_ordered * unit_price
    ) STORED,
    expected_delivery_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Inventory transactions (audit trail)
CREATE TABLE IF NOT EXISTS inventory_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES inventory_items (id) ON DELETE CASCADE,
    location_id UUID REFERENCES inventory_locations (id),
    transaction_type TEXT NOT NULL CHECK (transaction_type IN (
        'purchase', 'sale', 'transfer', 'adjustment', 'return',
        'installation', 'theft_loss', 'damaged', 'cycle_count'
    )),
    quantity_change INTEGER NOT NULL, -- positive = in, negative = out
    quantity_before INTEGER,
    quantity_after INTEGER,
    unit_cost DECIMAL(10, 2),
    reference_type TEXT, -- 'purchase_order', 'work_order', 'booking', etc
    reference_id UUID,
    reason TEXT,
    performed_by UUID REFERENCES employees (id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Stock alerts and notifications
CREATE TABLE IF NOT EXISTS inventory_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES inventory_items (id) ON DELETE CASCADE,
    alert_type TEXT NOT NULL CHECK (alert_type IN (
        'low_stock', 'out_of_stock', 'overstock', 'expiring_soon',
        'slow_moving', 'reorder_needed'
    )),
    severity TEXT DEFAULT 'info' CHECK (
        severity IN ('info', 'warning', 'critical')
    ),
    message TEXT NOT NULL,
    threshold_value INTEGER,
    current_value INTEGER,
    is_resolved BOOLEAN DEFAULT false,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES employees (id),
    notified_employees UUID [], -- array of employee IDs
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Inventory cycle counts (physical counts)
CREATE TABLE IF NOT EXISTS inventory_cycle_counts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL REFERENCES inventory_locations (id),
    count_date DATE NOT NULL DEFAULT current_date,
    status TEXT DEFAULT 'in_progress' CHECK (status IN (
        'scheduled', 'in_progress', 'completed', 'cancelled'
    )),
    counted_by UUID REFERENCES employees (id),
    items_counted INTEGER DEFAULT 0,
    items_with_discrepancy INTEGER DEFAULT 0,
    total_discrepancy_value DECIMAL(10, 2) DEFAULT 0,
    notes TEXT,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Individual count lines
CREATE TABLE IF NOT EXISTS inventory_cycle_count_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cycle_count_id UUID NOT NULL REFERENCES inventory_cycle_counts (
        id
    ) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES inventory_items (id),
    location_id UUID NOT NULL REFERENCES inventory_locations (id),
    expected_quantity INTEGER NOT NULL,
    counted_quantity INTEGER NOT NULL,
    discrepancy INTEGER GENERATED ALWAYS AS (
        counted_quantity - expected_quantity
    ) STORED,
    discrepancy_value DECIMAL(10, 2),
    reason_code TEXT CHECK (reason_code IN (
        'shrinkage', 'damage', 'miscount', 'system_error', 'theft', 'other'
    )),
    notes TEXT,
    counted_at TIMESTAMPTZ DEFAULT now(),
    counted_by UUID REFERENCES employees (id)
);

-- Stock transfers between locations
CREATE TABLE IF NOT EXISTS inventory_transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transfer_number TEXT UNIQUE NOT NULL,
    from_location_id UUID NOT NULL REFERENCES inventory_locations (id),
    to_location_id UUID NOT NULL REFERENCES inventory_locations (id),
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'in_transit', 'received', 'cancelled'
    )),
    requested_by UUID REFERENCES employees (id),
    approved_by UUID REFERENCES employees (id),
    shipped_by UUID REFERENCES employees (id),
    received_by UUID REFERENCES employees (id),
    transfer_date DATE DEFAULT current_date,
    expected_arrival_date DATE,
    actual_arrival_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Transfer line items
CREATE TABLE IF NOT EXISTS inventory_transfer_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transfer_id UUID NOT NULL REFERENCES inventory_transfers (
        id
    ) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES inventory_items (id),
    quantity_requested INTEGER NOT NULL,
    quantity_shipped INTEGER DEFAULT 0,
    quantity_received INTEGER DEFAULT 0,
    serial_numbers TEXT [], -- array of serial numbers
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_inventory_items_equipment_id ON inventory_items (
    equipment_id
);
CREATE INDEX IF NOT EXISTS idx_inventory_items_sku ON inventory_items (sku);
CREATE INDEX IF NOT EXISTS idx_inventory_items_category ON inventory_items (
    category
);
CREATE INDEX IF NOT EXISTS idx_inventory_items_supplier_id ON inventory_items (
    supplier_id
);
CREATE INDEX IF NOT EXISTS idx_inventory_stock_item_id ON inventory_stock (
    item_id
);
CREATE INDEX IF NOT EXISTS idx_inventory_stock_location_id ON inventory_stock (
    location_id
);
CREATE INDEX IF NOT EXISTS idx_inventory_serial_numbers_item_id ON inventory_serial_numbers (
    item_id
);
CREATE INDEX IF NOT EXISTS idx_inventory_serial_numbers_serial ON inventory_serial_numbers (
    serial_number
);
CREATE INDEX IF NOT EXISTS idx_inventory_serial_numbers_status ON inventory_serial_numbers (
    status
);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier_id ON purchase_orders (
    supplier_id
);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders (
    status
);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_date ON purchase_orders (
    order_date
);
CREATE INDEX IF NOT EXISTS idx_po_items_po_id ON purchase_order_items (po_id);
CREATE INDEX IF NOT EXISTS idx_po_items_item_id ON purchase_order_items (
    item_id
);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_item_id ON inventory_transactions (
    item_id
);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_type ON inventory_transactions (
    transaction_type
);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_created ON inventory_transactions (
    created_at
);
CREATE INDEX IF NOT EXISTS idx_inventory_alerts_item_id ON inventory_alerts (
    item_id
);
CREATE INDEX IF NOT EXISTS idx_inventory_alerts_resolved ON inventory_alerts (
    is_resolved
);
CREATE INDEX IF NOT EXISTS idx_cycle_counts_location_id ON inventory_cycle_counts (
    location_id
);
CREATE INDEX IF NOT EXISTS idx_cycle_counts_status ON inventory_cycle_counts (
    status
);
CREATE INDEX IF NOT EXISTS idx_transfers_from_location ON inventory_transfers (
    from_location_id
);
CREATE INDEX IF NOT EXISTS idx_transfers_to_location ON inventory_transfers (
    to_location_id
);
CREATE INDEX IF NOT EXISTS idx_transfers_status ON inventory_transfers (status);

-- Triggers
CREATE TRIGGER update_inventory_locations_updated_at
BEFORE UPDATE ON inventory_locations
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_inventory_items_updated_at
BEFORE UPDATE ON inventory_items
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_inventory_stock_updated_at
BEFORE UPDATE ON inventory_stock
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_inventory_serial_numbers_updated_at
BEFORE UPDATE ON inventory_serial_numbers
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_purchase_orders_updated_at
BEFORE UPDATE ON purchase_orders
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_inventory_cycle_counts_updated_at
BEFORE UPDATE ON inventory_cycle_counts
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

CREATE TRIGGER update_inventory_transfers_updated_at
BEFORE UPDATE ON inventory_transfers
FOR EACH ROW EXECUTE FUNCTION update_customer_portal_updated_at();

-- Auto-generate PO numbers
CREATE OR REPLACE FUNCTION generate_po_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.po_number IS NULL THEN
    NEW.po_number := 'PO-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' ||
                     LPAD(NEXTVAL('po_number_seq')::TEXT, 4, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS po_number_seq START 1;

CREATE TRIGGER auto_generate_po_number
BEFORE INSERT ON purchase_orders
FOR EACH ROW EXECUTE FUNCTION generate_po_number();

-- Auto-generate transfer numbers
CREATE OR REPLACE FUNCTION generate_transfer_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.transfer_number IS NULL THEN
    NEW.transfer_number := 'TRF-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' ||
                           LPAD(NEXTVAL('transfer_number_seq')::TEXT, 4, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS transfer_number_seq START 1;

CREATE TRIGGER auto_generate_transfer_number
BEFORE INSERT ON inventory_transfers
FOR EACH ROW EXECUTE FUNCTION generate_transfer_number();

-- Function to check for low stock and create alerts
CREATE OR REPLACE FUNCTION check_low_stock_alerts()
RETURNS VOID AS $$
BEGIN
  -- Create low stock alerts
  INSERT INTO inventory_alerts (item_id, alert_type, severity, message, threshold_value, current_value)
  SELECT
    ii.id,
    'low_stock',
    CASE
      WHEN SUM(ist.quantity_available) = 0 THEN 'critical'
      WHEN SUM(ist.quantity_available) <= ii.reorder_point / 2 THEN 'warning'
      ELSE 'info'
    END,
    'Low stock alert: ' || ii.name || ' has only ' || SUM(ist.quantity_available) || ' units available',
    ii.reorder_point,
    SUM(ist.quantity_available)
  FROM inventory_items ii
  JOIN inventory_stock ist ON ii.id = ist.item_id
  WHERE ii.is_active = true
    AND SUM(ist.quantity_available) <= ii.reorder_point
    AND NOT EXISTS (
      SELECT 1 FROM inventory_alerts ia
      WHERE ia.item_id = ii.id
        AND ia.alert_type = 'low_stock'
        AND ia.is_resolved = false
    )
  GROUP BY ii.id, ii.name, ii.reorder_point;
END;
$$ LANGUAGE plpgsql;

-- Function to get inventory valuation
CREATE OR REPLACE FUNCTION get_inventory_valuation(
    p_location_id UUID DEFAULT null
)
RETURNS TABLE (
    total_value DECIMAL,
    total_items INTEGER,
    total_quantity INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(ist.quantity_on_hand * ii.unit_cost), 0) as total_value,
    COUNT(DISTINCT ii.id)::INTEGER as total_items,
    COALESCE(SUM(ist.quantity_on_hand), 0)::INTEGER as total_quantity
  FROM inventory_stock ist
  JOIN inventory_items ii ON ist.item_id = ii.id
  WHERE p_location_id IS NULL OR ist.location_id = p_location_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get items needing reorder
CREATE OR REPLACE FUNCTION get_items_needing_reorder()
RETURNS TABLE (
    item_id UUID,
    item_name TEXT,
    sku TEXT,
    current_stock INTEGER,
    reorder_point INTEGER,
    reorder_quantity INTEGER,
    supplier_id UUID,
    supplier_name TEXT,
    estimated_cost DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ii.id,
    ii.name,
    ii.sku,
    SUM(ist.quantity_available)::INTEGER as current_stock,
    ii.reorder_point,
    ii.reorder_quantity,
    ii.supplier_id,
    s.company_name,
    (ii.reorder_quantity * ii.unit_cost) as estimated_cost
  FROM inventory_items ii
  JOIN inventory_stock ist ON ii.id = ist.item_id
  LEFT JOIN suppliers s ON ii.supplier_id = s.id
  WHERE ii.is_active = true
  GROUP BY ii.id, ii.name, ii.sku, ii.reorder_point, ii.reorder_quantity,
           ii.supplier_id, s.company_name, ii.unit_cost
  HAVING SUM(ist.quantity_available) <= ii.reorder_point
  ORDER BY current_stock ASC;
END;
$$ LANGUAGE plpgsql;

-- Comments
COMMENT ON TABLE inventory_locations IS 'Physical storage locations (warehouses, trucks, etc)';
COMMENT ON TABLE inventory_items IS 'Product catalog for inventory tracking';
COMMENT ON TABLE inventory_stock IS 'Stock levels by location';
COMMENT ON TABLE inventory_serial_numbers IS 'Individual serial number tracking for serialized items';
COMMENT ON TABLE purchase_orders IS 'Purchase orders to suppliers';
COMMENT ON TABLE inventory_transactions IS 'Complete audit trail of all inventory movements';
COMMENT ON TABLE inventory_alerts IS 'Low stock and other inventory alerts';
COMMENT ON TABLE inventory_cycle_counts IS 'Physical inventory counts';
COMMENT ON TABLE inventory_transfers IS 'Stock transfers between locations';
