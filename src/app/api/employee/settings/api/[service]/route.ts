/**
 * Individual API Configuration Management
 * GET /api/employee/settings/api/[service] - Get specific config
 * PUT /api/employee/settings/api/[service] - Update config
 * POST /api/employee/settings/api/[service]/test - Test connection
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { testUSPSConnection } from '@/lib/usps/usps-api';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{
    service: string;
  }>;
}

/**
 * GET - Get specific service configuration
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { service } = await params;
    const employeeId = request.headers.get('x-employee-id');

    if (!employeeId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Get configuration
    const { data: config, error } = await supabase
      .from('api_configurations')
      .select('*')
      .eq('service_name', service)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Configuration not found' },
          { status: 404 }
        );
      }
      throw error;
    }

    return NextResponse.json({
      success: true,
      configuration: config,
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[API Config GET] Error');

    return NextResponse.json(
      {
        error: 'Failed to fetch configuration',
        details: error.message
      },
      { status: 500 }
    );
  }
}

/**
 * PUT - Update service configuration
 */
export async function PUT(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { service } = await params;
    const employeeId = request.headers.get('x-employee-id');

    if (!employeeId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify admin/CEO role
    const supabase = getSupabaseAdmin();
    const { data: employee } = await supabase
      .from('employees')
      .select('role')
      .eq('id', employeeId)
      .single();

    const allowedRoles = ['admin', 'ceo'];
    if (!employee || !allowedRoles.includes(employee.role?.toLowerCase())) {
      return NextResponse.json(
        { error: 'Only administrators can update API configurations' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { enabled, test_mode, credentials, config, expires_at } = body;

    // Build update object
    const updates: any = {
      updated_by: employeeId,
      updated_at: new Date().toISOString(),
    };

    if (typeof enabled === 'boolean') updates.enabled = enabled;
    if (typeof test_mode === 'boolean') updates.test_mode = test_mode;
    if (credentials) updates.credentials = credentials;
    if (config) updates.config = config;
    if (expires_at) updates.expires_at = expires_at;

    // Update configuration
    const { data, error } = await supabase
      .from('api_configurations')
      .update(updates)
      .eq('service_name', service)
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Log the update
    await supabase.from('audit_log').insert({
      action: 'api_config_updated',
      performed_by: employeeId,
      resource_type: 'api_configuration',
      resource_id: data.id,
      changes: updates,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      configuration: data,
      message: 'Configuration updated successfully',
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[API Config PUT] Error');

    return NextResponse.json(
      {
        error: 'Failed to update configuration',
        details: error.message
      },
      { status: 500 }
    );
  }
}
