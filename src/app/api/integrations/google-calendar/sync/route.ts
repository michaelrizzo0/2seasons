import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { syncAllBookingsToCalendar, syncBookingToCalendar } from '@/lib/integrations/google-calendar/sync';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { bookingId } = await request.json();

    let result;
    if (bookingId) {
      await syncBookingToCalendar(bookingId, user.id);
      result = { success: true };
    } else {
      result = await syncAllBookingsToCalendar(user.id);
    }

    return NextResponse.json({ success: true, result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Sync failed' }, { status: 500 });
  }
}
