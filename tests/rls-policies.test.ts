/**
 * RLS Policy Test Suite
 * Tests Row Level Security policies for all database tables
 */

import { createClient } from '@supabase/supabase-js';
import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';

// Test users for different roles
interface TestUser {
  email: string;
  password: string;
  role: 'customer' | 'technician' | 'dispatcher' | 'admin' | 'ceo';
  id?: string;
}

const TEST_USERS: Record<string, TestUser> = {
  customer: {
    email: 'test-customer@example.com',
    password: 'TestPassword123!',
    role: 'customer',
  },
  technician: {
    email: 'test-technician@example.com',
    password: 'TestPassword123!',
    role: 'technician',
  },
  dispatcher: {
    email: 'test-dispatcher@example.com',
    password: 'TestPassword123!',
    role: 'dispatcher',
  },
  admin: {
    email: 'test-admin@example.com',
    password: 'TestPassword123!',
    role: 'admin',
  },
  ceo: {
    email: 'test-ceo@example.com',
    password: 'TestPassword123!',
    role: 'ceo',
  },
};

// Supabase clients
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const adminClient = createClient(supabaseUrl, supabaseServiceKey);

// Helper to create authenticated client for a specific user
async function getAuthenticatedClient(email: string, password: string) {
  const client = createClient(supabaseUrl, supabaseAnonKey);
  const { error } = await client.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return client;
}

describe('RLS Policies Test Suite', () => {
  let testCustomerId: string;
  let testTechnicianId: string;
  let testDispatcherId: string;
  let testAdminId: string;
  let testCeoId: string;
  let testBookingId: string;
  let testInvoiceId: string;

  beforeAll(async () => {
    // Create test users and employees
    console.log('Setting up test users...');

    // Create customer
    const { data: customerData } = await adminClient.auth.admin.createUser({
      email: TEST_USERS.customer.email,
      password: TEST_USERS.customer.password,
      email_confirm: true,
    });
    testCustomerId = customerData.user!.id;
    TEST_USERS.customer.id = testCustomerId;

    await adminClient.from('customers').insert({
      id: testCustomerId,
      first_name: 'Test',
      last_name: 'Customer',
      email: TEST_USERS.customer.email,
      phone: '1234567890',
    });

    // Create technician
    const { data: techData } = await adminClient.auth.admin.createUser({
      email: TEST_USERS.technician.email,
      password: TEST_USERS.technician.password,
      email_confirm: true,
    });
    testTechnicianId = techData.user!.id;
    TEST_USERS.technician.id = testTechnicianId;

    await adminClient.from('employees').insert({
      id: testTechnicianId,
      first_name: 'Test',
      last_name: 'Technician',
      email: TEST_USERS.technician.email,
      role: 'technician',
      status: 'active',
    });

    // Create dispatcher
    const { data: dispatcherData } = await adminClient.auth.admin.createUser({
      email: TEST_USERS.dispatcher.email,
      password: TEST_USERS.dispatcher.password,
      email_confirm: true,
    });
    testDispatcherId = dispatcherData.user!.id;
    TEST_USERS.dispatcher.id = testDispatcherId;

    await adminClient.from('employees').insert({
      id: testDispatcherId,
      first_name: 'Test',
      last_name: 'Dispatcher',
      email: TEST_USERS.dispatcher.email,
      role: 'dispatcher',
      status: 'active',
    });

    // Create admin
    const { data: adminData } = await adminClient.auth.admin.createUser({
      email: TEST_USERS.admin.email,
      password: TEST_USERS.admin.password,
      email_confirm: true,
    });
    testAdminId = adminData.user!.id;
    TEST_USERS.admin.id = testAdminId;

    await adminClient.from('employees').insert({
      id: testAdminId,
      first_name: 'Test',
      last_name: 'Admin',
      email: TEST_USERS.admin.email,
      role: 'admin',
      status: 'active',
    });

    // Create CEO
    const { data: ceoData } = await adminClient.auth.admin.createUser({
      email: TEST_USERS.ceo.email,
      password: TEST_USERS.ceo.password,
      email_confirm: true,
    });
    testCeoId = ceoData.user!.id;
    TEST_USERS.ceo.id = testCeoId;

    await adminClient.from('employees').insert({
      id: testCeoId,
      first_name: 'Test',
      last_name: 'CEO',
      email: TEST_USERS.ceo.email,
      role: 'ceo',
      status: 'active',
    });

    // Create test booking
    const { data: bookingData } = await adminClient
      .from('bookings')
      .insert({
        customer_id: testCustomerId,
        service_category: 'hvac_repair',
        scheduled_start: new Date().toISOString(),
        scheduled_end: new Date(Date.now() + 3600000).toISOString(),
        status: 'scheduled',
        assigned_technician_id: testTechnicianId,
      })
      .select()
      .single();
    testBookingId = bookingData!.id;

    // Create test invoice
    const { data: invoiceData } = await adminClient
      .from('invoices')
      .insert({
        customer_id: testCustomerId,
        booking_id: testBookingId,
        subtotal: 100.0,
        tax: 10.0,
        total: 110.0,
        status: 'pending',
      })
      .select()
      .single();
    testInvoiceId = invoiceData!.id;

    console.log('Test setup complete');
  });

  afterAll(async () => {
    // Cleanup test data
    console.log('Cleaning up test data...');

    // Delete in correct order to respect foreign keys
    if (testInvoiceId) {
      await adminClient.from('invoices').delete().eq('id', testInvoiceId);
    }
    if (testBookingId) {
      await adminClient.from('bookings').delete().eq('id', testBookingId);
    }
    if (testCustomerId) {
      await adminClient.from('customers').delete().eq('id', testCustomerId);
      await adminClient.auth.admin.deleteUser(testCustomerId);
    }
    if (testTechnicianId) {
      await adminClient.from('employees').delete().eq('id', testTechnicianId);
      await adminClient.auth.admin.deleteUser(testTechnicianId);
    }
    if (testDispatcherId) {
      await adminClient.from('employees').delete().eq('id', testDispatcherId);
      await adminClient.auth.admin.deleteUser(testDispatcherId);
    }
    if (testAdminId) {
      await adminClient.from('employees').delete().eq('id', testAdminId);
      await adminClient.auth.admin.deleteUser(testAdminId);
    }
    if (testCeoId) {
      await adminClient.from('employees').delete().eq('id', testCeoId);
      await adminClient.auth.admin.deleteUser(testCeoId);
    }

    console.log('Cleanup complete');
  });

  // ============================================================================
  // CUSTOMERS TABLE
  // ============================================================================

  describe('customers table RLS', () => {
    test('customers can view their own data', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { data, error } = await client
        .from('customers')
        .select('*')
        .eq('id', testCustomerId)
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.id).toBe(testCustomerId);
    });

    test('customers cannot view other customers data', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      // Try to get all customers (should only return own)
      const { data, error } = await client.from('customers').select('*');

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.length).toBe(1);
      expect(data![0].id).toBe(testCustomerId);
    });

    test('customers can update their own data', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { error } = await client
        .from('customers')
        .update({ phone: '9876543210' })
        .eq('id', testCustomerId);

      expect(error).toBeNull();

      // Verify update
      const { data } = await client
        .from('customers')
        .select('phone')
        .eq('id', testCustomerId)
        .single();

      expect(data!.phone).toBe('9876543210');
    });

    test('employees can view all customers', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { data, error } = await client.from('customers').select('*');

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.length).toBeGreaterThan(0);
    });

    test('admin can create customers', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.admin.email,
        TEST_USERS.admin.password
      );

      const { data, error } = await client
        .from('customers')
        .insert({
          first_name: 'New',
          last_name: 'Customer',
          email: 'new-customer@example.com',
          phone: '5555555555',
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();

      // Cleanup
      if (data) {
        await adminClient.from('customers').delete().eq('id', data.id);
      }
    });
  });

  // ============================================================================
  // BOOKINGS TABLE
  // ============================================================================

  describe('bookings table RLS', () => {
    test('customers can view their own bookings', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { data, error } = await client
        .from('bookings')
        .select('*')
        .eq('customer_id', testCustomerId);

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.length).toBeGreaterThan(0);
      expect(data![0].customer_id).toBe(testCustomerId);
    });

    test('customers cannot view other customers bookings', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { data } = await client.from('bookings').select('*');

      expect(data).toBeDefined();
      // Should only see own bookings
      expect(data!.every(b => b.customer_id === testCustomerId)).toBe(true);
    });

    test('technicians can view their assigned bookings', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { data, error } = await client
        .from('bookings')
        .select('*')
        .eq('id', testBookingId)
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.assigned_technician_id).toBe(testTechnicianId);
    });

    test('dispatchers can view all bookings', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.dispatcher.email,
        TEST_USERS.dispatcher.password
      );

      const { data, error } = await client.from('bookings').select('*');

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.length).toBeGreaterThan(0);
    });

    test('dispatchers can create bookings', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.dispatcher.email,
        TEST_USERS.dispatcher.password
      );

      const { data, error } = await client
        .from('bookings')
        .insert({
          customer_id: testCustomerId,
          service_category: 'maintenance',
          scheduled_start: new Date().toISOString(),
          scheduled_end: new Date(Date.now() + 3600000).toISOString(),
          status: 'scheduled',
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();

      // Cleanup
      if (data) {
        await adminClient.from('bookings').delete().eq('id', data.id);
      }
    });

    test('customers cannot update bookings directly', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { error } = await client
        .from('bookings')
        .update({ status: 'completed' })
        .eq('id', testBookingId);

      expect(error).not.toBeNull();
    });
  });

  // ============================================================================
  // INVOICES TABLE
  // ============================================================================

  describe('invoices table RLS', () => {
    test('customers can view their own invoices', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { data, error } = await client
        .from('invoices')
        .select('*')
        .eq('customer_id', testCustomerId);

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.length).toBeGreaterThan(0);
    });

    test('customers cannot view other customers invoices', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { data } = await client.from('invoices').select('*');

      expect(data!.every(i => i.customer_id === testCustomerId)).toBe(true);
    });

    test('employees can view all invoices', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.admin.email,
        TEST_USERS.admin.password
      );

      const { data, error } = await client.from('invoices').select('*');

      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    test('customers cannot update invoices', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { error } = await client
        .from('invoices')
        .update({ status: 'paid' })
        .eq('id', testInvoiceId);

      expect(error).not.toBeNull();
    });

    test('admin can update invoices', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.admin.email,
        TEST_USERS.admin.password
      );

      const { error } = await client
        .from('invoices')
        .update({ status: 'paid' })
        .eq('id', testInvoiceId);

      expect(error).toBeNull();

      // Reset
      await adminClient
        .from('invoices')
        .update({ status: 'pending' })
        .eq('id', testInvoiceId);
    });
  });

  // ============================================================================
  // EMPLOYEES TABLE
  // ============================================================================

  describe('employees table RLS', () => {
    test('employees can view their own data', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { data, error } = await client
        .from('employees')
        .select('*')
        .eq('id', testTechnicianId)
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.id).toBe(testTechnicianId);
    });

    test('employees can view other active employees', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { data, error } = await client.from('employees').select('*');

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.length).toBeGreaterThan(1);
    });

    test('admin can create employees', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.admin.email,
        TEST_USERS.admin.password
      );

      // First create auth user
      const { data: authData } = await adminClient.auth.admin.createUser({
        email: 'new-employee@example.com',
        password: 'TestPassword123!',
        email_confirm: true,
      });

      const { data, error } = await client
        .from('employees')
        .insert({
          id: authData!.user!.id,
          first_name: 'New',
          last_name: 'Employee',
          email: 'new-employee@example.com',
          role: 'technician',
          status: 'active',
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();

      // Cleanup
      if (data) {
        await adminClient.from('employees').delete().eq('id', data.id);
        await adminClient.auth.admin.deleteUser(data.id);
      }
    });

    test('non-admin employees cannot create employees', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { error } = await client.from('employees').insert({
        first_name: 'Unauthorized',
        last_name: 'Employee',
        email: 'unauthorized@example.com',
        role: 'technician',
        status: 'active',
      });

      expect(error).not.toBeNull();
    });

    test('customers cannot view employees', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

    const { data, error } = await client.from('employees').select('*');

      const unauthorized = error !== null || data === null || data.length === 0;
      expect(unauthorized).toBe(true);
    });
  });

  // ============================================================================
  // DISCOUNT CODES TABLE
  // ============================================================================

  describe('discount_codes table RLS', () => {
    let testDiscountId: string;

    beforeAll(async () => {
      const { data } = await adminClient
        .from('discount_codes')
        .insert({
          code: 'TEST10',
          description: 'Test discount',
          discount_type: 'percentage',
          discount_value: 10,
          is_active: true,
        })
        .select()
        .single();
      testDiscountId = data!.id;
    });

    afterAll(async () => {
      if (testDiscountId) {
        await adminClient.from('discount_codes').delete().eq('id', testDiscountId);
      }
    });

    test('admin can view all discount codes', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.admin.email,
        TEST_USERS.admin.password
      );

      const { data, error } = await client.from('discount_codes').select('*');

      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    test('CEO can create discount codes', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.ceo.email,
        TEST_USERS.ceo.password
      );

      const { data, error } = await client
        .from('discount_codes')
        .insert({
          code: 'NEWCODE',
          description: 'New code',
          discount_type: 'fixed',
          discount_value: 25,
          is_active: true,
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();

      // Cleanup
      if (data) {
        await adminClient.from('discount_codes').delete().eq('id', data.id);
      }
    });

    test('active employees can view active discount codes', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { data, error } = await client
        .from('discount_codes')
        .select('*')
        .eq('is_active', true);

      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    test('non-admin employees cannot create discount codes', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { error } = await client.from('discount_codes').insert({
        code: 'UNAUTHORIZED',
        discount_type: 'percentage',
        discount_value: 50,
        is_active: true,
      });

      expect(error).not.toBeNull();
    });

    test('customers cannot view discount codes', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { data, error } = await client.from('discount_codes').select('*');

      const unauthorized = error !== null || data === null || data.length === 0;
      expect(unauthorized).toBe(true);
    });
  });

  // ============================================================================
  // REFUND REQUESTS TABLE
  // ============================================================================

  describe('refund_requests table RLS', () => {
    let testRefundId: string;

    beforeAll(async () => {
      const { data } = await adminClient
        .from('refund_requests')
        .insert({
          customer_id: testCustomerId,
          booking_id: testBookingId,
          invoice_id: testInvoiceId,
          original_amount: 110.0,
          refund_amount: 110.0,
          reason: 'Test refund',
          refund_type: 'full',
          requested_by: testTechnicianId,
          status: 'pending',
          required_approval_level: 1,
        })
        .select()
        .single();
      testRefundId = data!.id;
    });

    afterAll(async () => {
      if (testRefundId) {
        await adminClient.from('refund_requests').delete().eq('id', testRefundId);
      }
    });

    test('employees can view refund requests', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { data, error } = await client
        .from('refund_requests')
        .select('*');

      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    test('employees can create refund requests', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { data, error } = await client
        .from('refund_requests')
        .insert({
          customer_id: testCustomerId,
          invoice_id: testInvoiceId,
          original_amount: 50.0,
          refund_amount: 25.0,
          reason: 'Test partial refund',
          refund_type: 'partial',
          requested_by: testTechnicianId,
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();

      // Cleanup
      if (data) {
        await adminClient.from('refund_requests').delete().eq('id', data.id);
      }
    });

    test('admin can approve refund requests', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.admin.email,
        TEST_USERS.admin.password
      );

      const { error } = await client
        .from('refund_requests')
        .update({ status: 'approved' })
        .eq('id', testRefundId);

      expect(error).toBeNull();

      // Reset
      await adminClient
        .from('refund_requests')
        .update({ status: 'pending' })
        .eq('id', testRefundId);
    });

    test('customers cannot view refund requests directly', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { data } = await client
        .from('refund_requests')
        .select('*');

      // Should either error or return empty
      expect(data === null || data.length === 0).toBe(true);
    });
  });

  // ============================================================================
  // OFFLINE SYNC QUEUE TABLE
  // ============================================================================

  describe('offline_sync_queue table RLS', () => {
    let testQueueId: string;

    beforeAll(async () => {
      const { data } = await adminClient
        .from('offline_sync_queue')
        .insert({
          employee_id: testTechnicianId,
          action_type: 'job_completion',
          entity_type: 'booking',
          entity_id: testBookingId,
          payload: { test: 'data' },
          created_offline_at: new Date().toISOString(),
        })
        .select()
        .single();
      testQueueId = data!.id;
    });

    afterAll(async () => {
      if (testQueueId) {
        await adminClient.from('offline_sync_queue').delete().eq('id', testQueueId);
      }
    });

    test('employees can view their own sync queue', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { data, error } = await client
        .from('offline_sync_queue')
        .select('*')
        .eq('employee_id', testTechnicianId);

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.length).toBeGreaterThan(0);
    });

    test('employees cannot view other employees sync queue', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.dispatcher.email,
        TEST_USERS.dispatcher.password
      );

      const { data, error } = await client
        .from('offline_sync_queue')
        .select('*')
        .eq('employee_id', testTechnicianId);

      const unauthorized = error !== null || data === null || data.length === 0;
      expect(unauthorized).toBe(true);
    });

    test('employees can create their own sync queue items', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.technician.email,
        TEST_USERS.technician.password
      );

      const { data, error } = await client
        .from('offline_sync_queue')
        .insert({
          employee_id: testTechnicianId,
          action_type: 'photo_upload',
          entity_type: 'booking',
          entity_id: testBookingId,
          payload: { photo: 'base64data' },
          created_offline_at: new Date().toISOString(),
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();

      // Cleanup
      if (data) {
        await adminClient.from('offline_sync_queue').delete().eq('id', data.id);
      }
    });

    test('customers cannot access sync queue', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { data } = await client
        .from('offline_sync_queue')
        .select('*');

      expect(data === null || data.length === 0).toBe(true);
    });
  });

  // ============================================================================
  // PAYMENTS TABLE
  // ============================================================================

  describe('payments table RLS', () => {
    let testPaymentId: string;

    beforeAll(async () => {
      const { data } = await adminClient
        .from('payments')
        .insert({
          invoice_id: testInvoiceId,
          customer_id: testCustomerId,
          amount: 110.0,
          payment_method: 'card',
          status: 'succeeded',
        })
        .select()
        .single();
      testPaymentId = data!.id;
    });

    afterAll(async () => {
      if (testPaymentId) {
        await adminClient.from('payments').delete().eq('id', testPaymentId);
      }
    });

    test('customers can view their own payments', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { data, error } = await client
        .from('payments')
        .select('*')
        .eq('customer_id', testCustomerId);

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data!.length).toBeGreaterThan(0);
    });

    test('employees can view all payments', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.admin.email,
        TEST_USERS.admin.password
      );

      const { data, error } = await client.from('payments').select('*');

      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    test('customers cannot update payments', async () => {
      const client = await getAuthenticatedClient(
        TEST_USERS.customer.email,
        TEST_USERS.customer.password
      );

      const { error } = await client
        .from('payments')
        .update({ status: 'refunded' })
        .eq('id', testPaymentId);

      expect(error).not.toBeNull();
    });
  });
});
