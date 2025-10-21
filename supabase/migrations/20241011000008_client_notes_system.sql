-- Client Notes System
-- Comprehensive notes tracking for client interactions

-- Create client_notes table
CREATE TABLE IF NOT EXISTS client_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    note TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_client_notes_client_id ON client_notes (
    client_id
);
CREATE INDEX IF NOT EXISTS idx_client_notes_created_by ON client_notes (
    created_by
);
CREATE INDEX IF NOT EXISTS idx_client_notes_created_at ON client_notes (
    created_at DESC
);

-- Add RLS policies
ALTER TABLE client_notes ENABLE ROW LEVEL SECURITY;

-- Employees can view all notes for clients they have access to
CREATE POLICY "Employees can view client notes"
ON client_notes
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE employees.email = auth.jwt() ->> 'email'
    )
);

-- Employees can create notes for clients
CREATE POLICY "Employees can create client notes"
ON client_notes
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM employees
        WHERE
            employees.email = auth.jwt() ->> 'email'
            AND employees.id = client_notes.created_by
    )
);

-- Employees can delete any client notes
CREATE POLICY "Employees can delete client notes"
ON client_notes
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM employees
        WHERE employees.email = auth.jwt() ->> 'email'
    )
);

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION update_client_notes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER client_notes_updated_at
BEFORE UPDATE ON client_notes
FOR EACH ROW
EXECUTE FUNCTION update_client_notes_updated_at();

-- Add comments
COMMENT ON TABLE client_notes IS 'Notes and interactions tracking for clients';
COMMENT ON COLUMN client_notes.client_id IS 'Reference to the customer';
COMMENT ON COLUMN client_notes.note IS 'Note content';
COMMENT ON COLUMN client_notes.created_by IS 'Employee who created the note';
COMMENT ON COLUMN client_notes.created_at IS 'When the note was created';
COMMENT ON COLUMN client_notes.updated_at IS 'When the note was last updated';
