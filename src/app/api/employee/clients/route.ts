import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, logAudit, requirePermission } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'read');

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    const offset = (page - 1) * limit;
    const supabase = getSupabaseAdmin();

    let query = supabase
      .from('customers')
      .select(`
        *,
        addresses:addresses(count),
        bookings:bookings(count)
      `, { count: 'exact' })
      .is('deleted_at', null);

    // Search filter
    if (search) {
      query = query.or(
        `first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`
      );
    }

    // Sorting
    query = query.order(sortBy as any, { ascending: sortOrder === 'asc' });

    // Pagination
    query = query.range(offset, offset + limit - 1);

    const { data: customers, error, count } = await query;

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching customers');
      return NextResponse.json({ error: 'Failed to fetch customers' }, { status: 500 });
    }

    return NextResponse.json({
      customers: customers || [],
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit)
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in clients API');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

const CreateCustomerSchema = z.object({
  first_name: z.string().min(1, 'First name is required').max(100, 'First name must be at most 100 characters'),
  last_name: z.string().min(1, 'Last name is required').max(100, 'Last name must be at most 100 characters'),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format').optional().or(z.literal('')),
  opted_in_sms: z.boolean().optional(),
  opted_in_email: z.boolean().optional(),
  opted_in_marketing: z.boolean().optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  address: z.object({
    line1: z.string().min(1, 'Address line 1 is required'),
    line2: z.string().optional(),
    city: z.string().min(1, 'City is required'),
    state: z.string().min(2, 'State is required').max(2, 'State must be 2 characters'),
    zip: z.string().regex(/^\d{5}(-\d{4})?$/, 'Invalid ZIP code format')
  }).optional()
}).refine(data => data.email || data.phone, {
  message: "Either email or phone must be provided"
});

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    requirePermission(session.permissions, 'client_database_access', 'write');

    const body = await request.json();

    // Validate request body
    const validationResult = CreateCustomerSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const validatedData = validationResult.data;
    const supabase = getSupabaseAdmin();

    // Create customer
    const { data: customer, error } = await supabase
      .from('customers')
      .insert({
        first_name: validatedData.first_name,
        last_name: validatedData.last_name,
        email: validatedData.email,
        phone: validatedData.phone,
        opted_in_sms: validatedData.opted_in_sms || false,
        opted_in_email: validatedData.opted_in_email || false,
        opted_in_marketing: validatedData.opted_in_marketing || false,
        notes: validatedData.notes,
        tags: validatedData.tags || []
      })
      .select()
      .single();

    if (error || !customer) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error creating customer');
      return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 });
    }

    // Create address if provided
    if (validatedData.address) {
      await supabase.from('addresses').insert({
        customer_id: (customer as any).id,
        line1: validatedData.address.line1,
        line2: validatedData.address.line2,
        city: validatedData.address.city,
        state: validatedData.address.state,
        zip: validatedData.address.zip,
        is_primary: true
      });
    }

    // Log the action
    await logAudit({
      employeeId: session.employee.id,
      employeeName: `${session.employee.first_name} ${session.employee.last_name}`,
      employeePosition: session.employee.position,
      action: 'create',
      tableName: 'customers',
      recordId: (customer as any).id,
      newValues: customer as any,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      userAgent: request.headers.get('user-agent') || undefined
    });

    return NextResponse.json(customer);
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in clients POST');

    if (error.message === 'Insufficient permissions') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
