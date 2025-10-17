// =====================================================
// SLACK OAUTH AUTHENTICATION
// Handles OAuth flow for Slack workspace integration
// =====================================================

import { createClient } from '@/lib/supabase/server';
import { OAUTH_CONFIGS } from '../config';
import crypto from 'crypto';

const SLACK_CONFIG = OAUTH_CONFIGS.slack!;

export function generateState() {
  return crypto.randomBytes(32).toString('base64url');
}

// Build authorization URL
export function getAuthorizationUrl(companyId: string) {
  const state = generateState();

  const params = new URLSearchParams({
    client_id: SLACK_CONFIG.clientId,
    scope: SLACK_CONFIG.scopes.join(','),
    redirect_uri: SLACK_CONFIG.redirectUri,
    state: `${state}:${companyId}`,
  });

  return {
    url: `${SLACK_CONFIG.authorizationUrl}?${params.toString()}`,
    state,
  };
}

// Exchange code for tokens
export async function exchangeCodeForTokens(code: string) {
  const params = new URLSearchParams({
    code,
    client_id: SLACK_CONFIG.clientId,
    client_secret: SLACK_CONFIG.clientSecret,
    redirect_uri: SLACK_CONFIG.redirectUri,
  });

  const response = await fetch(SLACK_CONFIG.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new Error('Token exchange failed');
  }

  return response.json();
}

// Store connection
export async function storeConnection(
  companyId: string,
  tokenResponse: any
) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('integration_connections')
    .upsert(
      {
        provider: 'slack',
        company_id: companyId,
        access_token: tokenResponse.access_token,
        token_type: 'Bearer',
        scope: tokenResponse.scope,
        external_account_id: tokenResponse.team.id,
        external_account_name: tokenResponse.team.name,
        connection_metadata: {
          team_id: tokenResponse.team.id,
          team_name: tokenResponse.team.name,
          channel_id: tokenResponse.incoming_webhook?.channel_id,
          channel: tokenResponse.incoming_webhook?.channel,
          webhook_url: tokenResponse.incoming_webhook?.url,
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

// Disconnect Slack
export async function disconnectSlack(companyId: string) {
  const supabase = await createClient();

  await supabase
    .from('integration_connections')
    .update({
      status: 'disconnected',
      disconnected_at: new Date().toISOString(),
    })
    .eq('provider', 'slack')
    .eq('company_id', companyId);
}
