import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { GoogleCalendarService } from '@/lib/google-calendar';
import { logger } from '@/lib/logger';

/**
 * GET /api/integrations/google/callback
 * Handles OAuth callback from Google
 * Exchanges authorization code for tokens and stores connection
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    // Handle OAuth errors
    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Google OAuth error');
      return NextResponse.redirect(
        new URL(
          `/employee/integrations/calendar?error=${encodeURIComponent(error)}`,
          request.url
        )
      );
    }

    if (!code || !state) {
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/calendar?error=missing_parameters',
          request.url
        )
      );
    }

    // Verify and decode state parameter
    let stateData;
    try {
      const decodedState = Buffer.from(state, 'base64url').toString();
      stateData = JSON.parse(decodedState);

      // Verify state timestamp (should be within 10 minutes)
      const stateAge = Date.now() - stateData.timestamp;
      if (stateAge > 10 * 60 * 1000) {
        throw new Error('State parameter expired');
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Invalid state parameter');
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/calendar?error=invalid_state',
          request.url
        )
      );
    }

    const supabase = createRouteHandlerClient({ cookies });

    // Verify user session
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session) {
      return NextResponse.redirect(
        new URL('/employee/login?error=unauthorized', request.url)
      );
    }

    // Verify employee ID matches state
    if (session.user.id !== stateData.employeeId) {
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/calendar?error=user_mismatch',
          request.url
        )
      );
    }

    // Exchange authorization code for tokens
    const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID!;
    const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET!;
    const redirectUri = process.env.GOOGLE_CALENDAR_REDIRECT_URI!;

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      logger.error({ data: errorData }, 'Token exchange failed');
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/calendar?error=token_exchange_failed',
          request.url
        )
      );
    }

    const tokens = await tokenResponse.json();

    // Get user info from Google
    const userInfoResponse = await fetch(
      'https://www.googleapis.com/oauth2/v2/userinfo',
      {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
        },
      }
    );

    if (!userInfoResponse.ok) {
      logger.error('Failed to get user info from Google');
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/calendar?error=user_info_failed',
          request.url
        )
      );
    }

    const userInfo = await userInfoResponse.json();

    // Calculate token expiry
    const tokenExpiry = new Date(Date.now() + tokens.expires_in * 1000);

    // Store or update connection in database
    const { data: existingConnection, error: checkError } = await supabase
      .from('google_calendar_connections')
      .select('id')
      .eq('employee_id', session.user.id)
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      logger.error({ data: checkError }, 'Error checking existing connection');
      throw checkError;
    }

    let connectionId: string;

    if (existingConnection) {
      // Update existing connection
      const { data: updated, error: updateError } = await supabase
        .from('google_calendar_connections')
        .update({
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
          token_expiry: tokenExpiry.toISOString(),
          google_email: userInfo.email,
          connection_status: 'active',
          sync_enabled: true,
          last_error: null,
        })
        .eq('id', existingConnection.id)
        .select('id')
        .single();

      if (updateError) {
        logger.error({ data: updateError }, 'Error updating connection');
        throw updateError;
      }

      connectionId = updated.id;
    } else {
      // Create new connection
      const { data: created, error: createError } = await supabase
        .from('google_calendar_connections')
        .insert({
          employee_id: session.user.id,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
          token_expiry: tokenExpiry.toISOString(),
          google_email: userInfo.email,
          google_calendar_id: 'primary',
          connection_status: 'active',
          sync_enabled: true,
          auto_sync: true,
          sync_direction: 'bidirectional',
        })
        .select('id')
        .single();

      if (createError) {
        logger.error({ data: createError }, 'Error creating connection');
        throw createError;
      }

      connectionId = created.id;
    }

    // Log successful connection
    await supabase.from('audit_logs').insert({
      employee_id: session.user.id,
      action: 'google_calendar_connected',
      resource_type: 'integration',
      resource_id: connectionId,
      metadata: {
        google_email: userInfo.email,
        scopes: tokens.scope,
      },
    });

    // Trigger initial sync
    try {
      const googleCalendarService = new GoogleCalendarService(supabase);
      await googleCalendarService.performSync(connectionId, 'initial');
    } catch (syncError) {
      logger.error({ data: syncError }, 'Initial sync failed');
      // Don't fail the connection, just log the error
    }

    // Redirect to success page
    return NextResponse.redirect(
      new URL(
        '/employee/integrations/calendar?success=connected',
        request.url
      )
    );
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Google Calendar callback error');
    return NextResponse.redirect(
      new URL(
        `/employee/integrations/calendar?error=${encodeURIComponent(
          error instanceof Error ? error.message : 'callback_failed'
        )}`,
        request.url
      )
    );
  }
}
