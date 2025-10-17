/**
 * Customer Portal Database Types
 * Extends the existing database schema for customer-facing features
 */

export interface CustomerAccount {
  id: string;
  client_id: string;
  email: string;
  password_hash: string;
  email_verified: boolean;
  email_verification_token?: string;
  email_verification_expires?: string;
  reset_password_token?: string;
  reset_password_expires?: string;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface ServiceRequest {
  id: string;
  customer_id: string;
  client_id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'emergency';
  status: 'submitted' | 'assigned' | 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  category: 'heating' | 'cooling' | 'maintenance' | 'repair' | 'installation' | 'other';
  preferred_date?: string;
  preferred_time?: string;
  assigned_to?: string;
  scheduled_appointment_id?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export interface ServiceRequestMessage {
  id: string;
  request_id: string;
  sender_type: 'customer' | 'employee';
  sender_id: string;
  sender_name: string;
  message: string;
  created_at: string;
}

export interface ServiceRequestAttachment {
  id: string;
  request_id: string;
  file_name: string;
  file_url: string;
  file_type: string;
  file_size: number;
  uploaded_by: string;
  created_at: string;
}

export interface CustomerNotification {
  id: string;
  customer_id: string;
  type: 'appointment' | 'invoice' | 'request' | 'payment' | 'reminder' | 'general';
  title: string;
  message: string;
  read: boolean;
  action_url?: string;
  created_at: string;
  read_at?: string;
}

export interface NotificationPreferences {
  customer_id: string;
  email_notifications: boolean;
  sms_notifications: boolean;
  appointment_reminders: boolean;
  payment_reminders: boolean;
  service_updates: boolean;
  marketing_emails: boolean;
  updated_at: string;
}

export interface CustomerReview {
  id: string;
  customer_id: string;
  appointment_id: string;
  technician_id?: string;
  rating: number; // 1-5
  title?: string;
  comment?: string;
  would_recommend: boolean;
  created_at: string;
  updated_at: string;
  published: boolean;
}

export interface PaymentMethod {
  id: string;
  customer_id: string;
  stripe_payment_method_id: string;
  type: 'card' | 'bank_account';
  last_four: string;
  brand?: string;
  exp_month?: number;
  exp_year?: number;
  is_default: boolean;
  created_at: string;
}

export interface Document {
  id: string;
  customer_id: string;
  client_id: string;
  type: 'invoice' | 'estimate' | 'report' | 'warranty' | 'manual' | 'photo' | 'other';
  title: string;
  description?: string;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  equipment_id?: string;
  appointment_id?: string;
  invoice_id?: string;
  uploaded_by: string;
  created_at: string;
}

export interface Equipment {
  id: string;
  client_id: string;
  type: 'furnace' | 'ac' | 'heat-pump' | 'mini-split' | 'humidifier' | 'thermostat' | 'other';
  manufacturer: string;
  model: string;
  serial_number?: string;
  installation_date?: string;
  warranty_expires?: string;
  location?: string; // e.g., "Basement", "Attic"
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceRecord {
  id: string;
  equipment_id: string;
  appointment_id?: string;
  service_date: string;
  service_type: 'maintenance' | 'repair' | 'installation' | 'inspection';
  technician_id?: string;
  technician_name?: string;
  description: string;
  parts_replaced?: string;
  labor_hours?: number;
  cost?: number;
  notes?: string;
  created_at: string;
}

export interface Appointment {
  id: string;
  client_id: string;
  customer_id?: string;
  service_request_id?: string;
  scheduled_date: string;
  scheduled_time: string;
  duration_minutes: number;
  status: 'scheduled' | 'confirmed' | 'en-route' | 'in-progress' | 'completed' | 'cancelled' | 'no-show';
  service_type: string;
  technician_id?: string;
  technician_name?: string;
  technician_phone?: string;
  notes?: string;
  cancellation_reason?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export interface Invoice {
  id: string;
  client_id: string;
  customer_id?: string;
  appointment_id?: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  status: 'draft' | 'sent' | 'viewed' | 'paid' | 'overdue' | 'cancelled';
  subtotal: number;
  tax: number;
  discount?: number;
  total: number;
  amount_paid: number;
  balance: number;
  notes?: string;
  payment_terms?: string;
  created_at: string;
  updated_at: string;
  paid_at?: string;
}

export interface InvoiceLineItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  customer_id: string;
  amount: number;
  payment_method: 'card' | 'bank_account' | 'cash' | 'check' | 'other';
  payment_method_id?: string;
  stripe_payment_intent_id?: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'refunded';
  transaction_date: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Frontend display types
export interface DashboardStats {
  upcomingAppointments: number;
  pendingInvoices: number;
  openRequests: number;
  equipmentCount: number;
}

export interface ActivityItem {
  id: string;
  type: 'appointment' | 'invoice' | 'request' | 'payment' | 'review';
  title: string;
  description: string;
  timestamp: string;
  status?: string;
  link?: string;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
