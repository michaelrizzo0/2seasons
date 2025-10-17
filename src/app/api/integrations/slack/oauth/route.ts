import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForTokens, storeConnection } from '@/lib/integrations/slack/auth';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');

    if (!code || !state) {
      return NextResponse.redirect(new URL('/settings/integrations?error=invalid_callback', request.url));
    }

    const [stateToken, companyId] = state.split(':');
    const tokenResponse = await exchangeCodeForTokens(code);
    await storeConnection(companyId, tokenResponse);

    return NextResponse.redirect(new URL('/settings/integrations?success=slack_connected', request.url));
  } catch (error) {
    return NextResponse.redirect(new URL('/settings/integrations?error=oauth_failed', request.url));
  }
}
