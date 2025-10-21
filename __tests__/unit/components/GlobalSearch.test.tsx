import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, test, jest } from '@jest/globals';
import GlobalSearch from '@/components/employee/GlobalSearch';

// Mock API
global.fetch = jest.fn(() =>
  Promise.resolve({
    json: () => Promise.resolve({
      results: [
        { id: '1', type: 'customer', name: 'John Doe' },
        { id: '2', type: 'booking', name: 'Booking #1234' }
      ]
    })
  })
) as jest.Mock;

describe('GlobalSearch Component', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('renders search input', () => {
    render(<GlobalSearch />);

    expect(screen.getByPlaceholderText(/search/i)).toBeInTheDocument();
  });

  test('triggers search on input change', async () => {
    render(<GlobalSearch />);

    const searchInput = screen.getByPlaceholderText(/search/i);
    fireEvent.change(searchInput, { target: { value: 'john' } });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/search'),
        expect.any(Object)
      );
    }, { timeout: 1000 });
  });

  test('debounces search input', async () => {
    render(<GlobalSearch />);

    const searchInput = screen.getByPlaceholderText(/search/i);

    // Type multiple characters quickly
    fireEvent.change(searchInput, { target: { value: 'j' } });
    fireEvent.change(searchInput, { target: { value: 'jo' } });
    fireEvent.change(searchInput, { target: { value: 'joh' } });

    // Should only call fetch once after debounce
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledTimes(1);
    }, { timeout: 1000 });
  });

  test('displays search results', async () => {
    render(<GlobalSearch />);

    const searchInput = screen.getByPlaceholderText(/search/i);
    fireEvent.change(searchInput, { target: { value: 'john' } });

    await waitFor(() => {
      expect(screen.getByText(/john doe/i)).toBeInTheDocument();
      expect(screen.getByText(/booking #1234/i)).toBeInTheDocument();
    });
  });

  test('clears results when search is cleared', async () => {
    render(<GlobalSearch />);

    const searchInput = screen.getByPlaceholderText(/search/i);

    // Enter search
    fireEvent.change(searchInput, { target: { value: 'john' } });

    await waitFor(() => {
      expect(screen.getByText(/john doe/i)).toBeInTheDocument();
    });

    // Clear search
    fireEvent.change(searchInput, { target: { value: '' } });

    await waitFor(() => {
      expect(screen.queryByText(/john doe/i)).not.toBeInTheDocument();
    });
  });

  test('handles keyboard navigation', () => {
    render(<GlobalSearch />);

    const searchInput = screen.getByPlaceholderText(/search/i);

    // Test Cmd+K shortcut to focus search
    fireEvent.keyDown(document, { key: 'k', metaKey: true });

    expect(searchInput).toHaveFocus();
  });
});
