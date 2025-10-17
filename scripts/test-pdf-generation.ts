/**
 * Test PDF Generation
 * Verifies that the invoice PDF generation works correctly
 *
 * Run with: npx tsx scripts/test-pdf-generation.ts
 */

import { renderToFile } from '@react-pdf/renderer';
import { InvoicePDF, type InvoiceData } from '../src/lib/pdf/invoice-generator';
import React from 'react';
import * as fs from 'fs';
import * as path from 'path';

// Sample invoice data for testing
const sampleInvoiceData: InvoiceData = {
  invoice: {
    id: 'test-invoice-id',
    invoice_number: '2025-0001',
    invoice_date: '2025-01-15',
    issue_date: '2025-01-15',
    due_date: '2025-02-14',
    subtotal: 1250.00,
    tax: 100.00,
    discount_amount: 50.00,
    total: 1300.00,
    amount_paid: 0,
    status: 'unpaid',
    terms: 'Net 30',
    notes: 'Thank you for choosing 2 Seasons Heating & Cooling. Please remit payment within 30 days.',
  },
  customer: {
    first_name: 'John',
    last_name: 'Doe',
    email: 'john.doe@example.com',
    phone: '(555) 987-6543',
  },
  address: {
    address_line1: '456 Oak Avenue',
    address_line2: 'Apt 2B',
    city: 'Springfield',
    state: 'IL',
    zip: '62701',
  },
  items: [
    {
      id: 'item-1',
      description: 'HVAC System Maintenance - Annual Service',
      quantity: 1,
      unit_price: 250.00,
      tax_amount: 20.00,
      total: 250.00,
    },
    {
      id: 'item-2',
      description: 'Replace Air Filter - MERV 13 20x25x1',
      quantity: 2,
      unit_price: 45.00,
      tax_amount: 7.20,
      total: 90.00,
    },
    {
      id: 'item-3',
      description: 'Furnace Repair - Ignitor Replacement',
      quantity: 1,
      unit_price: 350.00,
      tax_amount: 28.00,
      total: 350.00,
    },
    {
      id: 'item-4',
      description: 'Labor - Diagnostic and Repair (3 hours)',
      quantity: 3,
      unit_price: 120.00,
      tax_amount: 28.80,
      total: 360.00,
    },
    {
      id: 'item-5',
      description: 'Thermostat Calibration',
      quantity: 1,
      unit_price: 75.00,
      tax_amount: 6.00,
      total: 75.00,
    },
    {
      id: 'item-6',
      description: 'Refrigerant Top-Up - R-410A (2 lbs)',
      quantity: 2,
      unit_price: 62.50,
      tax_amount: 10.00,
      total: 125.00,
    },
  ],
};

// Sample overdue invoice
const overdueInvoiceData: InvoiceData = {
  ...sampleInvoiceData,
  invoice: {
    ...sampleInvoiceData.invoice,
    invoice_number: '2024-1234',
    invoice_date: '2024-11-15',
    due_date: '2024-12-15',
    status: 'overdue',
  },
};

// Sample paid invoice
const paidInvoiceData: InvoiceData = {
  ...sampleInvoiceData,
  invoice: {
    ...sampleInvoiceData.invoice,
    invoice_number: '2025-0002',
    amount_paid: 1300.00,
    status: 'paid',
  },
};

// Sample partial payment invoice
const partialInvoiceData: InvoiceData = {
  ...sampleInvoiceData,
  invoice: {
    ...sampleInvoiceData.invoice,
    invoice_number: '2025-0003',
    amount_paid: 500.00,
    status: 'partial',
  },
};

async function generateTestPDFs() {
  console.log('🚀 Starting PDF generation tests...\n');

  // Create output directory
  const outputDir = path.join(process.cwd(), 'test-pdfs');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
    console.log(`✅ Created output directory: ${outputDir}\n`);
  }

  const tests = [
    { name: 'Unpaid Invoice', data: sampleInvoiceData, filename: 'invoice-unpaid.pdf' },
    { name: 'Overdue Invoice', data: overdueInvoiceData, filename: 'invoice-overdue.pdf' },
    { name: 'Paid Invoice', data: paidInvoiceData, filename: 'invoice-paid.pdf' },
    { name: 'Partial Payment', data: partialInvoiceData, filename: 'invoice-partial.pdf' },
  ];

  for (const test of tests) {
    try {
      console.log(`📄 Generating ${test.name}...`);
      const outputPath = path.join(outputDir, test.filename);

      const pdfComponent = React.createElement(InvoicePDF, { data: test.data });
      await renderToFile(pdfComponent as any, outputPath);

      const stats = fs.statSync(outputPath);
      const fileSizeKB = (stats.size / 1024).toFixed(2);

      console.log(`   ✅ Generated: ${test.filename} (${fileSizeKB} KB)`);
      console.log(`   📍 Location: ${outputPath}`);
      console.log(`   💰 Invoice: #${test.data.invoice.invoice_number}`);
      console.log(`   👤 Customer: ${test.data.customer.first_name} ${test.data.customer.last_name}`);
      console.log(`   💵 Total: $${test.data.invoice.total.toFixed(2)}`);
      console.log(`   📊 Status: ${test.data.invoice.status.toUpperCase()}`);
      console.log('');
    } catch (error) {
      console.error(`   ❌ Error generating ${test.name}:`, error);
      console.log('');
    }
  }

  console.log('✅ PDF generation tests complete!');
  console.log(`\n📂 PDFs saved to: ${outputDir}`);
  console.log('\n🔍 Next steps:');
  console.log('   1. Open the PDFs to verify layout and styling');
  console.log('   2. Check that all invoice details are correct');
  console.log('   3. Verify status badges and watermarks');
  console.log('   4. Test printing on standard paper (8.5x11)');
  console.log('   5. Ensure colors match brand guidelines\n');
}

// Run the tests
generateTestPDFs().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
