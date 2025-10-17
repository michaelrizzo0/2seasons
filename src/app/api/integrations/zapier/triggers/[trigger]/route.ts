import { NextRequest, NextResponse } from 'next/server';
import { getTriggerDefinition, getAllTriggers } from '@/lib/integrations/zapier/triggers';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ trigger: string }> }
) {
  try {
    const { trigger } = await params;

    if (trigger === 'list') {
      // Return all available triggers
      const triggers = getAllTriggers();
      return NextResponse.json({ triggers });
    }

    // Return specific trigger definition with sample data
    const definition = getTriggerDefinition(trigger);

    if (!definition) {
      return NextResponse.json({ error: 'Trigger not found' }, { status: 404 });
    }

    return NextResponse.json(definition);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch trigger' }, { status: 500 });
  }
}
