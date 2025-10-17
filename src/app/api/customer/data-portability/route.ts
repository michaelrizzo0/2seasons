/**
 * GDPR Article 20 - Right to Data Portability
 * API endpoint for customers to receive data in structured, machine-readable format
 */

import { NextRequest, NextResponse } from 'next/server';
import { exportPortableData } from '@/lib/data-protection';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerId, format = 'json-ld', includeMetadata = true } = body;

    if (!customerId) {
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Verify customer exists
    const supabase = getSupabaseAdmin();
    const { data: customer, error } = await supabase
      .from('customers')
      .select('id, email')
      .eq('id', customerId)
      .single();

    if (error || !customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Export data in portable format
    const portableData = await exportPortableData(customerId);

    // Add metadata if requested
    if (includeMetadata) {
      portableData.metadata = {
        exportedBy: 'customer',
        gdprArticle: '20 - Right to Data Portability',
        dataFormat: 'JSON-LD (Schema.org)',
        machineReadable: true,
        humanReadable: true,
        reusable: true,
      };
    }

    return NextResponse.json(portableData, {
      status: 200,
      headers: {
        'Content-Type': 'application/ld+json',
        'X-GDPR-Request': 'Article 20 - Right to Data Portability',
        'X-Data-Format': 'JSON-LD',
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Data portability error');
    return NextResponse.json(
      { error: 'Failed to export portable data' },
      { status: 500 }
    );
  }
}

// GET endpoint for downloadable portable data
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const customerId = searchParams.get('customerId');
    const token = searchParams.get('token');

    if (!customerId) {
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Export portable data
    const portableData = await exportPortableData(customerId);

    // Return as downloadable file
    return new NextResponse(JSON.stringify(portableData, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/ld+json',
        'Content-Disposition': `attachment; filename="portable-data-${customerId}.json"`,
        'X-GDPR-Request': 'Article 20 - Right to Data Portability',
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Data portability error');
    return NextResponse.json(
      { error: 'Failed to export portable data' },
      { status: 500 }
    );
  }
}
