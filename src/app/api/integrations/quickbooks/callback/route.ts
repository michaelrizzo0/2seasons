/**
 * QuickBooks OAuth Callback Handler
 * GET /api/integrations/quickbooks/callback
 *
 * Handles the OAuth 2.0 callback from QuickBooks and exchanges
 * the authorization code for access tokens
 */

import { NextRequest, NextResponse } from 'next/server';
import { exchangeAuthorizationCode } from '@/lib/quickbooks';
import { createClient } from '@/lib/supabase-client';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const realmId = searchParams.get('realmId');
    const error = searchParams.get('error');

    // Check for OAuth error
    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'QuickBooks OAuth error');
      return NextResponse.redirect(
        new URL(
          `/employee/integrations/quickbooks?error=${encodeURIComponent(error)}`,
          request.url
        )
      );
    }

    // Validate required parameters
    if (!code || !state || !realmId) {
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/quickbooks?error=missing_parameters',
          request.url
        )
      );
    }

    // Verify state for CSRF protection
    const storedState = request.cookies.get('qb_oauth_state')?.value;
    if (!storedState || storedState !== state) {
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/quickbooks?error=invalid_state',
          request.url
        )
      );
    }

    // Decode state to get user_id
    let userId: string;
    try {
      const stateData = JSON.parse(Buffer.from(state, 'base64').toString());
      userId = stateData.user_id;
    } catch {
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/quickbooks?error=invalid_state',
          request.url
        )
      );
    }

    const supabase = createClient();

    // Verify user is authenticated
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user || user.id !== userId) {
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/quickbooks?error=unauthorized',
          request.url
        )
      );
    }

    // Verify user is admin
    const { data: employee } = await supabase
      .from('employees')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (!employee || !['admin', 'owner'].includes(employee.role)) {
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/quickbooks?error=forbidden',
          request.url
        )
      );
    }

    // Exchange authorization code for tokens
    try {
      await exchangeAuthorizationCode(code, realmId);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to exchange authorization code');
      return NextResponse.redirect(
        new URL(
          '/employee/integrations/quickbooks?error=token_exchange_failed',
          request.url
        )
      );
    }

    // Clear state cookie
    const response = NextResponse.redirect(
      new URL('/employee/integrations/quickbooks?success=true', request.url)
    );
    response.cookies.delete('qb_oauth_state');

    return response;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'QuickBooks callback error');
    return NextResponse.redirect(
      new URL(
        `/employee/integrations/quickbooks?error=${encodeURIComponent(
          error instanceof Error ? error.message : 'callback_failed'
        )}`,
        request.url
      )
    );
  }
}
