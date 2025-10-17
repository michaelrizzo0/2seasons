/**
 * Integration Tests for GDPR Data Export API
 * Tests /api/customer/export-data endpoint
 */

import { NextRequest } from 'next/server';
import { POST, GET } from '@/app/api/customer/export-data/route';

// Mock Supabase
jest.mock('@/lib/supabase-admin', () => ({
  getSupabaseAdmin: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(() => ({
            data: {
              id: 'test-customer-id',
              email: 'test@example.com',
              first_name: 'Test',
              last_name: 'Customer',
            },
            error: null,
          })),
        })),
      })),
    })),
  })),
}));

// Mock data-protection module
jest.mock('@/lib/data-protection', () => ({
  exportCustomerDataJSON: jest.fn(async (customerId) => ({
    personalInfo: {
      customerId,
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'Customer',
    },
    appointments: [],
    invoices: [],
    exportedAt: new Date().toISOString(),
    gdprCompliance: {
      article: '15',
      name: 'Right of Access',
    },
  })),
  exportCustomerDataCSV: jest.fn(async () =>
    'email,firstName,lastName\ntest@example.com,Test,Customer'
  ),
  logDataAccess: jest.fn(),
}));

describe('GDPR Data Export API', () => {
  describe('POST /api/customer/export-data', () => {
    test('should export customer data as JSON', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/export-data', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
          format: 'json',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('personalInfo');
      expect(data).toHaveProperty('gdprCompliance');
      expect(data.gdprCompliance.article).toBe('15');
    });

    test('should export customer data as CSV', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/export-data', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
          format: 'csv',
        }),
      });

      const response = await POST(request);
      const text = await response.text();

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toContain('text/csv');
      expect(text).toContain('email,firstName,lastName');
    });

    test('should return 400 if customer ID missing', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/export-data', {
        method: 'POST',
        body: JSON.stringify({
          format: 'json',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('Customer ID is required');
    });

    test('should default to JSON format', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/export-data', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
        }),
      });

      const response = await POST(request);

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toContain('application/json');
    });

    test('should include GDPR headers', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/export-data', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
          format: 'json',
        }),
      });

      const response = await POST(request);

      expect(response.headers.get('X-GDPR-Request')).toBe('Article 15 - Right of Access');
    });

    test('should set correct filename for download', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/export-data', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
          format: 'json',
        }),
      });

      const response = await POST(request);
      const contentDisposition = response.headers.get('Content-Disposition');

      expect(contentDisposition).toContain('attachment');
      expect(contentDisposition).toContain('customer-data-test-customer-id.json');
    });
  });

  describe('GET /api/customer/export-data', () => {
    test('should export customer data via GET', async () => {
      const request = new NextRequest(
        'http://localhost:3000/api/customer/export-data?customerId=test-customer-id&format=json'
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('personalInfo');
    });

    test('should return 400 if customer ID missing in query', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/export-data');

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('Customer ID is required');
    });
  });

  describe('Error Handling', () => {
    test('should handle database errors gracefully', async () => {
      // Mock a database error
      const supabaseAdminModule = await import('@/lib/supabase-admin');
      (supabaseAdminModule.getSupabaseAdmin as jest.Mock).mockImplementationOnce(() => ({
        from: jest.fn(() => ({
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => ({
                data: null,
                error: { message: 'Database error' },
              })),
            })),
          })),
        })),
      }));

      const request = new NextRequest('http://localhost:3000/api/customer/export-data', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
          format: 'json',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toContain('Customer not found');
    });

    test('should handle invalid JSON in request body', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/export-data', {
        method: 'POST',
        body: 'invalid json',
      });

      const response = await POST(request);

      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('Security', () => {
    test('should log data access', async () => {
      const dataProtectionModule = await import('@/lib/data-protection');
      (dataProtectionModule.logDataAccess as jest.Mock).mockClear();

      const request = new NextRequest('http://localhost:3000/api/customer/export-data', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
          format: 'json',
        }),
      });

      await POST(request);

      expect(dataProtectionModule.logDataAccess).toHaveBeenCalledWith(
        expect.objectContaining({
          customerId: 'test-customer-id',
          accessType: 'export',
          reason: expect.stringContaining('GDPR'),
        })
      );
    });
  });
});
