/**
 * QuickBooks OAuth Authentication - Initiate Flow
 * GET /api/integrations/quickbooks/auth
 *
 * Starts the OAuth 2.0 authorization flow with QuickBooks
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAuthorizationUrl } from '@/lib/quickbooks';
import { createClient } from '@/lib/supabase-client';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify user is admin
    const { data: employee } = await supabase
      .from('employees')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (!employee || !['admin', 'owner'].includes(employee.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      );
    }

    // Generate secure state parameter for CSRF protection
    const state = Buffer.from(
      JSON.stringify({
        user_id: user.id,
        timestamp: Date.now(),
        random: Math.random().toString(36).substring(7),
      })
    ).toString('base64');

    // Store state in session for verification
    const response = NextResponse.redirect(getAuthorizationUrl(state));
    response.cookies.set('qb_oauth_state', state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 600, // 10 minutes
    });

    return response;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'QuickBooks auth initiation error');
    return NextResponse.json(
      {
        error: 'Failed to initiate QuickBooks authentication',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
