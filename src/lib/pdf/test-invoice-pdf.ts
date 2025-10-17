import { logger } from '@/lib/logger';
/**
 * Test Utility for Invoice PDF Generation
 * Provides mock data and test functions for PDF generation
 */

import type { InvoiceData } from '@/lib/pdf/invoice-generator';
import type { PaymentHistoryItem } from '@/lib/pdf-generator';

/**
 * Generate mock invoice data for testing
 */
export function getMockInvoiceData(type: 'service' | 'maintenance' | 'installation' = 'service'): InvoiceData {
  const baseData: InvoiceData = {
    invoice: {
      id: 'test-invoice-001',
      invoice_number: 'INV-2024-001',
      invoice_date: '2024-10-01',
      issue_date: '2024-10-01',
      due_date: '2024-10-31',
      subtotal: 0,
      tax: 0,
      discount_amount: 0,
      total: 0,
      amount_paid: 0,
      status: 'unpaid',
      terms: 'Net 30',
      notes: 'Thank you for choosing 2 Seasons Heating & Cooling for your HVAC needs.',
    },
    customer: {
      first_name: 'John',
      last_name: 'Smith',
      email: 'john.smith@example.com',
      phone: '(555) 123-4567',
    },
    address: {
      address_line1: '123 Main Street',
      address_line2: 'Apt 4B',
      city: 'Milwaukee',
      state: 'WI',
      zip: '53202',
    },
    items: [],
  };

  // Add items based on type
  switch (type) {
    case 'service':
      baseData.items = [
        {
          id: 'item-1',
          description: 'HVAC System Diagnostic and Inspection',
          quantity: 1,
          unit_price: 125.00,
          tax_amount: 6.88,
          total: 131.88,
        },
        {
          id: 'item-2',
          description: 'Replace Air Filter (16x25x1 MERV 11)',
          quantity: 2,
          unit_price: 25.00,
          tax_amount: 2.75,
          total: 52.75,
        },
        {
          id: 'item-3',
          description: 'Clean Condenser Coils',
          quantity: 1,
          unit_price: 85.00,
          tax_amount: 4.68,
          total: 89.68,
        },
        {
          id: 'item-4',
          description: 'Refrigerant Level Check and Adjustment',
          quantity: 1,
          unit_price: 95.00,
          tax_amount: 5.23,
          total: 100.23,
        },
      ];
      break;

    case 'maintenance':
      baseData.items = [
        {
          id: 'item-1',
          description: 'Annual HVAC Maintenance - Heating System',
          quantity: 1,
          unit_price: 175.00,
          tax_amount: 9.63,
          total: 184.63,
        },
        {
          id: 'item-2',
          description: 'Annual HVAC Maintenance - Cooling System',
          quantity: 1,
          unit_price: 175.00,
          tax_amount: 9.63,
          total: 184.63,
        },
        {
          id: 'item-3',
          description: 'Replace Thermostat Batteries',
          quantity: 1,
          unit_price: 15.00,
          tax_amount: 0.83,
          total: 15.83,
        },
      ];
      break;

    case 'installation':
      baseData.items = [
        {
          id: 'item-1',
          description: 'Carrier 16 SEER Central Air Conditioning Unit (3 Ton)',
          quantity: 1,
          unit_price: 3200.00,
          tax_amount: 176.00,
          total: 3376.00,
        },
        {
          id: 'item-2',
          description: 'Labor - Installation and Setup',
          quantity: 8,
          unit_price: 125.00,
          tax_amount: 55.00,
          total: 1055.00,
        },
        {
          id: 'item-3',
          description: 'New Thermostat - Programmable WiFi Enabled',
          quantity: 1,
          unit_price: 285.00,
          tax_amount: 15.68,
          total: 300.68,
        },
        {
          id: 'item-4',
          description: 'New Refrigerant Line Set (25 ft)',
          quantity: 1,
          unit_price: 350.00,
          tax_amount: 19.25,
          total: 369.25,
        },
        {
          id: 'item-5',
          description: 'Disposal of Old AC Unit',
          quantity: 1,
          unit_price: 125.00,
          tax_amount: 6.88,
          total: 131.88,
        },
      ];
      break;
  }

  // Calculate totals
  const subtotal = baseData.items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const tax = baseData.items.reduce((sum, item) => sum + item.tax_amount, 0);
  const total = subtotal + tax;

  baseData.invoice.subtotal = subtotal;
  baseData.invoice.tax = tax;
  baseData.invoice.total = total;

  return baseData;
}

/**
 * Generate mock invoice with payment history
 */
export function getMockPaidInvoice(): { invoiceData: InvoiceData; paymentHistory: PaymentHistoryItem[] } {
  const invoiceData = getMockInvoiceData('service');

  // Mark as paid
  invoiceData.invoice.status = 'paid';
  invoiceData.invoice.amount_paid = invoiceData.invoice.total;
  invoiceData.invoice.invoice_date = '2024-09-15';
  invoiceData.invoice.due_date = '2024-10-15';
  invoiceData.invoice.invoice_number = 'INV-2024-PAID-001';

  const paymentHistory: PaymentHistoryItem[] = [
    {
      id: 'payment-1',
      payment_date: '2024-09-20',
      amount: invoiceData.invoice.total,
      payment_method: 'Credit Card',
      reference: 'CC-****1234',
    },
  ];

  return { invoiceData, paymentHistory };
}

/**
 * Generate mock overdue invoice
 */
export function getMockOverdueInvoice(): InvoiceData {
  const invoiceData = getMockInvoiceData('maintenance');

  // Set as overdue
  invoiceData.invoice.status = 'overdue';
  invoiceData.invoice.invoice_date = '2024-08-01';
  invoiceData.invoice.due_date = '2024-08-31';
  invoiceData.invoice.invoice_number = 'INV-2024-OVERDUE-001';

  return invoiceData;
}

/**
 * Generate mock partial payment invoice
 */
export function getMockPartialInvoice(): { invoiceData: InvoiceData; paymentHistory: PaymentHistoryItem[] } {
  const invoiceData = getMockInvoiceData('installation');

  // Set as partially paid
  invoiceData.invoice.status = 'partial';
  invoiceData.invoice.amount_paid = 2500.00;
  invoiceData.invoice.invoice_date = '2024-09-15';
  invoiceData.invoice.due_date = '2024-10-15';
  invoiceData.invoice.invoice_number = 'INV-2024-PARTIAL-001';

  const paymentHistory: PaymentHistoryItem[] = [
    {
      id: 'payment-1',
      payment_date: '2024-09-16',
      amount: 1500.00,
      payment_method: 'Check',
      reference: 'CHK-1001',
    },
    {
      id: 'payment-2',
      payment_date: '2024-09-25',
      amount: 1000.00,
      payment_method: 'ACH Transfer',
      reference: 'ACH-2024-0925',
    },
  ];

  return { invoiceData, paymentHistory };
}

/**
 * Generate mock invoice with discount
 */
export function getMockDiscountedInvoice(): InvoiceData {
  const invoiceData = getMockInvoiceData('service');

  // Add discount
  const discount = 50.00;
  invoiceData.invoice.discount_amount = discount;
  invoiceData.invoice.total = invoiceData.invoice.total - discount;
  invoiceData.invoice.notes = 'Applied 10% Senior Discount. Thank you for your business!';
  invoiceData.invoice.invoice_number = 'INV-2024-DISCOUNT-001';

  return invoiceData;
}

/**
 * Generate mock invoice with long item list (for testing pagination)
 */
export function getMockLongInvoice(): InvoiceData {
  const invoiceData = getMockInvoiceData('service');

  // Add many items to test pagination
  const additionalItems = Array.from({ length: 50 }, (_, i) => ({
    id: `item-${i + 5}`,
    description: `Service Item ${i + 5} - Additional Service or Part`,
    quantity: 1,
    unit_price: 25.00 + (i * 2),
    tax_amount: (25.00 + (i * 2)) * 0.055,
    total: (25.00 + (i * 2)) * 1.055,
  }));

  invoiceData.items = [...invoiceData.items, ...additionalItems];

  // Recalculate totals
  const subtotal = invoiceData.items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const tax = invoiceData.items.reduce((sum, item) => sum + item.tax_amount, 0);

  invoiceData.invoice.subtotal = subtotal;
  invoiceData.invoice.tax = tax;
  invoiceData.invoice.total = subtotal + tax;
  invoiceData.invoice.invoice_number = 'INV-2024-LONG-001';

  return invoiceData;
}

/**
 * Test PDF generation with mock data
 * This function is for development/testing purposes only
 */
export async function testPDFGeneration() {
  if (typeof window === 'undefined') {
    logger.warn('testPDFGeneration should only be run in browser environment');
    return;
  }

  if (process.env.NODE_ENV === 'development') { logger.debug('Starting PDF generation tests...'); };

  // Dynamically import to avoid server-side errors
  const { generateInvoicePDF } = await import('@/lib/pdf-generator');

  // Test 1: Basic service invoice
  if (process.env.NODE_ENV === 'development') { logger.debug('Test 1: Service Invoice'); };
  const serviceInvoice = getMockInvoiceData('service');
  await generateInvoicePDF(serviceInvoice, undefined, { format: 'download' });
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Test 2: Paid invoice with payment history
  if (process.env.NODE_ENV === 'development') { logger.debug('Test 2: Paid Invoice with Payment History'); };
  const { invoiceData: paidInvoice, paymentHistory: paidHistory } = getMockPaidInvoice();
  await generateInvoicePDF(paidInvoice, paidHistory, { format: 'download' });
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Test 3: Overdue invoice
  if (process.env.NODE_ENV === 'development') { logger.debug('Test 3: Overdue Invoice'); };
  const overdueInvoice = getMockOverdueInvoice();
  await generateInvoicePDF(overdueInvoice, undefined, { format: 'download' });
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Test 4: Partial payment
  if (process.env.NODE_ENV === 'development') { logger.debug('Test 4: Partial Payment Invoice'); };
  const { invoiceData: partialInvoice, paymentHistory: partialHistory } = getMockPartialInvoice();
  await generateInvoicePDF(partialInvoice, partialHistory, { format: 'download' });
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Test 5: Installation invoice
  if (process.env.NODE_ENV === 'development') { logger.debug('Test 5: Installation Invoice'); };
  const installationInvoice = getMockInvoiceData('installation');
  await generateInvoicePDF(installationInvoice, undefined, { format: 'download' });

  if (process.env.NODE_ENV === 'development') { logger.debug('All PDF generation tests completed!'); };
}

// Export test runner for console access
if (typeof window !== 'undefined') {
  (window as any).testInvoicePDF = testPDFGeneration;
}
