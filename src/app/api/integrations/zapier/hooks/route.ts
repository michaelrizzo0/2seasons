import { NextRequest, NextResponse } from 'next/server';
import { subscribeZapierHook, unsubscribeZapierHook } from '@/lib/integrations/zapier/webhooks';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();

    const { targetUrl, eventType, filters } = await request.json();

    const subscription = await subscribeZapierHook(
      profile?.company_id!,
      targetUrl,
      eventType,
      filters
    );

    return NextResponse.json({ subscription });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { subscriptionId } = await request.json();
    await unsubscribeZapierHook(subscriptionId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to unsubscribe' }, { status: 500 });
  }
}
