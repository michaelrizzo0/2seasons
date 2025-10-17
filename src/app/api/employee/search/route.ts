import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';

    if (query.length < 2) {
      return NextResponse.json({ results: [] });
    }

    const supabase = getSupabaseAdmin();
    const results = [];

    // Search customers (if has permission)
    if (session.permissions.client_database_access !== 'none') {
      const { data: customers } = await supabase
        .from('customers')
        .select('id, first_name, last_name, email, phone')
        .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%`)
        .limit(5);

      if (customers) {
        results.push(...(customers as any).map((c: any) => ({
          id: c.id,
          type: 'customer',
          title: `${c.first_name} ${c.last_name}`,
          subtitle: c.email || c.phone,
          url: `/employee/clients/${c.id}`,
          icon: '👤'
        })));
      }
    }

    // Search bookings (if has calendar access)
    if (session.permissions.calendar_access !== 'none') {
      const { data: bookings } = await supabase
        .from('bookings')
        .select(`
          id,
          service_type,
          scheduled_date,
          customer:customers(first_name, last_name)
        `)
        .or(`service_type.ilike.%${query}%,notes.ilike.%${query}%`)
        .limit(5);

      if (bookings) {
        results.push(...bookings.map((b: any) => ({
          id: b.id,
          type: 'booking',
          title: b.service_type,
          subtitle: `${b.customer?.first_name} ${b.customer?.last_name} - ${new Date(b.scheduled_date).toLocaleDateString()}`,
          url: `/employee/calendar?booking=${b.id}`,
          icon: '📅'
        })));
      }
    }

    // Search equipment (if has permission)
    if (session.permissions.equipment_database_access !== 'none') {
      const { data: equipment } = await supabase
        .from('equipment')
        .select('id, brand, model_number, description, category')
        .or(`brand.ilike.%${query}%,model_number.ilike.%${query}%,description.ilike.%${query}%`)
        .limit(5);

      if (equipment) {
        results.push(...(equipment as any).map((e: any) => ({
          id: e.id,
          type: 'equipment',
          title: `${e.brand} ${e.model_number}`,
          subtitle: e.description,
          url: `/employee/equipment?id=${e.id}`,
          icon: '🔧'
        })));
      }
    }

    // Search employees (if has permission)
    if (session.permissions.employee_management_access !== 'none') {
      const { data: employees } = await supabase
        .from('employees')
        .select('id, first_name, last_name, email, position')
        .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%`)
        .limit(5);

      if (employees) {
        results.push(...(employees as any).map((e: any) => ({
          id: e.id,
          type: 'employee',
          title: `${e.first_name} ${e.last_name}`,
          subtitle: e.position,
          url: `/employee/employees/${e.id}`,
          icon: '👨‍💼'
        })));
      }
    }

    // Search invoices
    const { data: invoices } = await supabase
      .from('invoices')
      .select(`
        id,
        invoice_number,
        total,
        status,
        customer:customers(first_name, last_name)
      `)
      .or(`invoice_number.ilike.%${query}%`)
      .limit(5);

    if (invoices) {
      results.push(...invoices.map((inv: any) => ({
        id: inv.id,
        type: 'invoice',
        title: `Invoice #${inv.invoice_number}`,
        subtitle: `${inv.customer?.first_name} ${inv.customer?.last_name} - $${inv.total} (${inv.status})`,
        url: `/employee/invoices/${inv.id}`,
        icon: '💰'
      })));
    }

    // Search refund requests
    const { data: refunds } = await supabase
      .from('refund_requests')
      .select(`
        id,
        refund_amount,
        status,
        customer:customers(first_name, last_name)
      `)
      .limit(5);

    if (refunds) {
      results.push(...refunds.map((ref: any) => ({
        id: ref.id,
        type: 'refund',
        title: `Refund Request - $${ref.refund_amount}`,
        subtitle: `${ref.customer?.first_name} ${ref.customer?.last_name} (${ref.status})`,
        url: `/employee/refunds?id=${ref.id}`,
        icon: '💸'
      })));
    }

    // Sort by relevance (basic: shorter titles first)
    (results as any).sort((a: any, b: any) => a.title.length - b.title.length);

    return NextResponse.json({ results: results.slice(0, 10) });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Search error');
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
