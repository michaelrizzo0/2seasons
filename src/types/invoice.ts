export type InvoiceStatus = 'unpaid' | 'partial' | 'paid' | 'overdue' | 'void';

export type InvoiceItemType = 'labor' | 'part' | 'service' | 'other';

export interface Invoice {
  id: string;
  customer_id: string;
  booking_id?: string;
  work_history_id?: string;
  invoice_number: string;
  invoice_date: string;
  issue_date: string;
  due_date: string;
  terms: string;
  subtotal: number;
  tax: number;
  discount_amount: number;
  discount_percentage: number;
  total: number;
  amount_paid: number;
  status: InvoiceStatus;
  notes?: string;
  pdf_url?: string;
  sent_at?: string;
  paid_at?: string;
  created_at: string;
  updated_at: string;

  // Relations
  customer?: {
    id: string;
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
  };
  booking?: {
    id: string;
    scheduled_start: string;
    service_category: string;
  };
  items?: InvoiceItem[];
  payments?: InvoicePayment[];
  activity?: InvoiceActivity[];
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  item_type: InvoiceItemType;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  tax_amount: number;
  total: number;
  created_at: string;
}

export interface InvoicePayment {
  id: string;
  invoice_id: string;
  payment_id: string;
  amount: number;
  applied_at: string;
  created_at: string;

  // Relations
  payment?: {
    id: string;
    payment_method: string;
    payment_date: string;
  };
}

export interface InvoiceActivity {
  id: string;
  invoice_id: string;
  employee_id?: string;
  action: 'created' | 'sent' | 'viewed' | 'paid' | 'partial_paid' | 'voided' | 'reminded';
  notes?: string;
  created_at: string;

  // Relations
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

export interface InvoiceTemplate {
  id: string;
  name: string;
  terms: string;
  notes?: string;
  default_tax_rate: number;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface InvoiceFormData {
  customer_id: string;
  booking_id?: string;
  work_history_id?: string;
  invoice_date: string;
  due_date: string;
  terms: string;
  discount_amount?: number;
  discount_percentage?: number;
  notes?: string;
  items: Array<{
    item_type: InvoiceItemType;
    description: string;
    quantity: number;
    unit_price: number;
    tax_rate: number;
  }>;
}
