import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, test, jest } from '@jest/globals';
import Calendar from '@/components/employee/Calendar';

describe('Calendar Component', () => {
  const mockBookings = [
    {
      id: '1',
      title: 'HVAC Maintenance',
      start: new Date('2025-12-20T09:00:00'),
      end: new Date('2025-12-20T12:00:00'),
      customer: 'John Doe',
      technician: 'Tech 1'
    },
    {
      id: '2',
      title: 'AC Repair',
      start: new Date('2025-12-21T13:00:00'),
      end: new Date('2025-12-21T16:00:00'),
      customer: 'Jane Smith',
      technician: 'Tech 2'
    }
  ];

  test('renders calendar view', () => {
    render(<Calendar bookings={mockBookings} />);

    expect(screen.getByText(/december/i)).toBeInTheDocument();
  });

  test('displays bookings on calendar', () => {
    render(<Calendar bookings={mockBookings} />);

    expect(screen.getByText(/hvac maintenance/i)).toBeInTheDocument();
    expect(screen.getByText(/ac repair/i)).toBeInTheDocument();
  });

  test('allows switching between month/week/day views', () => {
    render(<Calendar bookings={mockBookings} />);

    const weekButton = screen.getByText(/week/i);
    fireEvent.click(weekButton);

    expect(screen.getByText(/week view/i)).toBeInTheDocument();

    const dayButton = screen.getByText(/day/i);
    fireEvent.click(dayButton);

    expect(screen.getByText(/day view/i)).toBeInTheDocument();
  });

  test('navigates to next/previous month', () => {
    render(<Calendar bookings={mockBookings} />);

    const nextButton = screen.getByLabelText(/next month/i);
    fireEvent.click(nextButton);

    expect(screen.getByText(/january/i)).toBeInTheDocument();

    const prevButton = screen.getByLabelText(/previous month/i);
    fireEvent.click(prevButton);

    expect(screen.getByText(/december/i)).toBeInTheDocument();
  });

  test('filters bookings by technician', () => {
    render(<Calendar bookings={mockBookings} />);

    const techFilter = screen.getByLabelText(/filter by technician/i);
    fireEvent.change(techFilter, { target: { value: 'Tech 1' } });

    expect(screen.getByText(/hvac maintenance/i)).toBeInTheDocument();
    expect(screen.queryByText(/ac repair/i)).not.toBeInTheDocument();
  });

  test('opens booking details on event click', () => {
    const mockOnEventClick = jest.fn();

    render(
      <Calendar
        bookings={mockBookings}
        onEventClick={mockOnEventClick}
      />
    );

    const booking = screen.getByText(/hvac maintenance/i);
    fireEvent.click(booking);

    expect(mockOnEventClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: '1' })
    );
  });

  test('highlights current day', () => {
    render(<Calendar bookings={mockBookings} />);

    const today = new Date().getDate();
    const todayCell = screen.getByText(today.toString());

    expect(todayCell).toHaveClass('current-day');
  });
});
