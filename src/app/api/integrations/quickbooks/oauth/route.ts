// =====================================================
// QUICKBOOKS OAUTH CALLBACK
// Handles OAuth 2.0 authorization callback
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import {
  exchangeCodeForTokens,
  storeConnection,
} from '@/lib/integrations/quickbooks/auth';
import { logError } from '@/lib/integrations/utils';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const realmId = searchParams.get('realmId');
    const error = searchParams.get('error');

    // Handle OAuth errors
    if (error) {
      return NextResponse.redirect(
        new URL(
          `/settings/integrations?error=${encodeURIComponent(error)}`,
          request.url
        )
      );
    }

    // Validate required parameters
    if (!code || !state || !realmId) {
      return NextResponse.redirect(
        new URL(
          '/settings/integrations?error=invalid_callback',
          request.url
        )
      );
    }

    // Extract company ID from state
    const [stateToken, companyId] = state.split(':');

    // TODO: Validate state token (retrieve from session/Redis)
    // For now, we'll proceed with the company ID

    // TODO: Retrieve code verifier from session/Redis
    // For production, you'd store the verifier when initiating OAuth
    const verifier = 'stored_verifier'; // Placeholder

    // Exchange code for tokens
    const tokenResponse = await exchangeCodeForTokens(code, verifier);

    // Store connection
    await storeConnection(companyId, tokenResponse, realmId);

    // Redirect to success page
    return NextResponse.redirect(
      new URL(
        '/settings/integrations?success=quickbooks_connected',
        request.url
      )
    );
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'QuickBooks OAuth error');

    return NextResponse.redirect(
      new URL(
        `/settings/integrations?error=${encodeURIComponent(
          error instanceof Error ? error.message : 'oauth_failed'
        )}`,
        request.url
      )
    );
  }
}

// Initiate OAuth flow
export async function POST(request: NextRequest) {
  try {
    const { companyId } = await request.json();

    if (!companyId) {
      return NextResponse.json(
        { error: 'Company ID required' },
        { status: 400 }
      );
    }

    const { getAuthorizationUrl } = await import(
      '@/lib/integrations/quickbooks/auth'
    );
    const { url, verifier, state } = getAuthorizationUrl(companyId);

    // TODO: Store verifier and state in session/Redis for verification
    // await storeOAuthState(state, verifier, companyId);

    return NextResponse.json({ url });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'OAuth initiation error');

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to initiate OAuth',
      },
      { status: 500 }
    );
  }
}
