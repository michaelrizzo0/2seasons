// =====================================================
// QUICKBOOKS OAUTH 2.0 AUTHENTICATION
// Handles OAuth flow with PKCE for QuickBooks Online
// =====================================================

import { createClient } from '@/lib/supabase/server';
import type { OAuthTokenResponse } from '../types';
import { API_CONFIGS, OAUTH_CONFIGS, TOKEN_REFRESH_BUFFER_MINUTES } from '../config';
import crypto from 'crypto';
import { logger } from '@/lib/logger';

const QB_CONFIG = OAUTH_CONFIGS.quickbooks!;
const QB_API = API_CONFIGS.quickbooks;

// Generate PKCE code verifier and challenge
export function generatePKCE() {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64url');

  return { verifier, challenge };
}

// Generate state token for CSRF protection
export function generateState() {
  return crypto.randomBytes(32).toString('base64url');
}

// Build authorization URL
export function getAuthorizationUrl(companyId: string) {
  const { verifier, challenge } = generatePKCE();
  const state = generateState();

  // Store verifier and state temporarily (you'd want to use Redis or session in production)
  const params = new URLSearchParams({
    client_id: QB_CONFIG.clientId,
    response_type: 'code',
    scope: QB_CONFIG.scopes.join(' '),
    redirect_uri: QB_CONFIG.redirectUri,
    state: `${state}:${companyId}`,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });

  return {
    url: `${QB_CONFIG.authorizationUrl}?${params.toString()}`,
    verifier,
    state,
  };
}

// Exchange authorization code for tokens
export async function exchangeCodeForTokens(
  code: string,
  verifier: string
): Promise<OAuthTokenResponse> {
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: QB_CONFIG.redirectUri,
    code_verifier: verifier,
  });

  const auth = Buffer.from(
    `${QB_CONFIG.clientId}:${QB_CONFIG.clientSecret}`
  ).toString('base64');

  const response = await fetch(QB_CONFIG.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${auth}`,
      Accept: 'application/json',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token exchange failed: ${error}`);
  }

  return response.json();
}

// Refresh access token
export async function refreshAccessToken(
  refreshToken: string
): Promise<OAuthTokenResponse> {
  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const auth = Buffer.from(
    `${QB_CONFIG.clientId}:${QB_CONFIG.clientSecret}`
  ).toString('base64');

  const response = await fetch(QB_CONFIG.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${auth}`,
      Accept: 'application/json',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token refresh failed: ${error}`);
  }

  return response.json();
}

// Revoke tokens
export async function revokeTokens(token: string): Promise<void> {
  const params = new URLSearchParams({
    token,
  });

  const auth = Buffer.from(
    `${QB_CONFIG.clientId}:${QB_CONFIG.clientSecret}`
  ).toString('base64');

  const response = await fetch(
    'https://developer.api.intuit.com/v2/oauth2/tokens/revoke',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${auth}`,
        Accept: 'application/json',
      },
      body: params.toString(),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token revocation failed: ${error}`);
  }
}

// Store connection in database
export async function storeConnection(
  companyId: string,
  tokenResponse: OAuthTokenResponse,
  realmId: string
) {
  const supabase = await createClient();

  const expiresAt = new Date(
    Date.now() + tokenResponse.expires_in * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from('integration_connections')
    .upsert(
      {
        provider: 'quickbooks',
        company_id: companyId,
        access_token: tokenResponse.access_token,
        refresh_token: tokenResponse.refresh_token,
        token_type: tokenResponse.token_type,
        expires_at: expiresAt,
        scope: tokenResponse.scope,
        external_account_id: realmId,
        connection_metadata: {
          realm_id: realmId,
          x_refresh_token_expires_in: tokenResponse.x_refresh_token_expires_in,
        },
        status: 'active',
        health_status: 'healthy',
        connected_at: new Date().toISOString(),
      },
      {
        onConflict: 'provider,company_id',
      }
    )
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to store connection: ${error.message}`);
  }

  return data;
}

// Get connection with token refresh
export async function getConnection(companyId: string) {
  const supabase = await createClient();

  const { data: connection, error } = await supabase
    .from('integration_connections')
    .select('*')
    .eq('provider', 'quickbooks')
    .eq('company_id', companyId)
    .eq('status', 'active')
    .single();

  if (error || !connection) {
    throw new Error('QuickBooks not connected');
  }

  // Check if token needs refresh
  const expiresAt = new Date(connection.expires_at);
  const now = new Date();
  const bufferMs = TOKEN_REFRESH_BUFFER_MINUTES * 60 * 1000;

  if (expiresAt.getTime() - now.getTime() < bufferMs) {
    // Token is expired or about to expire, refresh it
    try {
      const tokenResponse = await refreshAccessToken(connection.refresh_token!);

      const newExpiresAt = new Date(
        Date.now() + tokenResponse.expires_in * 1000
      ).toISOString();

      const { data: updatedConnection } = await supabase
        .from('integration_connections')
        .update({
          access_token: tokenResponse.access_token,
          refresh_token: tokenResponse.refresh_token || connection.refresh_token,
          expires_at: newExpiresAt,
          updated_at: new Date().toISOString(),
        })
        .eq('id', connection.id)
        .select()
        .single();

      return updatedConnection || connection;
    } catch (error) {
      // Mark connection as expired
      await supabase
        .from('integration_connections')
        .update({
          status: 'expired',
          last_error: error instanceof Error ? error.message : 'Token refresh failed',
        })
        .eq('id', connection.id);

      throw error;
    }
  }

  return connection;
}

// Disconnect QuickBooks
export async function disconnectQuickBooks(companyId: string) {
  const supabase = await createClient();

  // Get connection
  const { data: connection } = await supabase
    .from('integration_connections')
    .select('*')
    .eq('provider', 'quickbooks')
    .eq('company_id', companyId)
    .single();

  if (connection) {
    // Revoke tokens
    try {
      if (connection.access_token) {
        await revokeTokens(connection.access_token);
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error revoking tokens');
    }

    // Update status
    await supabase
      .from('integration_connections')
      .update({
        status: 'disconnected',
        disconnected_at: new Date().toISOString(),
      })
      .eq('id', connection.id);
  }
}

// Get QuickBooks company info
export async function getCompanyInfo(connectionId: string) {
  const supabase = await createClient();

  const { data: connection } = await supabase
    .from('integration_connections')
    .select('*')
    .eq('id', connectionId)
    .single();

  if (!connection) {
    throw new Error('Connection not found');
  }

  const realmId = connection.connection_metadata.realm_id;
  const response = await fetch(
    `${QB_API.baseUrl}/company/${realmId}/companyinfo/${realmId}`,
    {
      headers: {
        Authorization: `Bearer ${connection.access_token}`,
        Accept: 'application/json',
      },
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get company info: ${error}`);
  }

  const data = await response.json();
  return data.CompanyInfo;
}

// Validate connection
export async function validateConnection(companyId: string): Promise<boolean> {
  try {
    const connection = await getConnection(companyId);
    const companyInfo = await getCompanyInfo(connection.id);
    return !!companyInfo;
  } catch (error) {
    return false;
  }
}
