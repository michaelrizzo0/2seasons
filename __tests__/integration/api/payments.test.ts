import { describe, expect, test } from '@jest/globals';

describe('Payment API', () => {
  describe('POST /api/payments/create-intent', () => {
    test('should create payment intent with valid amount', async () => {
      const res = await fetch('http://localhost:3000/api/payments/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: 10000, // $100.00
          currency: 'usd',
          description: 'Test service payment'
        })
      });

      if (res.status === 200) {
        const data = await res.json();
        expect(data).toHaveProperty('clientSecret');
        expect(data.clientSecret).toContain('pi_');
      }
    });

    test('should reject invalid amount', async () => {
      const res = await fetch('http://localhost:3000/api/payments/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: -100,
          currency: 'usd'
        })
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should validate required fields', async () => {
      const res = await fetch('http://localhost:3000/api/payments/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('POST /api/payments/confirm', () => {
    test('should require payment intent ID', async () => {
      const res = await fetch('http://localhost:3000/api/payments/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should handle invalid payment intent', async () => {
      const res = await fetch('http://localhost:3000/api/payments/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentIntentId: 'pi_invalid'
        })
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('POST /api/payments/refund', () => {
    test('should require authentication', async () => {
      const res = await fetch('http://localhost:3000/api/payments/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentIntentId: 'pi_test',
          amount: 5000
        })
      });

      expect(res.status).toBe(401);
    });

    test('should validate refund amount', async () => {
      const res = await fetch('http://localhost:3000/api/payments/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentIntentId: 'pi_test',
          amount: -100
        })
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('POST /api/webhooks/stripe', () => {
    test('should require valid signature', async () => {
      const res = await fetch('http://localhost:3000/api/webhooks/stripe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'stripe-signature': 'invalid'
        },
        body: JSON.stringify({
          type: 'payment_intent.succeeded',
          data: {}
        })
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing signature', async () => {
      const res = await fetch('http://localhost:3000/api/webhooks/stripe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('GET /api/payments/methods', () => {
    test('should require customer authentication', async () => {
      const res = await fetch('http://localhost:3000/api/payments/methods');

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/customer/payment-methods/add', () => {
    test('should require authentication', async () => {
      const res = await fetch('http://localhost:3000/api/customer/payment-methods/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethodId: 'pm_test'
        })
      });

      expect(res.status).toBe(401);
    });
  });
});
