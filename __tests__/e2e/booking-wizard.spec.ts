/**
 * E2E Tests for Booking Wizard
 * Tests the complete booking flow from start to confirmation
 */

import { test, expect } from '@playwright/test';

test.describe('Booking Wizard', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to booking page
    await page.goto('/booking');

    // Wait for page to load
    await page.waitForLoadState('networkidle');
  });

  test('should complete full booking flow', async ({ page }) => {
    // Step 1: Select service type
    await expect(page.locator('h1')).toContainText('Book a Service');
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    // Step 2: Select date and time
    await expect(page.locator('[data-testid="calendar"]')).toBeVisible();

    // Select a date (3 days from now)
    const threeDaysLater = new Date();
    threeDaysLater.setDate(threeDaysLater.getDate() + 3);
    const dateButton = page.locator(`[data-date="${threeDaysLater.toISOString().split('T')[0]}"]`);
    await dateButton.click();

    // Select a time slot
    await page.click('[data-testid="time-slot-09:00"]');
    await page.click('[data-testid="button-next"]');

    // Step 3: Enter customer information
    await page.fill('[name="firstName"]', 'John');
    await page.fill('[name="lastName"]', 'Doe');
    await page.fill('[name="email"]', 'john.doe@example.com');
    await page.fill('[name="phone"]', '555-123-4567');
    await page.fill('[name="address"]', '123 Main St');
    await page.fill('[name="city"]', 'Portland');
    await page.fill('[name="state"]', 'OR');
    await page.fill('[name="zipCode"]', '97201');
    await page.click('[data-testid="button-next"]');

    // Step 4: Review and confirm
    await expect(page.locator('[data-testid="booking-summary"]')).toBeVisible();
    await expect(page.locator('[data-testid="service-type-display"]')).toContainText('Maintenance');
    await expect(page.locator('[data-testid="customer-name-display"]')).toContainText('John Doe');
    await expect(page.locator('[data-testid="customer-email-display"]')).toContainText('john.doe@example.com');

    // Confirm booking
    await page.click('[data-testid="button-confirm"]');

    // Step 5: Confirmation page
    await expect(page.locator('[data-testid="booking-confirmation"]')).toBeVisible();
    await expect(page.locator('h1')).toContainText('Booking Confirmed');
    await expect(page.locator('[data-testid="confirmation-number"]')).toBeVisible();
  });

  test('should allow going back to previous steps', async ({ page }) => {
    // Step 1: Select service
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    // Step 2: Go back
    await page.click('[data-testid="button-back"]');

    // Should be back on service selection
    await expect(page.locator('[data-testid="service-type-maintenance"]')).toBeVisible();
  });

  test('should validate required fields', async ({ page }) => {
    // Navigate to customer info step
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    // Select date and time
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);
    await page.click('[data-testid="time-slot-09:00"]');
    await page.click('[data-testid="button-next"]');

    // Try to proceed without filling required fields
    await page.click('[data-testid="button-next"]');

    // Should show validation errors
    await expect(page.locator('[data-error="firstName"]')).toBeVisible();
    await expect(page.locator('[data-error="email"]')).toBeVisible();
    await expect(page.locator('[data-error="phone"]')).toBeVisible();
  });

  test('should validate email format', async ({ page }) => {
    // Navigate to customer info step
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);
    await page.click('[data-testid="time-slot-09:00"]');
    await page.click('[data-testid="button-next"]');

    // Enter invalid email
    await page.fill('[name="email"]', 'invalid-email');
    await page.locator('body').click();

    // Should show email validation error
    await expect(page.locator('[data-error="email"]')).toContainText('valid email');
  });

  test('should validate phone format', async ({ page }) => {
    // Navigate to customer info step
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);
    await page.click('[data-testid="time-slot-09:00"]');
    await page.click('[data-testid="button-next"]');

    // Enter invalid phone
    await page.fill('[name="phone"]', '123');
    await page.locator('body').click();

    // Should show phone validation error
    await expect(page.locator('[data-error="phone"]')).toContainText('valid phone');
  });

  test('should disable past dates', async ({ page }) => {
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    // Yesterday should be disabled
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const pastDateButton = page.locator(`[data-date="${yesterday.toISOString().split('T')[0]}"]`);

    await expect(pastDateButton).toBeDisabled();
  });

  test('should show only available time slots', async ({ page }) => {
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);

    // Should show time slots
    await expect(page.locator('[data-testid^="time-slot-"]')).toHaveCount(8); // Assuming 8 slots per day
  });

  test('should persist data when navigating back and forth', async ({ page }) => {
    // Step 1: Select service
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    // Step 2: Select date/time
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);
    await page.click('[data-testid="time-slot-10:00"]');
    await page.click('[data-testid="button-next"]');

    // Step 3: Fill customer info
    await page.fill('[name="firstName"]', 'Jane');
    await page.fill('[name="email"]', 'jane@example.com');

    // Go back to date selection
    await page.click('[data-testid="button-back"]');

    // Change time
    await page.click('[data-testid="time-slot-11:00"]');
    await page.click('[data-testid="button-next"]');

    // Customer info should still be there
    await expect(page.locator('[name="firstName"]')).toHaveValue('Jane');
    await expect(page.locator('[name="email"]')).toHaveValue('jane@example.com');
  });

  test('should show loading state during submission', async ({ page }) => {
    // Complete the form
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);
    await page.click('[data-testid="time-slot-09:00"]');
    await page.click('[data-testid="button-next"]');

    await page.fill('[name="firstName"]', 'Test');
    await page.fill('[name="lastName"]', 'User');
    await page.fill('[name="email"]', 'test@example.com');
    await page.fill('[name="phone"]', '555-123-4567');
    await page.fill('[name="address"]', '123 Test St');
    await page.fill('[name="city"]', 'Portland');
    await page.fill('[name="state"]', 'OR');
    await page.fill('[name="zipCode"]', '97201');
    await page.click('[data-testid="button-next"]');

    // Submit
    await page.click('[data-testid="button-confirm"]');

    // Should show loading indicator
    await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
  });

  test('should handle API errors gracefully', async ({ page }) => {
    // Mock API to return error
    await page.route('**/api/appointments', (route) => {
      route.fulfill({
        status: 500,
        body: JSON.stringify({ error: 'Server error' }),
      });
    });

    // Complete the form
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);
    await page.click('[data-testid="time-slot-09:00"]');
    await page.click('[data-testid="button-next"]');

    await page.fill('[name="firstName"]', 'Test');
    await page.fill('[name="lastName"]', 'User');
    await page.fill('[name="email"]', 'test@example.com');
    await page.fill('[name="phone"]', '555-123-4567');
    await page.fill('[name="address"]', '123 Test St');
    await page.fill('[name="city"]', 'Portland');
    await page.fill('[name="state"]', 'OR');
    await page.fill('[name="zipCode"]', '97201');
    await page.click('[data-testid="button-next"]');

    // Submit
    await page.click('[data-testid="button-confirm"]');

    // Should show error message
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="error-message"]')).toContainText('error');
  });

  test('should be mobile responsive', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Should still work on mobile
    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    // Calendar should be visible and usable
    await expect(page.locator('[data-testid="calendar"]')).toBeVisible();
  });

  test('should support keyboard navigation', async ({ page }) => {
    // Tab through form fields
    await page.click('[data-testid="service-type-maintenance"]');
    await page.keyboard.press('Enter');

    // Should advance to next step
    await expect(page.locator('[data-testid="calendar"]')).toBeVisible();
  });

  test('should have proper ARIA labels for accessibility', async ({ page }) => {
    // Check for ARIA labels
    await expect(page.locator('[aria-label="Select service type"]')).toBeVisible();

    await page.click('[data-testid="service-type-maintenance"]');
    await page.click('[data-testid="button-next"]');

    await expect(page.locator('[aria-label="Select date"]')).toBeVisible();
    await expect(page.locator('[aria-label="Select time"]')).toBeVisible();
  });
});
