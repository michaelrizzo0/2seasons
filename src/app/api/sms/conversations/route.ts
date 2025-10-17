/**
 * SMS Conversations List API Endpoint
 * GET /api/sms/conversations - Get list of all SMS conversations with filters
 */

import { NextRequest, NextResponse } from 'next/server';
import { getConversations } from '@/lib/sms-threading';
import { logger } from '@/lib/logger';
import { createClient } from '@/utils/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Verify employee authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify employee exists and is active
    const { data: employee, error: empError } = await supabase
      .from('employees')
      .select('id, status')
      .eq('id', user.id)
      .single();

    if (empError || !employee || employee.status !== 'active') {
      return NextResponse.json(
        { error: 'Unauthorized - Employee not found or inactive' },
        { status: 401 }
      );
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status') as 'active' | 'closed' | 'archived' | null;
    const assignedTo = searchParams.get('assignedTo');
    const awaitingResponse = searchParams.get('awaitingResponse');
    const search = searchParams.get('search');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Build filters
    const filters: any = {};

    if (status) {
      filters.status = status;
    }

    if (assignedTo) {
      filters.assignedTo = assignedTo;
    }

    if (awaitingResponse !== null) {
      filters.awaitingResponse = awaitingResponse === 'true';
    }

    if (search) {
      filters.search = search;
    }

    filters.limit = limit;
    filters.offset = offset;

    // Get conversations
    const conversations = await getConversations(filters);

    logger.info({
      employeeId: employee.id,
      filters,
      count: conversations.length
    }, 'Conversations retrieved');

    return NextResponse.json({
      conversations,
      count: conversations.length,
      limit,
      offset,
    });
  } catch (error) {
    logger.error({ error }, 'Error in conversations list endpoint');
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
