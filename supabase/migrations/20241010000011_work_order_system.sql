-- =====================================================
-- Work Order System Migration
-- Job completion tracking with parts, labor, and photos
-- =====================================================

-- Enhance work_history table
ALTER TABLE work_history ADD COLUMN IF NOT EXISTS job_number TEXT UNIQUE;
ALTER TABLE work_history ADD COLUMN IF NOT EXISTS status TEXT CHECK (
    status IN ('scheduled', 'in_progress', 'completed', 'cancelled')
) DEFAULT 'scheduled';
ALTER TABLE work_history ADD COLUMN IF NOT EXISTS start_time TIMESTAMPTZ;
ALTER TABLE work_history ADD COLUMN IF NOT EXISTS end_time TIMESTAMPTZ;
ALTER TABLE work_history ADD COLUMN IF NOT EXISTS technician_notes TEXT;
ALTER TABLE work_history ADD COLUMN IF NOT EXISTS customer_signature_url TEXT;
ALTER TABLE work_history ADD COLUMN IF NOT EXISTS customer_satisfaction_rating INTEGER CHECK (
    customer_satisfaction_rating >= 1 AND customer_satisfaction_rating <= 5
);

-- Create work order parts table
CREATE TABLE IF NOT EXISTS work_order_parts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_history_id UUID REFERENCES work_history (id) ON DELETE CASCADE,
    part_name TEXT NOT NULL,
    part_number TEXT,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_cost DECIMAL(10, 2) NOT NULL,
    total_cost DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create work order labor table
CREATE TABLE IF NOT EXISTS work_order_labor (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_history_id UUID REFERENCES work_history (id) ON DELETE CASCADE,
    technician_id UUID REFERENCES employees (id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    hours DECIMAL(5, 2) NOT NULL,
    hourly_rate DECIMAL(10, 2) NOT NULL,
    total_cost DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create work order photos table
CREATE TABLE IF NOT EXISTS work_order_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_history_id UUID REFERENCES work_history (id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    caption TEXT,
    taken_at TIMESTAMPTZ DEFAULT now(),
    uploaded_by UUID REFERENCES employees (id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Function to generate job number
CREATE OR REPLACE FUNCTION generate_job_number()
RETURNS TEXT AS $$
DECLARE
  date_str TEXT;
  next_number INTEGER;
  job_number TEXT;
BEGIN
  date_str := TO_CHAR(CURRENT_DATE, 'YYYYMMDD');

  SELECT COALESCE(MAX(CAST(SUBSTRING(job_number FROM 10) AS INTEGER)), 0) + 1
  INTO next_number
  FROM work_history
  WHERE job_number LIKE date_str || '-%';

  job_number := date_str || '-' || LPAD(next_number::TEXT, 3, '0');

  RETURN job_number;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate job number
CREATE OR REPLACE FUNCTION set_job_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.job_number IS NULL THEN
    NEW.job_number := generate_job_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_job_number ON work_history;
CREATE TRIGGER trigger_set_job_number
BEFORE INSERT ON work_history
FOR EACH ROW
EXECUTE FUNCTION set_job_number();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_work_history_job_number ON work_history (
    job_number
);
CREATE INDEX IF NOT EXISTS idx_work_history_status ON work_history (status);
CREATE INDEX IF NOT EXISTS idx_work_history_start_time ON work_history (
    start_time
);
CREATE INDEX IF NOT EXISTS idx_work_order_parts_work_history_id ON work_order_parts (
    work_history_id
);
CREATE INDEX IF NOT EXISTS idx_work_order_labor_work_history_id ON work_order_labor (
    work_history_id
);
CREATE INDEX IF NOT EXISTS idx_work_order_labor_technician_id ON work_order_labor (
    technician_id
);
CREATE INDEX IF NOT EXISTS idx_work_order_photos_work_history_id ON work_order_photos (
    work_history_id
);

-- RLS Policies
ALTER TABLE work_order_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_order_labor ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_order_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS service_role_all ON work_order_parts;
CREATE POLICY service_role_all ON work_order_parts FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON work_order_labor;
CREATE POLICY service_role_all ON work_order_labor FOR ALL TO service_role USING (
    true
);

DROP POLICY IF EXISTS service_role_all ON work_order_photos;
CREATE POLICY service_role_all ON work_order_photos FOR ALL TO service_role USING (
    true
);

-- Analyze tables
ANALYZE work_history;
ANALYZE work_order_parts;
ANALYZE work_order_labor;
ANALYZE work_order_photos;
