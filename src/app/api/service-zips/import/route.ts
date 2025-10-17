import { NextRequest, NextResponse } from "next/server";
import { zipCodeCSV } from "@/lib/csv-utils";
import { logger } from '@/lib/logger';

export async function POST(req: NextRequest) {
  try {
    const text = await req.text();

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { ok: false, error: "Empty CSV content" },
        { status: 400 }
      );
    }

    const result = await zipCodeCSV.import(text);

    return NextResponse.json({
      ok: true,
      imported: result.imported,
      errors: result.errors,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'ZIP import error');
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Import failed' },
      { status: 500 }
    );
  }
}
