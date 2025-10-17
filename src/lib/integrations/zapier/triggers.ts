// =====================================================
// ZAPIER TRIGGER DEFINITIONS
// Define available triggers and sample data
// =====================================================

import { ZAPIER_EVENTS } from '../config';

export const TRIGGER_DEFINITIONS = {
  'customer.created': {
    name: 'New Customer',
    description: 'Triggers when a new customer is created',
    sample: {
      id: 'cust_123',
      name: 'John Doe',
      email: 'john@example.com',
      phone: '+1-555-0100',
      address: '123 Main St',
      city: 'Boston',
      state: 'MA',
      zip_code: '02101',
      created_at: '2024-10-14T12:00:00Z',
    },
  },
  'customer.updated': {
    name: 'Customer Updated',
    description: 'Triggers when a customer is updated',
    sample: {
      id: 'cust_123',
      name: 'John Doe',
      email: 'john@example.com',
      changes: ['email', 'phone'],
      updated_at: '2024-10-14T12:00:00Z',
    },
  },
  'booking.confirmed': {
    name: 'Booking Confirmed',
    description: 'Triggers when a booking is confirmed',
    sample: {
      id: 'book_123',
      customer_name: 'John Doe',
      service: 'HVAC Maintenance',
      scheduled_start: '2024-10-15T09:00:00Z',
      scheduled_end: '2024-10-15T10:00:00Z',
      technician: 'Mike Smith',
      address: '123 Main St',
      status: 'confirmed',
    },
  },
  'booking.completed': {
    name: 'Booking Completed',
    description: 'Triggers when a booking is completed',
    sample: {
      id: 'book_123',
      customer_name: 'John Doe',
      service: 'HVAC Maintenance',
      completed_at: '2024-10-15T10:00:00Z',
      total_cost: 150.00,
      rating: 5,
    },
  },
  'booking.cancelled': {
    name: 'Booking Cancelled',
    description: 'Triggers when a booking is cancelled',
    sample: {
      id: 'book_123',
      customer_name: 'John Doe',
      service: 'HVAC Maintenance',
      cancelled_at: '2024-10-14T15:00:00Z',
      cancellation_reason: 'Schedule conflict',
    },
  },
  'invoice.paid': {
    name: 'Invoice Paid',
    description: 'Triggers when an invoice is paid',
    sample: {
      id: 'inv_123',
      invoice_number: 'INV-2024-001',
      customer_name: 'John Doe',
      amount: 150.00,
      payment_method: 'credit_card',
      paid_at: '2024-10-14T12:00:00Z',
    },
  },
  'invoice.overdue': {
    name: 'Invoice Overdue',
    description: 'Triggers when an invoice becomes overdue',
    sample: {
      id: 'inv_123',
      invoice_number: 'INV-2024-001',
      customer_name: 'John Doe',
      amount: 150.00,
      due_date: '2024-10-10T00:00:00Z',
      days_overdue: 4,
    },
  },
  'review.submitted': {
    name: 'Review Submitted',
    description: 'Triggers when a customer submits a review',
    sample: {
      id: 'rev_123',
      customer_name: 'John Doe',
      booking_id: 'book_123',
      rating: 5,
      comment: 'Great service!',
      submitted_at: '2024-10-14T12:00:00Z',
    },
  },
  'review.approved': {
    name: 'Review Approved',
    description: 'Triggers when a review is approved',
    sample: {
      id: 'rev_123',
      customer_name: 'John Doe',
      rating: 5,
      comment: 'Great service!',
      approved_at: '2024-10-14T12:00:00Z',
    },
  },
  'service_request.created': {
    name: 'Service Request Created',
    description: 'Triggers when a new service request is created',
    sample: {
      id: 'req_123',
      customer_name: 'John Doe',
      service_type: 'Emergency Repair',
      priority: 'high',
      description: 'AC not working',
      created_at: '2024-10-14T12:00:00Z',
    },
  },
  'service_request.completed': {
    name: 'Service Request Completed',
    description: 'Triggers when a service request is completed',
    sample: {
      id: 'req_123',
      customer_name: 'John Doe',
      service_type: 'Emergency Repair',
      completed_at: '2024-10-14T15:00:00Z',
      resolution: 'Replaced compressor',
    },
  },
};

export function getTriggerDefinition(eventType: string) {
  return TRIGGER_DEFINITIONS[eventType as keyof typeof TRIGGER_DEFINITIONS];
}

export function getAllTriggers() {
  return Object.entries(TRIGGER_DEFINITIONS).map(([key, value]) => ({
    key,
    ...value,
  }));
}
