import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, test, jest } from '@jest/globals';
import BookingModal from '@/components/employee/BookingModal';

// Mock dependencies
jest.mock('@/lib/supabase/client', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ data: [], error: null }))
      })),
      insert: jest.fn(() => Promise.resolve({ data: {}, error: null }))
    }))
  }))
}));

describe('BookingModal Component', () => {
  const mockOnClose = jest.fn();
  const mockOnSuccess = jest.fn();

  test('renders modal when open', () => {
    render(
      <BookingModal
        isOpen={true}
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
      />
    );

    expect(screen.getByText(/new booking/i)).toBeInTheDocument();
  });

  test('does not render when closed', () => {
    const { container } = render(
      <BookingModal
        isOpen={false}
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  test('calls onClose when cancel is clicked', () => {
    render(
      <BookingModal
        isOpen={true}
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
      />
    );

    const cancelButton = screen.getByText(/cancel/i);
    fireEvent.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  test('validates required fields before submission', async () => {
    render(
      <BookingModal
        isOpen={true}
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
      />
    );

    const submitButton = screen.getByText(/create booking/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/required/i)).toBeInTheDocument();
    });
  });

  test('submits form with valid data', async () => {
    render(
      <BookingModal
        isOpen={true}
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
      />
    );

    // Fill form fields
    const customerField = screen.getByLabelText(/customer/i);
    const serviceField = screen.getByLabelText(/service/i);
    const dateField = screen.getByLabelText(/date/i);

    fireEvent.change(customerField, { target: { value: 'Test Customer' } });
    fireEvent.change(serviceField, { target: { value: '1' } });
    fireEvent.change(dateField, { target: { value: '2025-12-25' } });

    const submitButton = screen.getByText(/create booking/i);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSuccess).toHaveBeenCalled();
    });
  });
});
