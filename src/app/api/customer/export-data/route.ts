/**
 * GDPR Article 15 - Right of Access
 * API endpoint for customers to export their data
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  exportCustomerData,
  exportCustomerDataJSON,
  exportCustomerDataCSV,
} from '@/lib/data-protection';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerId, format = 'json', verificationToken } = body;

    if (!customerId) {
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Verify customer identity (in production, use proper authentication)
    const supabase = getSupabaseAdmin();
    const { data: customer, error } = await supabase
      .from('customers')
      .select('id, email, first_name, last_name')
      .eq('id', customerId)
      .single();

    if (error || !customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Export data in requested format
    let exportedData: string | object;
    let contentType: string;
    let filename: string;

    switch (format.toLowerCase()) {
      case 'csv':
        exportedData = await exportCustomerDataCSV(customerId);
        contentType = 'text/csv';
        filename = `customer-data-${customerId}.csv`;
        break;

      case 'json':
      default:
        exportedData = await exportCustomerDataJSON(customerId);
        contentType = 'application/json';
        filename = `customer-data-${customerId}.json`;
        break;
    }

    // Return data as downloadable file
    return new NextResponse(
      typeof exportedData === 'string' ? exportedData : JSON.stringify(exportedData, null, 2),
      {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${filename}"`,
          'X-GDPR-Request': 'Article 15 - Right of Access',
        },
      }
    );
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Data export error');
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 }
    );
  }
}

// GET endpoint for direct download link (with authentication token)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const customerId = searchParams.get('customerId');
    const token = searchParams.get('token');
    const format = searchParams.get('format') || 'json';

    if (!customerId || !token) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    // Verify token (implement proper token verification)
    // const isValid = await verifyExportToken(customerId, token);
    // if (!isValid) {
    //   return NextResponse.json(
    //     { error: 'Invalid or expired token' },
    //     { status: 401 }
    //   );
    // }

    // Export data
    let exportedData: string;
    let contentType: string;
    let filename: string;

    if (format === 'csv') {
      exportedData = await exportCustomerDataCSV(customerId);
      contentType = 'text/csv';
      filename = `customer-data-${customerId}.csv`;
    } else {
      exportedData = await exportCustomerDataJSON(customerId);
      contentType = 'application/json';
      filename = `customer-data-${customerId}.json`;
    }

    return new NextResponse(exportedData, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Data export error');
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 }
    );
  }
}
