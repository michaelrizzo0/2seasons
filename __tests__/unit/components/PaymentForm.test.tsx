import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, test, jest } from '@jest/globals';
import PaymentForm from '@/components/ui/PaymentForm';

// Mock Stripe
jest.mock('@stripe/react-stripe-js', () => ({
  useStripe: () => ({
    confirmPayment: jest.fn(() => Promise.resolve({ error: null }))
  }),
  useElements: () => ({
    getElement: jest.fn(() => ({}))
  }),
  CardElement: () => <div>Card Element</div>
}));

describe('PaymentForm Component', () => {
  const mockOnSuccess = jest.fn();
  const mockOnError = jest.fn();

  test('renders payment form', () => {
    render(
      <PaymentForm
        amount={10000}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
      />
    );

    expect(screen.getByText(/card element/i)).toBeInTheDocument();
  });

  test('displays correct amount', () => {
    render(
      <PaymentForm
        amount={15000}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
      />
    );

    expect(screen.getByText(/\$150\.00/)).toBeInTheDocument();
  });

  test('disables submit button while processing', () => {
    render(
      <PaymentForm
        amount={10000}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
      />
    );

    const submitButton = screen.getByRole('button', { name: /pay/i });
    fireEvent.click(submitButton);

    expect(submitButton).toBeDisabled();
  });

  test('validates card input before submission', () => {
    render(
      <PaymentForm
        amount={10000}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
      />
    );

    const submitButton = screen.getByRole('button', { name: /pay/i });
    fireEvent.click(submitButton);

    // Should not call onSuccess if card is invalid
    expect(mockOnSuccess).not.toHaveBeenCalled();
  });
});
