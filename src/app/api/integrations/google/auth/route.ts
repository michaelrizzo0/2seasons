import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { logger } from '@/lib/logger';

/**
 * GET /api/integrations/google/auth
 * Initiates OAuth flow for Google Calendar
 * Redirects user to Google's OAuth consent screen
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });

    // Verify user is authenticated
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    // Verify user is an employee
    const { data: employee, error: employeeError } = await supabase
      .from('employees')
      .select('id, role')
      .eq('id', session.user.id)
      .single();

    if (employeeError || !employee) {
      return NextResponse.json(
        { error: 'Access denied - Employee account required' },
        { status: 403 }
      );
    }

    // Get OAuth configuration from environment
    const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID;
    const redirectUri = process.env.GOOGLE_CALENDAR_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      logger.error('Missing Google Calendar OAuth configuration');
      return NextResponse.json(
        { error: 'Google Calendar integration not configured' },
        { status: 500 }
      );
    }

    // Generate state parameter for CSRF protection
    const state = Buffer.from(
      JSON.stringify({
        employeeId: employee.id,
        timestamp: Date.now(),
        nonce: Math.random().toString(36).substring(7),
      })
    ).toString('base64url');

    // Build OAuth URL with required scopes
    const scopes = [
      'https://www.googleapis.com/auth/calendar', // Full calendar access
      'https://www.googleapis.com/auth/calendar.events', // Events management
      'https://www.googleapis.com/auth/userinfo.email', // User email
    ];

    const oauthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    oauthUrl.searchParams.set('client_id', clientId);
    oauthUrl.searchParams.set('redirect_uri', redirectUri);
    oauthUrl.searchParams.set('response_type', 'code');
    oauthUrl.searchParams.set('scope', scopes.join(' '));
    oauthUrl.searchParams.set('access_type', 'offline'); // Get refresh token
    oauthUrl.searchParams.set('prompt', 'consent'); // Force consent to get refresh token
    oauthUrl.searchParams.set('state', state);

    // Log OAuth attempt for audit
    await supabase.from('audit_logs').insert({
      employee_id: employee.id,
      action: 'google_calendar_oauth_initiated',
      resource_type: 'integration',
      metadata: {
        redirect_uri: redirectUri,
        scopes: scopes,
      },
    });

    return NextResponse.redirect(oauthUrl.toString());
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Google Calendar OAuth initiation error');
    return NextResponse.json(
      {
        error: 'Failed to initiate Google Calendar authentication',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
