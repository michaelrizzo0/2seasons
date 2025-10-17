/**
 * E2E Tests for Invoicing
 * Tests invoice creation, payment processing, and PDF generation
 */

import { test, expect } from '@playwright/test';

test.describe('Invoicing', () => {
  test.beforeEach(async ({ page }) => {
    // Login as employee
    await page.goto('/login');
    await page.fill('[name="email"]', 'admin@2seasonsheating.com');
    await page.fill('[name="password"]', 'Admin123!@#');
    await page.click('[data-testid="button-login"]');

    // Navigate to invoices
    await page.goto('/dashboard/invoices');
    await page.waitForLoadState('networkidle');
  });

  test('should display invoice list', async ({ page }) => {
    // Invoice list should be visible
    await expect(page.locator('[data-testid="invoice-list"]')).toBeVisible();

    // Should have invoice items
    const invoices = page.locator('[data-testid="invoice-item"]');
    expect(await invoices.count()).toBeGreaterThan(0);
  });

  test('should create new invoice', async ({ page }) => {
    // Click create invoice button
    await page.click('[data-testid="button-create-invoice"]');

    // Should open invoice creation form
    await expect(page.locator('[data-testid="invoice-form"]')).toBeVisible();

    // Select customer
    await page.selectOption('[name="customerId"]', { label: 'John Doe' });

    // Add line items
    await page.click('[data-testid="button-add-line-item"]');
    await page.fill('[name="lineItems[0].description"]', 'HVAC Maintenance');
    await page.fill('[name="lineItems[0].quantity"]', '1');
    await page.fill('[name="lineItems[0].unitPrice"]', '150.00');

    // Add another line item
    await page.click('[data-testid="button-add-line-item"]');
    await page.fill('[name="lineItems[1].description"]', 'Filter Replacement');
    await page.fill('[name="lineItems[1].quantity"]', '2');
    await page.fill('[name="lineItems[1].unitPrice"]', '25.00');

    // Set payment terms
    await page.selectOption('[name="paymentTerms"]', 'net30');

    // Add notes
    await page.fill('[name="notes"]', 'Thank you for your business!');

    // Save invoice
    await page.click('[data-testid="button-save-invoice"]');

    // Should show success message
    await expect(page.locator('[data-testid="success-message"]')).toContainText('Invoice created');

    // Should navigate to invoice details
    await expect(page.locator('[data-testid="invoice-details"]')).toBeVisible();

    // Should show correct total ($150 + $50 = $200)
    await expect(page.locator('[data-testid="invoice-total"]')).toContainText('$200.00');
  });

  test('should calculate subtotal, tax, and total correctly', async ({ page }) => {
    await page.click('[data-testid="button-create-invoice"]');
    await page.selectOption('[name="customerId"]', { index: 1 });

    // Add line item
    await page.click('[data-testid="button-add-line-item"]');
    await page.fill('[name="lineItems[0].description"]', 'Service');
    await page.fill('[name="lineItems[0].quantity"]', '1');
    await page.fill('[name="lineItems[0].unitPrice"]', '100.00');

    // Check calculations
    await expect(page.locator('[data-testid="subtotal"]')).toContainText('$100.00');

    // Tax should be calculated (assuming 8% tax rate)
    await expect(page.locator('[data-testid="tax"]')).toContainText('$8.00');

    // Total should be subtotal + tax
    await expect(page.locator('[data-testid="total"]')).toContainText('$108.00');
  });

  test('should edit existing invoice', async ({ page }) => {
    // Click on first invoice
    await page.locator('[data-testid="invoice-item"]').first().click();

    // Should show invoice details
    await expect(page.locator('[data-testid="invoice-details"]')).toBeVisible();

    // Click edit button
    await page.click('[data-testid="button-edit-invoice"]');

    // Should open edit form
    await expect(page.locator('[data-testid="invoice-form"]')).toBeVisible();

    // Edit notes
    await page.fill('[name="notes"]', 'Updated invoice notes');

    // Save changes
    await page.click('[data-testid="button-save-invoice"]');

    // Should show success message
    await expect(page.locator('[data-testid="success-message"]')).toContainText('updated');

    // Notes should be updated
    await expect(page.locator('[data-testid="invoice-notes"]')).toContainText('Updated invoice notes');
  });

  test('should delete invoice', async ({ page }) => {
    // Click on first invoice
    await page.locator('[data-testid="invoice-item"]').first().click();

    // Click delete button
    await page.click('[data-testid="button-delete-invoice"]');

    // Should show confirmation dialog
    await expect(page.locator('[data-testid="delete-confirmation"]')).toBeVisible();

    // Confirm deletion
    await page.click('[data-testid="button-confirm-delete"]');

    // Should show success message
    await expect(page.locator('[data-testid="success-message"]')).toContainText('deleted');

    // Should navigate back to invoice list
    await expect(page.locator('[data-testid="invoice-list"]')).toBeVisible();
  });

  test('should generate PDF invoice', async ({ page }) => {
    // Click on first invoice
    await page.locator('[data-testid="invoice-item"]').first().click();

    // Click download PDF button
    const downloadPromise = page.waitForEvent('download');
    await page.click('[data-testid="button-download-pdf"]');

    const download = await downloadPromise;

    // Check filename
    expect(download.suggestedFilename()).toMatch(/invoice-.*\.pdf/);
  });

  test('should send invoice via email', async ({ page }) => {
    // Click on first invoice
    await page.locator('[data-testid="invoice-item"]').first().click();

    // Click send email button
    await page.click('[data-testid="button-send-email"]');

    // Should open email modal
    await expect(page.locator('[data-testid="email-modal"]')).toBeVisible();

    // Email should be pre-filled with customer email
    await expect(page.locator('[name="to"]')).not.toBeEmpty();

    // Subject should be pre-filled
    await expect(page.locator('[name="subject"]')).toHaveValue(/Invoice/);

    // Send email
    await page.click('[data-testid="button-send"]');

    // Should show success message
    await expect(page.locator('[data-testid="success-message"]')).toContainText('sent');
  });

  test('should mark invoice as paid', async ({ page }) => {
    // Find pending invoice
    await page.locator('[data-testid="invoice-item"][data-status="pending"]').first().click();

    // Click mark as paid button
    await page.click('[data-testid="button-mark-paid"]');

    // Should show payment modal
    await expect(page.locator('[data-testid="payment-modal"]')).toBeVisible();

    // Enter payment details
    await page.selectOption('[name="paymentMethod"]', 'credit_card');
    await page.fill('[name="amount"]', '200.00');
    await page.fill('[name="paymentDate"]', new Date().toISOString().split('T')[0]);

    // Confirm payment
    await page.click('[data-testid="button-confirm-payment"]');

    // Should show success message
    await expect(page.locator('[data-testid="success-message"]')).toContainText('marked as paid');

    // Status should change to paid
    await expect(page.locator('[data-testid="invoice-status"]')).toContainText('Paid');
  });

  test('should filter invoices by status', async ({ page }) => {
    // Open status filter
    await page.click('[data-testid="filter-status"]');

    // Select pending
    await page.click('[data-testid="status-pending"]');

    // Should only show pending invoices
    const invoices = page.locator('[data-testid="invoice-item"]');
    const count = await invoices.count();

    for (let i = 0; i < count; i++) {
      const status = await invoices.nth(i).getAttribute('data-status');
      expect(status).toBe('pending');
    }
  });

  test('should filter invoices by date range', async ({ page }) => {
    // Open date filter
    await page.click('[data-testid="filter-date"]');

    // Select last 30 days
    await page.click('[data-testid="date-range-30-days"]');

    // Should show only recent invoices
    const invoices = page.locator('[data-testid="invoice-item"]');
    expect(await invoices.count()).toBeGreaterThan(0);
  });

  test('should search invoices', async ({ page }) => {
    // Enter search query
    await page.fill('[data-testid="search-invoices"]', 'John Doe');

    // Wait for search results
    await page.waitForTimeout(500);

    // Should filter invoices by customer name
    const invoices = page.locator('[data-testid="invoice-item"]');
    const count = await invoices.count();

    for (let i = 0; i < count; i++) {
      await invoices.nth(i).click();
      await expect(page.locator('[data-testid="customer-name"]')).toContainText('John Doe');
      await page.goBack();
    }
  });

  test('should show invoice aging report', async ({ page }) => {
    // Navigate to reports
    await page.click('[data-testid="nav-reports"]');

    // Select invoice aging report
    await page.click('[data-testid="report-invoice-aging"]');

    // Should show aging categories
    await expect(page.locator('[data-testid="aging-current"]')).toBeVisible();
    await expect(page.locator('[data-testid="aging-30-days"]')).toBeVisible();
    await expect(page.locator('[data-testid="aging-60-days"]')).toBeVisible();
    await expect(page.locator('[data-testid="aging-90-days"]')).toBeVisible();
  });

  test('should apply discount to invoice', async ({ page }) => {
    await page.click('[data-testid="button-create-invoice"]');
    await page.selectOption('[name="customerId"]', { index: 1 });

    // Add line item
    await page.click('[data-testid="button-add-line-item"]');
    await page.fill('[name="lineItems[0].description"]', 'Service');
    await page.fill('[name="lineItems[0].quantity"]', '1');
    await page.fill('[name="lineItems[0].unitPrice"]', '100.00');

    // Apply discount
    await page.click('[data-testid="button-add-discount"]');
    await page.selectOption('[name="discountType"]', 'percentage');
    await page.fill('[name="discountValue"]', '10');

    // Subtotal should be $100
    await expect(page.locator('[data-testid="subtotal"]')).toContainText('$100.00');

    // Discount should be $10
    await expect(page.locator('[data-testid="discount"]')).toContainText('$10.00');

    // Total should reflect discount ($90 + tax)
    await expect(page.locator('[data-testid="total"]')).toContainText('$97.20'); // $90 + 8% tax
  });

  test('should handle partial payments', async ({ page }) => {
    // Find pending invoice
    await page.locator('[data-testid="invoice-item"][data-status="pending"]').first().click();

    // Get total amount
    const totalText = await page.locator('[data-testid="invoice-total"]').textContent();
    const total = parseFloat(totalText?.replace(/[^0-9.]/g, '') || '0');

    // Record partial payment
    await page.click('[data-testid="button-record-payment"]');
    await page.fill('[name="amount"]', (total / 2).toFixed(2)); // Pay half
    await page.selectOption('[name="paymentMethod"]', 'credit_card');
    await page.click('[data-testid="button-confirm-payment"]');

    // Should show remaining balance
    await expect(page.locator('[data-testid="balance-due"]')).toContainText((total / 2).toFixed(2));

    // Status should be partially paid
    await expect(page.locator('[data-testid="invoice-status"]')).toContainText('Partially Paid');
  });

  test('should validate required fields', async ({ page }) => {
    // Try to create invoice without required fields
    await page.click('[data-testid="button-create-invoice"]');
    await page.click('[data-testid="button-save-invoice"]');

    // Should show validation errors
    await expect(page.locator('[data-error="customerId"]')).toBeVisible();
  });

  test('should show overdue invoices', async ({ page }) => {
    // Filter by overdue
    await page.click('[data-testid="filter-status"]');
    await page.click('[data-testid="status-overdue"]');

    // Should show overdue badge
    const overdueInvoices = page.locator('[data-testid="invoice-item"][data-status="overdue"]');
    expect(await overdueInvoices.count()).toBeGreaterThan(0);
  });

  test('should export invoices to CSV', async ({ page }) => {
    // Click export button
    const downloadPromise = page.waitForEvent('download');
    await page.click('[data-testid="button-export-csv"]');

    const download = await downloadPromise;

    // Check filename
    expect(download.suggestedFilename()).toMatch(/invoices.*\.csv/);
  });

  test('should handle recurring invoices', async ({ page }) => {
    await page.click('[data-testid="button-create-invoice"]');
    await page.selectOption('[name="customerId"]', { index: 1 });

    // Add line item
    await page.click('[data-testid="button-add-line-item"]');
    await page.fill('[name="lineItems[0].description"]', 'Monthly Service');
    await page.fill('[name="lineItems[0].quantity"]', '1');
    await page.fill('[name="lineItems[0].unitPrice"]', '100.00');

    // Enable recurring
    await page.check('[name="recurring"]');
    await page.selectOption('[name="recurringFrequency"]', 'monthly');
    await page.fill('[name="recurringEndDate"]', '2025-12-31');

    // Save invoice
    await page.click('[data-testid="button-save-invoice"]');

    // Should show recurring indicator
    await expect(page.locator('[data-testid="recurring-badge"]')).toBeVisible();
  });

  test('should be mobile responsive', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Invoice list should still be usable
    await expect(page.locator('[data-testid="invoice-list"]')).toBeVisible();

    // Should be able to view invoice details
    await page.locator('[data-testid="invoice-item"]').first().click();
    await expect(page.locator('[data-testid="invoice-details"]')).toBeVisible();
  });

  test('should print invoice', async ({ page }) => {
    // Click on first invoice
    await page.locator('[data-testid="invoice-item"]').first().click();

    // Click print button
    await page.click('[data-testid="button-print-invoice"]');

    // Should open print dialog (in real test, would mock print)
    // For now, just check that the print-friendly view is shown
    await expect(page.locator('[data-testid="print-view"]')).toBeVisible();
  });
});
