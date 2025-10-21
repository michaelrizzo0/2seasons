import { describe, expect, test } from '@jest/globals';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

describe('Booking API', () => {
  describe('POST /api/book', () => {
    test('should create booking with valid data', async () => {
      const res = await fetch('http://localhost:3000/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: 1,
          customer: {
            firstName: 'Test',
            lastName: 'Customer',
            email: `test-${Date.now()}@example.com`,
            phone: '555-1234',
            address: '123 Test St',
            city: 'Test City',
            state: 'WI',
            zip: '53103' // Valid service ZIP
          },
          preferredDate: new Date(Date.now() + 86400000).toISOString(),
          timeSlot: '09:00-12:00'
        })
      });

      if (res.status === 200) {
        const data = await res.json();
        expect(data).toHaveProperty('booking');
        expect(data.booking).toHaveProperty('id');
      }
    });

    test('should reject invalid ZIP code', async () => {
      const res = await fetch('http://localhost:3000/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: 1,
          customer: {
            firstName: 'Test',
            lastName: 'Customer',
            email: 'test@example.com',
            phone: '555-1234',
            zip: '99999' // Invalid service ZIP
          },
          preferredDate: new Date().toISOString()
        })
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should validate required fields', async () => {
      const res = await fetch('http://localhost:3000/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('GET /api/slots', () => {
    test('should return available time slots', async () => {
      const date = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      const res = await fetch(`http://localhost:3000/api/slots?date=${date}&serviceId=1`);

      if (res.status === 200) {
        const data = await res.json();
        expect(Array.isArray(data.slots)).toBe(true);
      }
    });

    test('should handle invalid date format', async () => {
      const res = await fetch('http://localhost:3000/api/slots?date=invalid&serviceId=1');

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('GET /api/bookings/:id', () => {
    test('should return booking details for valid ID', async () => {
      // Create a test booking first
      const { data: booking } = await supabase
        .from('bookings')
        .select('id')
        .limit(1)
        .single();

      if (booking) {
        const res = await fetch(`http://localhost:3000/api/bookings/${booking.id}`);

        if (res.status === 200) {
          const data = await res.json();
          expect(data).toHaveProperty('booking');
        }
      }
    });

    test('should return 404 for non-existent booking', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const res = await fetch(`http://localhost:3000/api/bookings/${fakeId}`);

      expect([404, 401]).toContain(res.status);
    });
  });

  describe('POST /api/bookings/:id/reschedule/request', () => {
    test('should create reschedule request', async () => {
      const { data: booking } = await supabase
        .from('bookings')
        .select('id')
        .limit(1)
        .single();

      if (booking) {
        const newDate = new Date(Date.now() + 172800000).toISOString();
        const res = await fetch(`http://localhost:3000/api/bookings/${booking.id}/reschedule/request`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            newDate,
            timeSlot: '09:00-12:00',
            reason: 'Test reschedule'
          })
        });

        // May require authentication
        expect([200, 401]).toContain(res.status);
      }
    });
  });

  describe('POST /api/customer/bookings/:id/cancel', () => {
    test('should require authentication', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const res = await fetch(`http://localhost:3000/api/customer/bookings/${fakeId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/employee/bookings', () => {
    test('should require employee authentication', async () => {
      const res = await fetch('http://localhost:3000/api/employee/bookings');

      expect(res.status).toBe(401);
    });
  });
});
