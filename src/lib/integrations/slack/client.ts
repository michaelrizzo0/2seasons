// =====================================================
// SLACK API CLIENT
// Send notifications to Slack channels
// =====================================================

import { createClient } from '@/lib/supabase/server';
import type { SlackNotification } from '../types';
import { API_CONFIGS } from '../config';

const SLACK_API = API_CONFIGS.slack;

class SlackClient {
  constructor(private accessToken: string) {}

  async postMessage(message: SlackNotification) {
    const response = await fetch(`${SLACK_API.baseUrl}/chat.postMessage`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Slack API error: ${error.error}`);
    }

    return response.json();
  }

  async listChannels() {
    const response = await fetch(
      `${SLACK_API.baseUrl}/conversations.list?types=public_channel,private_channel`,
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Slack API error: ${error.error}`);
    }

    return response.json();
  }
}

// Get Slack client
async function getSlackClient(companyId: string): Promise<SlackClient> {
  const supabase = await createClient();

  const { data: connection } = await supabase
    .from('integration_connections')
    .select('*')
    .eq('provider', 'slack')
    .eq('company_id', companyId)
    .eq('status', 'active')
    .single();

  if (!connection) {
    throw new Error('Slack not connected');
  }

  return new SlackClient(connection.access_token!);
}

// Send notification
export async function sendSlackNotification(
  companyId: string,
  message: SlackNotification
): Promise<void> {
  const client = await getSlackClient(companyId);
  await client.postMessage(message);
}

// Get available channels
export async function getSlackChannels(companyId: string) {
  const client = await getSlackClient(companyId);
  const response = await client.listChannels();
  return response.channels;
}

// Test connection
export async function testSlackConnection(companyId: string): Promise<boolean> {
  try {
    await getSlackChannels(companyId);
    return true;
  } catch (error) {
    return false;
  }
}
