// =====================================================
// GOOGLE CALENDAR OAUTH 2.0 AUTHENTICATION
// Handles OAuth flow with PKCE for Google Calendar API
// =====================================================

import { createClient } from '@/lib/supabase/server';
import type { OAuthTokenResponse } from '../types';
import { OAUTH_CONFIGS, TOKEN_REFRESH_BUFFER_MINUTES } from '../config';
import crypto from 'crypto';
import { logger } from '@/lib/logger';

const GCAL_CONFIG = OAUTH_CONFIGS['google-calendar']!;

// Generate PKCE
export function generatePKCE() {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64url');

  return { verifier, challenge };
}

export function generateState() {
  return crypto.randomBytes(32).toString('base64url');
}

// Build authorization URL
export function getAuthorizationUrl(userId: string) {
  const { verifier, challenge } = generatePKCE();
  const state = generateState();

  const params = new URLSearchParams({
    client_id: GCAL_CONFIG.clientId,
    response_type: 'code',
    scope: GCAL_CONFIG.scopes.join(' '),
    redirect_uri: GCAL_CONFIG.redirectUri,
    state: `${state}:${userId}`,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    access_type: 'offline',
    prompt: 'consent',
  });

  return {
    url: `${GCAL_CONFIG.authorizationUrl}?${params.toString()}`,
    verifier,
    state,
  };
}

// Exchange code for tokens
export async function exchangeCodeForTokens(
  code: string,
  verifier: string
): Promise<OAuthTokenResponse> {
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: GCAL_CONFIG.redirectUri,
    client_id: GCAL_CONFIG.clientId,
    client_secret: GCAL_CONFIG.clientSecret,
    code_verifier: verifier,
  });

  const response = await fetch(GCAL_CONFIG.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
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
    client_id: GCAL_CONFIG.clientId,
    client_secret: GCAL_CONFIG.clientSecret,
  });

  const response = await fetch(GCAL_CONFIG.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token refresh failed: ${error}`);
  }

  return response.json();
}

// Store connection
export async function storeConnection(
  userId: string,
  companyId: string,
  tokenResponse: OAuthTokenResponse,
  calendarId: string
) {
  const supabase = await createClient();

  const expiresAt = new Date(
    Date.now() + tokenResponse.expires_in * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from('integration_connections')
    .upsert(
      {
        provider: 'google-calendar',
        user_id: userId,
        company_id: companyId,
        access_token: tokenResponse.access_token,
        refresh_token: tokenResponse.refresh_token,
        token_type: tokenResponse.token_type,
        expires_at: expiresAt,
        scope: tokenResponse.scope,
        external_account_id: calendarId,
        connection_metadata: {
          calendar_id: calendarId,
        },
        status: 'active',
        health_status: 'healthy',
        connected_at: new Date().toISOString(),
      },
      {
        onConflict: 'provider,user_id',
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
export async function getConnection(userId: string) {
  const supabase = await createClient();

  const { data: connection, error } = await supabase
    .from('integration_connections')
    .select('*')
    .eq('provider', 'google-calendar')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();

  if (error || !connection) {
    throw new Error('Google Calendar not connected');
  }

  // Check if token needs refresh
  const expiresAt = new Date(connection.expires_at);
  const now = new Date();
  const bufferMs = TOKEN_REFRESH_BUFFER_MINUTES * 60 * 1000;

  if (expiresAt.getTime() - now.getTime() < bufferMs) {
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

// Revoke access
export async function revokeAccess(accessToken: string): Promise<void> {
  await fetch(`https://oauth2.googleapis.com/revoke?token=${accessToken}`, {
    method: 'POST',
  });
}

// Disconnect
export async function disconnectGoogleCalendar(userId: string) {
  const supabase = await createClient();

  const { data: connection } = await supabase
    .from('integration_connections')
    .select('*')
    .eq('provider', 'google-calendar')
    .eq('user_id', userId)
    .single();

  if (connection?.access_token) {
    try {
      await revokeAccess(connection.access_token);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error revoking access');
    }
  }

  if (connection) {
    await supabase
      .from('integration_connections')
      .update({
        status: 'disconnected',
        disconnected_at: new Date().toISOString(),
      })
      .eq('id', connection.id);
  }
}
