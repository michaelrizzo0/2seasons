import type { Json } from './database';

// Employee System Type Definitions

export type EmployeePosition =
  | 'ceo'
  | 'manager'
  | 'secretary'
  | 'hvac_tech'
  | 'apprentice'
  | 'admin';

export type PermissionLevel = 'none' | 'read' | 'write' | 'admin';

export type TimeOffStatus = 'pending' | 'approved' | 'denied' | 'cancelled';

export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'financed' | 'check_pending';

export type AuditAction = 'create' | 'update' | 'delete' | 'login' | 'logout' | 'view';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Employee {
  id: string;
  technician_id?: string;

  // Personal Information
  first_name: string;
  last_name: string;
  email: string;
  phone: string;

  // Address
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip?: string;

  // Authentication
  password_hash?: string;
  password_reset_token?: string;
  password_reset_expires?: string;
  last_login_at?: string;

  // Position & Management
  position: EmployeePosition;
  manager_id?: string;
  manager?: Employee;

  // Profile
  profile_picture_url?: string;
  bio?: string;

  // Banking (encrypted)
  bank_account_number_encrypted?: string;
  bank_routing_number_encrypted?: string;
  bank_name?: string;

  // Employment Details
  hire_date: string;
  employment_type: string;
  hourly_rate?: number;
  salary?: number;

  // Time Off
  pto_hours_available: number;
  pto_hours_used: number;
  sick_hours_available: number;
  sick_hours_used: number;

  // Status
  active: boolean;
  termination_date?: string;
  termination_reason?: string;

  // Preferences
  theme: ThemePreference;
  notification_preferences: {
    email: boolean;
    sms: boolean;
    push: boolean;
  };

  // Timestamps
  created_at: string;
  updated_at: string;
  deleted_at?: string;

  // Relations
  permissions?: EmployeePermissions;
}

export interface EmployeePermissions {
  id: string;
  employee_id: string;

  // Module Access
  calendar_access: PermissionLevel;
  client_database_access: PermissionLevel;
  equipment_database_access: PermissionLevel;
  supplier_database_access: PermissionLevel;
  employee_management_access: PermissionLevel;
  financial_dashboard_access: PermissionLevel;
  unpaid_balance_access: PermissionLevel;
  service_areas_access: PermissionLevel;
  audit_log_access: PermissionLevel;

  // Special Permissions
  can_approve_time_off: boolean;
  can_edit_rates: boolean;
  can_delete_records: boolean;
  can_export_data: boolean;
  can_manage_users: boolean;

  created_at: string;
  updated_at: string;
}

export interface TimeOffRequest {
  id: string;
  employee_id: string;

  // Request Details
  request_type: 'pto' | 'sick' | 'unpaid';
  start_date: string;
  end_date: string;
  hours_requested: number;
  reason?: string;

  // Approval
  status: TimeOffStatus;
  reviewed_by?: string;
  reviewed_at?: string;
  review_comment?: string;

  // Relations
  employee?: Employee;
  reviewer?: Employee;

  created_at: string;
  updated_at: string;
}

export interface TimeEntry {
  id: string;
  employee_id: string;

  // Time Tracking
  clock_in: string;
  clock_out?: string;
  hours_worked?: number;

  // Break Tracking
  break_start?: string;
  break_end?: string;
  break_minutes: number;

  // Location
  clock_in_lat?: number;
  clock_in_lng?: number;
  clock_out_lat?: number;
  clock_out_lng?: number;

  // Notes
  notes?: string;

  // Admin Adjustments
  adjusted_by?: string;
  adjustment_reason?: string;
  adjusted_at?: string;

  // Relations
  employee?: Employee;
  adjusted_by_employee?: Employee;

  created_at: string;
  updated_at: string;
}

export interface PayStub {
  id: string;
  employee_id: string;

  // Pay Period
  period_start: string;
  period_end: string;
  pay_date: string;

  // Hours
  regular_hours: number;
  overtime_hours: number;
  pto_hours: number;
  sick_hours: number;

  // Pay
  regular_pay: number;
  overtime_pay: number;
  bonus: number;
  commission: number;

  // Deductions
  federal_tax: number;
  state_tax: number;
  social_security: number;
  medicare: number;
  health_insurance: number;
  retirement_401k: number;
  other_deductions: number;

  // Totals (calculated)
  gross_pay: number;
  total_deductions: number;
  net_pay: number;

  // Document
  pdf_url?: string;

  // Relations
  employee?: Employee;

  created_at: string;
  updated_at: string;
}

export interface EmployeeDocument {
  id: string;
  employee_id?: string;

  // Document Details
  title: string;
  description?: string;
  document_type: 'contract' | 'handbook' | 'policy' | 'certification' | 'other';
  file_url: string;
  file_name: string;
  file_size?: number;
  mime_type?: string;

  // Access Control
  is_confidential: boolean;
  requires_signature: boolean;
  signed_at?: string;
  signature_data?: Json | null;

  // Expiration
  expires_at?: string;

  // Relations
  uploaded_by?: string;
  uploader?: Employee;

  created_at: string;
  updated_at: string;
}

export interface Equipment {
  id: string;

  // Basic Info
  brand: string;
  model_number: string;
  part_number?: string;
  serial_number?: string;

  // Details
  category: string;
  description: string;
  specifications: Record<string, Json>;

  // Media
  image_url?: string;
  manual_url?: string;
  manual_file_name?: string;

  // Pricing
  cost?: number;
  retail_price?: number;

  // Metadata
  is_bookmarked: boolean;
  bookmark_categories: string[];
  notes?: string;

  // Relations
  parts?: EquipmentPart[];

  created_at: string;
  updated_at: string;
}

export interface EquipmentPart {
  id: string;
  equipment_id?: string;

  // Part Details
  part_number: string;
  part_name: string;
  description?: string;
  category?: string;

  // Pricing
  cost?: number;
  retail_price?: number;

  // Availability
  in_stock: boolean;
  stock_quantity: number;
  reorder_level: number;

  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: string;

  // Company Info
  company_name: string;
  brand?: string;

  // Contact Person
  salesperson_name?: string;
  salesperson_email?: string;
  salesperson_phone?: string;

  // Company Contact
  main_phone?: string;
  main_email?: string;
  website?: string;

  // Address
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip?: string;

  // Terms
  payment_terms?: string;
  credit_limit?: number;
  tax_id?: string;

  // Notes
  notes?: string;

  // Status
  active: boolean;
  preferred: boolean;

  // Relations
  products?: SupplierProduct[];

  created_at: string;
  updated_at: string;
}

export interface SupplierProduct {
  id: string;
  supplier_id: string;

  // Product Info
  model_number: string;
  description: string;
  category: string;
  brand?: string;

  // Pricing
  cost: number;
  retail_suggested?: number;

  // Availability
  available: boolean;
  lead_time_days: number;

  // Relations
  supplier?: Supplier;

  created_at: string;
  updated_at: string;
}

export interface PurchaseOrder {
  id: string;
  supplier_id: string;
  employee_id: string;

  // Order Info
  po_number: string;
  order_date: string;
  expected_delivery?: string;
  actual_delivery?: string;

  // Items
  items: PurchaseOrderItem[];

  // Financials
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;

  // Status
  status: 'pending' | 'sent' | 'confirmed' | 'delivered' | 'cancelled';

  // Notes
  notes?: string;

  // Relations
  supplier?: Supplier;
  employee?: Employee;

  created_at: string;
  updated_at: string;
}

export interface PurchaseOrderItem {
  model_number: string;
  description: string;
  quantity: number;
  unit_cost: number;
  total: number;
}

export interface CustomerEquipment {
  id: string;
  customer_id: string;
  address_id?: string;

  // Equipment Details
  equipment_type: string;
  brand?: string;
  model_number?: string;
  serial_number?: string;

  // Installation
  installation_date?: string;
  installed_by?: string;

  // Warranty
  warranty_start?: string;
  warranty_end?: string;
  warranty_type?: string;
  warranty_terms?: string;

  // Maintenance
  requires_maintenance: boolean;
  maintenance_frequency_days?: number;
  last_maintenance_date?: string;
  next_maintenance_due?: string;

  // Filter Info
  filter_size?: string;
  filter_type?: string;
  filter_replacement_frequency_days: number;
  last_filter_replacement?: string;

  // Notes
  notes?: string;
  additional_info: Record<string, Json>;

  // Relations
  installer?: {
    id: string;
    first_name: string;
    last_name: string;
  };

  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: string;
  customer_id: string;
  booking_id?: string;

  // Invoice Details
  invoice_number: string;
  invoice_date: string;
  due_date: string;

  // Line Items
  items: InvoiceItem[];

  // Financials
  subtotal: number;
  tax: number;
  discount: number;
  total: number;

  // Payment
  payment_status: PaymentStatus;
  amount_paid: number;
  balance_due: number;

  // Payment Methods Used
  payment_methods: PaymentMethod[];

  // Terms
  terms?: string;

  // Notes
  notes?: string;
  internal_notes?: string;

  // Document
  pdf_url?: string;

  // Relations
  customer?: {
    id: string;
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
  };
  payments?: Payment[];

  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface PaymentMethod {
  method: string;
  amount: number;
  date: string;
}

export interface Payment {
  id: string;
  invoice_id: string;

  // Payment Details
  payment_date: string;
  amount: number;
  payment_method: 'card' | 'check' | 'cash' | 'financing';

  // Check Details
  check_number?: string;
  check_status?: 'pending' | 'cleared' | 'bounced';
  check_cleared_date?: string;

  // Card Details
  card_last_four?: string;
  card_type?: string;
  transaction_id?: string;

  // Financing Details
  financing_company?: string;
  financing_account?: string;

  // Notes
  notes?: string;

  // Processed By
  processed_by?: string;
  processor?: Employee;

  created_at: string;
  updated_at: string;
}

export interface WorkHistory {
  id: string;
  customer_id: string;
  booking_id?: string;
  invoice_id?: string;

  // Service Details
  service_date: string;
  service_type: string;
  services_performed: string[];

  // Assignment
  tech_ids: string[];
  technicians?: Array<{
    id: string;
    first_name: string;
    last_name: string;
  }>;

  // Financials
  amount?: number;
  payment_status: PaymentStatus;

  // Work Details
  description?: string;
  completion_notes?: string;

  // Photos
  photo_urls: string[];

  // Equipment Worked On
  equipment_ids: string[];

  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;

  // Who
  employee_id?: string;
  employee_name: string;
  employee_position?: EmployeePosition;

  // What
  action: AuditAction;
  table_name: string;
  record_id?: string;

  // Details
  old_values?: Record<string, Json>;
  new_values?: Record<string, Json>;
  changes?: Record<string, Json>;

  // Context
  ip_address?: string;
  user_agent?: string;
  request_url?: string;

  created_at: string;
}

// Form Types for Creating/Updating
export interface EmployeeCreateInput {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  position: EmployeePosition;
  manager_id?: string;
  hire_date?: string;
  employment_type?: string;
  hourly_rate?: number;
  salary?: number;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip?: string;
}

export interface EmployeeUpdateInput {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip?: string;
  profile_picture_url?: string;
  bio?: string;
  theme?: ThemePreference;
  notification_preferences?: {
    email?: boolean;
    sms?: boolean;
    push?: boolean;
  };
}

export interface PasswordSetInput {
  token: string;
  password: string;
}

export interface PasswordResetRequestInput {
  email: string;
}

export interface TimeOffRequestInput {
  request_type: 'pto' | 'sick' | 'unpaid';
  start_date: string;
  end_date: string;
  hours_requested: number;
  reason?: string;
}

export interface TimeOffReviewInput {
  status: 'approved' | 'denied';
  review_comment?: string;
}

// Session/Auth Types
export interface EmployeeSession {
  employee: Employee;
  permissions: EmployeePermissions;
}

// Helper type for position display names
export const POSITION_LABELS: Record<EmployeePosition, string> = {
  ceo: 'CEO',
  manager: 'Manager',
  secretary: 'Secretary',
  hvac_tech: 'HVAC Technician',
  apprentice: 'Apprentice',
  admin: 'Administrator'
};

// Helper type for permission level display
export const PERMISSION_LABELS: Record<PermissionLevel, string> = {
  none: 'No Access',
  read: 'Read Only',
  write: 'Read & Write',
  admin: 'Full Access'
};
