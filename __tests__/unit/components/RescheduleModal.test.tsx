import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, test, jest } from '@jest/globals';
import RescheduleModal from '@/components/bookings/RescheduleModal';

describe('RescheduleModal Component', () => {
  const mockBooking = {
    id: 'test-123',
    scheduled_date: '2025-12-20',
    time_slot: '09:00-12:00',
    customer_name: 'Test Customer'
  };
  const mockOnClose = jest.fn();
  const mockOnReschedule = jest.fn();

  test('renders modal with booking details', () => {
    render(
      <RescheduleModal
        booking={mockBooking}
        isOpen={true}
        onClose={mockOnClose}
        onReschedule={mockOnReschedule}
      />
    );

    expect(screen.getByText(/test customer/i)).toBeInTheDocument();
    expect(screen.getByText(/december 20/i)).toBeInTheDocument();
  });

  test('allows selecting new date', () => {
    render(
      <RescheduleModal
        booking={mockBooking}
        isOpen={true}
        onClose={mockOnClose}
        onReschedule={mockOnReschedule}
      />
    );

    const dateInput = screen.getByLabelText(/new date/i);
    fireEvent.change(dateInput, { target: { value: '2025-12-25' } });

    expect(dateInput).toHaveValue('2025-12-25');
  });

  test('prevents selecting past dates', () => {
    render(
      <RescheduleModal
        booking={mockBooking}
        isOpen={true}
        onClose={mockOnClose}
        onReschedule={mockOnReschedule}
      />
    );

    const dateInput = screen.getByLabelText(/new date/i);
    const pastDate = '2020-01-01';

    fireEvent.change(dateInput, { target: { value: pastDate } });

    const submitButton = screen.getByText(/confirm reschedule/i);
    fireEvent.click(submitButton);

    expect(mockOnReschedule).not.toHaveBeenCalled();
  });

  test('calls onReschedule with new date and time', () => {
    render(
      <RescheduleModal
        booking={mockBooking}
        isOpen={true}
        onClose={mockOnClose}
        onReschedule={mockOnReschedule}
      />
    );

    const dateInput = screen.getByLabelText(/new date/i);
    const timeSelect = screen.getByLabelText(/time slot/i);

    fireEvent.change(dateInput, { target: { value: '2025-12-25' } });
    fireEvent.change(timeSelect, { target: { value: '13:00-16:00' } });

    const submitButton = screen.getByText(/confirm reschedule/i);
    fireEvent.click(submitButton);

    expect(mockOnReschedule).toHaveBeenCalledWith({
      bookingId: 'test-123',
      newDate: '2025-12-25',
      newTimeSlot: '13:00-16:00'
    });
  });
});
