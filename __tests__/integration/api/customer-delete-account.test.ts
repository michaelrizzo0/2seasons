/**
 * Integration Tests for GDPR Account Deletion API
 * Tests /api/customer/delete-account endpoint
 */

import { NextRequest } from 'next/server';
import { POST, GET } from '@/app/api/customer/delete-account/route';

// Mock Supabase
jest.mock('@/lib/supabase-admin', () => ({
  getSupabaseAdmin: jest.fn(() => ({
    from: jest.fn((table: string) => {
      const mockResponses: Record<string, unknown> = {
        customers: {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => ({
                data: {
                  id: 'test-customer-id',
                  email: 'test@example.com',
                  first_name: 'Test',
                  last_name: 'Customer',
                  deleted_at: null,
                },
                error: null,
              })),
              is: jest.fn(() => ({
                single: jest.fn(() => ({
                  data: {
                    id: 'test-customer-id',
                    email: 'test@example.com',
                    deleted_at: null,
                  },
                  error: null,
                })),
              })),
            })),
          })),
        },
        appointments: {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              in: jest.fn(() => ({
                limit: jest.fn(() => ({
                  data: [],
                  error: null,
                })),
              })),
            })),
          })),
        },
        invoices: {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              in: jest.fn(() => ({
                limit: jest.fn(() => ({
                  data: [],
                  error: null,
                })),
              })),
            })),
          })),
        },
      };

      return mockResponses[table] || mockResponses.customers;
    }),
  })),
}));

// Mock data-protection module
jest.mock('@/lib/data-protection', () => ({
  deleteCustomerData: jest.fn(async (customerId: string, options: { anonymize?: boolean }) => ({
    success: true,
    customerId,
    deletionMethod: options.anonymize ? 'anonymized' : 'deleted',
  })),
  logDataAccess: jest.fn(),
}));

describe('GDPR Account Deletion API', () => {
  describe('POST /api/customer/delete-account', () => {
    test('should delete customer account with valid confirmation', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/delete-account', {
        method: 'POST',
        headers: {
          'x-forwarded-for': '192.168.1.1',
          'user-agent': 'Mozilla/5.0',
        },
        body: JSON.stringify({
          customerId: 'test-customer-id',
          confirmationCode: 'DELETE_MY_DATA',
          reason: 'No longer need service',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.details.deletionMethod).toBe('anonymized');
    });

    test('should return 400 if customer ID missing', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/delete-account', {
        method: 'POST',
        body: JSON.stringify({
          confirmationCode: 'DELETE_MY_DATA',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('Customer ID is required');
    });

    test('should return 400 if confirmation code missing', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/delete-account', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('Confirmation code required');
    });

    test('should return 400 if confirmation code incorrect', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/delete-account', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
          confirmationCode: 'WRONG_CODE',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.message).toContain('DELETE_MY_DATA');
    });

    test('should return 409 if customer has active appointments', async () => {
      // Mock active appointments
      const supabaseAdminModule = await import('@/lib/supabase-admin');
      const originalMock = supabaseAdminModule.getSupabaseAdmin();

      (supabaseAdminModule.getSupabaseAdmin as jest.Mock).mockImplementationOnce(() => ({
        from: jest.fn((table: string) => {
          if (table === 'appointments') {
            return {
              select: jest.fn(() => ({
                eq: jest.fn(() => ({
                  in: jest.fn(() => ({
                    limit: jest.fn(() => ({
                      data: [{ id: 'appointment-1' }],
                      error: null,
                    })),
                  })),
                })),
              })),
            };
          }
          return originalMock.from(table);
        }),
      }));

      const request = new NextRequest('http://localhost:3000/api/customer/delete-account', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
          confirmationCode: 'DELETE_MY_DATA',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(409);
      expect(data.error).toContain('active appointments');
    });

    test('should return 409 if customer has unpaid invoices', async () => {
      // Mock unpaid invoices
      const supabaseAdminModule = await import('@/lib/supabase-admin');
      const originalMock = supabaseAdminModule.getSupabaseAdmin();

      (supabaseAdminModule.getSupabaseAdmin as jest.Mock).mockImplementationOnce(() => ({
        from: jest.fn((table: string) => {
          if (table === 'invoices') {
            return {
              select: jest.fn(() => ({
                eq: jest.fn(() => ({
                  in: jest.fn(() => ({
                    limit: jest.fn(() => ({
                      data: [{ id: 'invoice-1', total: 100 }],
                      error: null,
                    })),
                  })),
                })),
              })),
            };
          }
          return originalMock.from(table);
        }),
      }));

      const request = new NextRequest('http://localhost:3000/api/customer/delete-account', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
          confirmationCode: 'DELETE_MY_DATA',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(409);
      expect(data.error).toContain('unpaid invoices');
    });

    test('should log deletion request', async () => {
      const dataProtectionModule = await import('@/lib/data-protection');
      (dataProtectionModule.logDataAccess as jest.Mock).mockClear();

      const request = new NextRequest('http://localhost:3000/api/customer/delete-account', {
        method: 'POST',
        headers: {
          'x-forwarded-for': '192.168.1.1',
          'user-agent': 'Mozilla/5.0',
        },
        body: JSON.stringify({
          customerId: 'test-customer-id',
          confirmationCode: 'DELETE_MY_DATA',
        }),
      });

      await POST(request);

      expect(dataProtectionModule.logDataAccess).toHaveBeenCalledWith(
        expect.objectContaining({
          customerId: 'test-customer-id',
          accessType: 'deletion',
          ipAddress: '192.168.1.1',
          userAgent: 'Mozilla/5.0',
        })
      );
    });

    test('should support hard delete option', async () => {
      const dataProtectionModule = await import('@/lib/data-protection');
      (dataProtectionModule.deleteCustomerData as jest.Mock).mockClear();

      const request = new NextRequest('http://localhost:3000/api/customer/delete-account', {
        method: 'POST',
        body: JSON.stringify({
          customerId: 'test-customer-id',
          confirmationCode: 'DELETE_MY_DATA',
          options: {
            anonymize: false,
          },
        }),
      });

      await POST(request);

      expect(dataProtectionModule.deleteCustomerData).toHaveBeenCalledWith(
        'test-customer-id',
        expect.objectContaining({
          anonymize: false,
        })
      );
    });
  });

  describe('GET /api/customer/delete-account', () => {
    test('should check deletion eligibility', async () => {
      const request = new NextRequest(
        'http://localhost:3000/api/customer/delete-account?customerId=test-customer-id'
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('eligible');
      expect(data).toHaveProperty('blockers');
    });

    test('should return 400 if customer ID missing in query', async () => {
      const request = new NextRequest('http://localhost:3000/api/customer/delete-account');

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('Customer ID is required');
    });

    test('should indicate eligible if no blockers', async () => {
      const request = new NextRequest(
        'http://localhost:3000/api/customer/delete-account?customerId=test-customer-id'
      );

      const response = await GET(request);
      const data = await response.json();

      expect(data.eligible).toBe(true);
      expect(data.blockers.activeAppointments).toHaveLength(0);
      expect(data.blockers.unpaidInvoices).toHaveLength(0);
    });

    test('should return blockers if present', async () => {
      // Mock blockers
      const supabaseAdminModule = await import('@/lib/supabase-admin');

      (supabaseAdminModule.getSupabaseAdmin as jest.Mock).mockImplementationOnce(() => ({
        from: jest.fn((table: string) => {
          if (table === 'appointments') {
            return {
              select: jest.fn(() => ({
                eq: jest.fn(() => ({
                  in: jest.fn(() => ({
                    data: [{ id: 'appointment-1', date: '2025-10-15', type: 'maintenance' }],
                    error: null,
                  })),
                })),
              })),
            };
          }
          if (table === 'invoices') {
            return {
              select: jest.fn(() => ({
                eq: jest.fn(() => ({
                  in: jest.fn(() => ({
                    data: [{ id: 'invoice-1', total: 150, status: 'pending' }],
                    error: null,
                  })),
                })),
              })),
            };
          }
          return {
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => ({
                  data: { id: 'test-customer-id', email: 'test@example.com', deleted_at: null },
                  error: null,
                })),
              })),
            })),
          };
        }),
      }));

      const request = new NextRequest(
        'http://localhost:3000/api/customer/delete-account?customerId=test-customer-id'
      );

      const response = await GET(request);
      const data = await response.json();

      expect(data.eligible).toBe(false);
      expect(data.blockers.activeAppointments.length).toBeGreaterThan(0);
      expect(data.blockers.unpaidInvoices.length).toBeGreaterThan(0);
    });
  });
});
