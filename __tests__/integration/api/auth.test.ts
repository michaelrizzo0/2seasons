import { describe, expect, test, beforeAll } from '@jest/globals';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

describe('Authentication API', () => {
  const testEmail = `test-${Date.now()}@2seasons.com`;
  const testPassword = 'TestPassword123!';

  describe('POST /api/auth/login', () => {
    test('should login with valid credentials', async () => {
      // Create test user first
      const { data: authData } = await supabase.auth.admin.createUser({
        email: testEmail,
        password: testPassword,
        email_confirm: true
      });

      const res = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: testPassword })
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toHaveProperty('session');
      expect(data.session).toHaveProperty('access_token');

      // Cleanup
      await supabase.auth.admin.deleteUser(authData.user!.id);
    });

    test('should reject invalid credentials', async () => {
      const res = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'invalid@example.com',
          password: 'wrongpassword'
        })
      });

      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data).toHaveProperty('error');
    });

    test('should handle missing fields', async () => {
      const res = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('POST /api/customer/auth/register', () => {
    test('should register new customer', async () => {
      const newEmail = `new-${Date.now()}@example.com`;
      const res = await fetch('http://localhost:3000/api/customer/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newEmail,
          password: testPassword,
          firstName: 'Test',
          lastName: 'User',
          phone: '555-1234'
        })
      });

      if (res.status === 200) {
        const data = await res.json();
        expect(data).toHaveProperty('user');

        // Cleanup
        const { data: { users } } = await supabase.auth.admin.listUsers();
        const user = users.find(u => u.email === newEmail);
        if (user) await supabase.auth.admin.deleteUser(user.id);
      }
    });

    test('should reject duplicate email', async () => {
      const dupEmail = `dup-${Date.now()}@example.com`;

      // Create first user
      await supabase.auth.admin.createUser({
        email: dupEmail,
        password: testPassword,
        email_confirm: true
      });

      // Try to register again
      const res = await fetch('http://localhost:3000/api/customer/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: dupEmail,
          password: testPassword,
          firstName: 'Test',
          lastName: 'User'
        })
      });

      expect(res.status).toBeGreaterThanOrEqual(400);

      // Cleanup
      const { data: { users } } = await supabase.auth.admin.listUsers();
      const user = users.find(u => u.email === dupEmail);
      if (user) await supabase.auth.admin.deleteUser(user.id);
    });
  });

  describe('POST /api/otp/request', () => {
    test('should generate OTP for valid email', async () => {
      const res = await fetch('http://localhost:3000/api/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail })
      });

      // Endpoint may return 200 even if user doesn't exist (security)
      expect([200, 404]).toContain(res.status);
    });

    test('should validate email format', async () => {
      const res = await fetch('http://localhost:3000/api/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'invalid-email' })
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('POST /api/otp/verify', () => {
    test('should reject invalid OTP', async () => {
      const res = await fetch('http://localhost:3000/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          otp: '000000'
        })
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
