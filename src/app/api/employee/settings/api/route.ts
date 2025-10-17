/**
 * API Configuration Management
 * GET /api/employee/settings/api - List all configurations
 * POST /api/employee/settings/api - Create new configuration
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

/**
 * Mask sensitive credential values
 */
function maskCredentials(credentials: any): any {
  if (!credentials || typeof credentials !== 'object') {
    return credentials;
  }

  const masked: any = {};
  for (const [key, value] of Object.entries(credentials)) {
    if (typeof value === 'string' && value.length > 8) {
      // Show first 4 and last 4 characters
      masked[key] = `${value.substring(0, 4)}${'*'.repeat(value.length - 8)}${value.substring(value.length - 4)}`;
    } else if (typeof value === 'string') {
      masked[key] = '*'.repeat(value.length);
    } else {
      masked[key] = value;
    }
  }
  return masked;
}

/**
 * GET - List all API configurations
 */
export async function GET(request: NextRequest) {
  try {
    const employeeId = request.headers.get('x-employee-id');
    if (!employeeId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify admin/manager/CEO role
    const supabase = getSupabaseAdmin();
    const { data: employee } = await supabase
      .from('employees')
      .select('role')
      .eq('id', employeeId)
      .single();

    const allowedRoles = ['admin', 'manager', 'ceo'];
    if (!employee || !allowedRoles.includes(employee.role?.toLowerCase())) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Get all configurations
    const { data: configs, error } = await supabase
      .from('api_configurations')
      .select('*')
      .order('service_name');

    if (error) {
      throw error;
    }

    // Mask credentials
    const maskedConfigs = configs?.map(config => ({
      ...config,
      credentials: config.credentials ? maskCredentials(config.credentials) : null,
    }));

    return NextResponse.json({
      success: true,
      configurations: maskedConfigs || [],
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[API Config GET] Error');

    return NextResponse.json(
      {
        error: 'Failed to fetch configurations',
        details: error.message
      },
      { status: 500 }
    );
  }
}
