/**
 * E2E Tests for Calendar
 * Tests calendar view, appointment management, and scheduling features
 */

import { test, expect } from '@playwright/test';

test.describe('Calendar', () => {
  test.beforeEach(async ({ page }) => {
    // Login as employee
    await page.goto('/login');
    await page.fill('[name="email"]', 'admin@2seasonsheating.com');
    await page.fill('[name="password"]', 'Admin123!@#');
    await page.click('[data-testid="button-login"]');

    // Navigate to calendar
    await page.goto('/dashboard/calendar');
    await page.waitForLoadState('networkidle');
  });

  test('should display calendar with current month', async ({ page }) => {
    // Calendar should be visible
    await expect(page.locator('[data-testid="calendar-view"]')).toBeVisible();

    // Should show current month
    const currentMonth = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    await expect(page.locator('[data-testid="calendar-month"]')).toContainText(currentMonth);
  });

  test('should switch between month, week, and day views', async ({ page }) => {
    // Default to month view
    await expect(page.locator('[data-testid="calendar-month-view"]')).toBeVisible();

    // Switch to week view
    await page.click('[data-testid="button-week-view"]');
    await expect(page.locator('[data-testid="calendar-week-view"]')).toBeVisible();

    // Switch to day view
    await page.click('[data-testid="button-day-view"]');
    await expect(page.locator('[data-testid="calendar-day-view"]')).toBeVisible();

    // Switch back to month view
    await page.click('[data-testid="button-month-view"]');
    await expect(page.locator('[data-testid="calendar-month-view"]')).toBeVisible();
  });

  test('should navigate between months', async ({ page }) => {
    // Click next month
    await page.click('[data-testid="button-next-month"]');

    // Should show next month
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const expectedMonth = nextMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    await expect(page.locator('[data-testid="calendar-month"]')).toContainText(expectedMonth);

    // Click previous month
    await page.click('[data-testid="button-prev-month"]');
    await page.click('[data-testid="button-prev-month"]');

    // Should show previous month
    const prevMonth = new Date();
    prevMonth.setMonth(prevMonth.getMonth() - 1);
    const expectedPrevMonth = prevMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    await expect(page.locator('[data-testid="calendar-month"]')).toContainText(expectedPrevMonth);
  });

  test('should create new appointment', async ({ page }) => {
    // Click on a date
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);

    // Should open appointment creation modal
    await expect(page.locator('[data-testid="appointment-modal"]')).toBeVisible();

    // Fill appointment details
    await page.selectOption('[name="customerId"]', { label: 'John Doe' });
    await page.selectOption('[name="serviceType"]', 'maintenance');
    await page.fill('[name="startTime"]', '09:00');
    await page.fill('[name="endTime"]', '10:00');
    await page.fill('[name="notes"]', 'Annual maintenance check');

    // Save appointment
    await page.click('[data-testid="button-save-appointment"]');

    // Should show success message
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();

    // Appointment should appear on calendar
    await expect(page.locator(`[data-date="${tomorrow.toISOString().split('T')[0]}"] [data-testid="appointment"]`)).toBeVisible();
  });

  test('should display existing appointments', async ({ page }) => {
    // Should show appointments on calendar
    const appointments = page.locator('[data-testid="appointment"]');
    const count = await appointments.count();

    expect(count).toBeGreaterThan(0);
  });

  test('should open appointment details on click', async ({ page }) => {
    // Click on an appointment
    await page.locator('[data-testid="appointment"]').first().click();

    // Should open details modal
    await expect(page.locator('[data-testid="appointment-details-modal"]')).toBeVisible();

    // Should show appointment information
    await expect(page.locator('[data-testid="customer-name"]')).toBeVisible();
    await expect(page.locator('[data-testid="service-type"]')).toBeVisible();
    await expect(page.locator('[data-testid="appointment-time"]')).toBeVisible();
  });

  test('should edit appointment', async ({ page }) => {
    // Click on an appointment
    await page.locator('[data-testid="appointment"]').first().click();

    // Click edit button
    await page.click('[data-testid="button-edit-appointment"]');

    // Should open edit modal
    await expect(page.locator('[data-testid="appointment-modal"]')).toBeVisible();

    // Edit notes
    await page.fill('[name="notes"]', 'Updated notes for appointment');

    // Save changes
    await page.click('[data-testid="button-save-appointment"]');

    // Should show success message
    await expect(page.locator('[data-testid="success-message"]')).toContainText('updated');
  });

  test('should delete appointment', async ({ page }) => {
    // Click on an appointment
    await page.locator('[data-testid="appointment"]').first().click();

    // Click delete button
    await page.click('[data-testid="button-delete-appointment"]');

    // Should show confirmation dialog
    await expect(page.locator('[data-testid="delete-confirmation"]')).toBeVisible();

    // Confirm deletion
    await page.click('[data-testid="button-confirm-delete"]');

    // Should show success message
    await expect(page.locator('[data-testid="success-message"]')).toContainText('deleted');
  });

  test('should drag and drop appointment to reschedule', async ({ page }) => {
    // Find an appointment
    const appointment = page.locator('[data-testid="appointment"]').first();

    // Drag to new date
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 2);
    const newDateCell = page.locator(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);

    await appointment.dragTo(newDateCell);

    // Should show confirmation dialog
    await expect(page.locator('[data-testid="reschedule-confirmation"]')).toBeVisible();

    // Confirm reschedule
    await page.click('[data-testid="button-confirm-reschedule"]');

    // Appointment should now be on new date
    await expect(page.locator(`[data-date="${tomorrow.toISOString().split('T')[0]}"] [data-testid="appointment"]`)).toBeVisible();
  });

  test('should filter appointments by technician', async ({ page }) => {
    // Open technician filter
    await page.click('[data-testid="filter-technician"]');

    // Select a technician
    await page.click('[data-testid="technician-john-smith"]');

    // Should only show John's appointments
    const appointments = page.locator('[data-testid="appointment"]');
    const count = await appointments.count();

    // Verify all visible appointments are for John
    for (let i = 0; i < count; i++) {
      await appointments.nth(i).click();
      await expect(page.locator('[data-testid="technician-name"]')).toContainText('John Smith');
      await page.keyboard.press('Escape'); // Close modal
    }
  });

  test('should filter appointments by service type', async ({ page }) => {
    // Open service type filter
    await page.click('[data-testid="filter-service-type"]');

    // Select maintenance
    await page.click('[data-testid="service-type-maintenance"]');

    // Should only show maintenance appointments
    const appointments = page.locator('[data-testid="appointment"]');
    const count = await appointments.count();

    for (let i = 0; i < count; i++) {
      await appointments.nth(i).click();
      await expect(page.locator('[data-testid="service-type"]')).toContainText('Maintenance');
      await page.keyboard.press('Escape');
    }
  });

  test('should filter appointments by status', async ({ page }) => {
    // Open status filter
    await page.click('[data-testid="filter-status"]');

    // Select confirmed
    await page.click('[data-testid="status-confirmed"]');

    // Should only show confirmed appointments
    const appointments = page.locator('[data-testid="appointment"]');
    const count = await appointments.count();

    for (let i = 0; i < count; i++) {
      await appointments.nth(i).click();
      await expect(page.locator('[data-testid="appointment-status"]')).toContainText('Confirmed');
      await page.keyboard.press('Escape');
    }
  });

  test('should show appointment conflicts', async ({ page }) => {
    // Try to create overlapping appointment
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);

    // Fill with overlapping time
    await page.selectOption('[name="customerId"]', { index: 1 });
    await page.selectOption('[name="serviceType"]', 'maintenance');
    await page.selectOption('[name="technicianId"]', { index: 1 });
    await page.fill('[name="startTime"]', '09:00');
    await page.fill('[name="endTime"]', '10:00');

    // Save appointment
    await page.click('[data-testid="button-save-appointment"]');

    // Try to create another appointment at same time with same technician
    await page.keyboard.press('Escape'); // Close first modal
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);

    await page.selectOption('[name="customerId"]', { index: 2 });
    await page.selectOption('[name="serviceType"]', 'maintenance');
    await page.selectOption('[name="technicianId"]', { index: 1 }); // Same technician
    await page.fill('[name="startTime"]', '09:30');
    await page.fill('[name="endTime"]', '10:30');

    // Should show conflict warning
    await expect(page.locator('[data-testid="conflict-warning"]')).toBeVisible();
  });

  test('should export calendar to PDF', async ({ page }) => {
    // Click export button
    const downloadPromise = page.waitForEvent('download');
    await page.click('[data-testid="button-export-pdf"]');

    const download = await downloadPromise;

    // Check filename
    expect(download.suggestedFilename()).toMatch(/calendar.*\.pdf/);
  });

  test('should search for appointments', async ({ page }) => {
    // Enter search query
    await page.fill('[data-testid="search-appointments"]', 'John Doe');

    // Should filter appointments by customer name
    await page.waitForTimeout(500); // Debounce

    const appointments = page.locator('[data-testid="appointment"]');
    const count = await appointments.count();

    // All visible appointments should be for John Doe
    for (let i = 0; i < count; i++) {
      await appointments.nth(i).click();
      await expect(page.locator('[data-testid="customer-name"]')).toContainText('John Doe');
      await page.keyboard.press('Escape');
    }
  });

  test('should show today button and navigate to current date', async ({ page }) => {
    // Navigate to a different month
    await page.click('[data-testid="button-next-month"]');
    await page.click('[data-testid="button-next-month"]');

    // Click today button
    await page.click('[data-testid="button-today"]');

    // Should navigate back to current month
    const currentMonth = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    await expect(page.locator('[data-testid="calendar-month"]')).toContainText(currentMonth);

    // Today should be highlighted
    const today = new Date().toISOString().split('T')[0];
    await expect(page.locator(`[data-date="${today}"]`)).toHaveClass(/today/);
  });

  test('should be mobile responsive', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Calendar should still be visible and usable
    await expect(page.locator('[data-testid="calendar-view"]')).toBeVisible();

    // Navigation buttons should be accessible
    await page.click('[data-testid="button-next-month"]');
    await expect(page.locator('[data-testid="calendar-month"]')).toBeVisible();
  });

  test('should validate appointment time ranges', async ({ page }) => {
    // Try to create appointment with end time before start time
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.click(`[data-date="${tomorrow.toISOString().split('T')[0]}"]`);

    await page.selectOption('[name="customerId"]', { index: 1 });
    await page.selectOption('[name="serviceType"]', 'maintenance');
    await page.fill('[name="startTime"]', '10:00');
    await page.fill('[name="endTime"]', '09:00'); // Before start time

    // Should show validation error
    await expect(page.locator('[data-error="endTime"]')).toContainText('must be after start time');
  });

  test('should show loading state while fetching appointments', async ({ page }) => {
    // Reload page
    await page.reload();

    // Should show loading indicator
    await expect(page.locator('[data-testid="loading-calendar"]')).toBeVisible();

    // Wait for appointments to load
    await page.waitForLoadState('networkidle');

    // Loading should disappear
    await expect(page.locator('[data-testid="loading-calendar"]')).not.toBeVisible();
  });
});
