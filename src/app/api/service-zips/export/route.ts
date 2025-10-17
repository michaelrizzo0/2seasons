import { NextResponse } from "next/server";
import { zipCodeCSV } from "@/lib/csv-utils";
import { logger } from '@/lib/logger';

export async function GET() {
  try {
    const csv = await zipCodeCSV.export();

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="approved_zips_${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'ZIP export error');
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Export failed' },
      { status: 500 }
    );
  }
}
