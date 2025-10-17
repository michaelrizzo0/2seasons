import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForTokens, storeConnection } from '@/lib/integrations/google-calendar/auth';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      return NextResponse.redirect(
        new URL(`/settings/integrations?error=${encodeURIComponent(error)}`, request.url)
      );
    }

    if (!code || !state) {
      return NextResponse.redirect(
        new URL('/settings/integrations?error=invalid_callback', request.url)
      );
    }

    const [stateToken, userId] = state.split(':');
    const verifier = 'stored_verifier'; // Retrieve from session

    const tokenResponse = await exchangeCodeForTokens(code, verifier);

    const supabase = await createClient();
    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', userId)
      .single();

    await storeConnection(userId, profile?.company_id!, tokenResponse, 'primary');

    return NextResponse.redirect(
      new URL('/settings/integrations?success=google_calendar_connected', request.url)
    );
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Google Calendar OAuth error');
    return NextResponse.redirect(
      new URL(`/settings/integrations?error=oauth_failed`, request.url)
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    const { getAuthorizationUrl } = await import('@/lib/integrations/google-calendar/auth');
    const { url, state } = getAuthorizationUrl(userId);

    return NextResponse.json({ url });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to initiate OAuth' }, { status: 500 });
  }
}
