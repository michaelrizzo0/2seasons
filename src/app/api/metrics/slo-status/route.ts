// src/app/api/metrics/slo-status/route.ts
// API endpoint for SLO status and monitoring

import { NextRequest, NextResponse } from 'next/server';
import { getSLOMonitor } from '@/lib/metrics/slo-monitor';
import { logger } from '@/lib/logger';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const sloId = searchParams.get('sloId');
    const category = searchParams.get('category');
    const includeViolations = searchParams.get('includeViolations') === 'true';

    const monitor = getSLOMonitor();

    if (sloId) {
      // Get specific SLO status
      const slo = await monitor.getSLODefinition(sloId);
      if (!slo) {
        return NextResponse.json(
          {
            success: false,
            error: 'SLO not found',
          },
          { status: 404 }
        );
      }

      // Get error budget
      const errorBudget = await monitor.calculateErrorBudget(sloId);

      // Get compliance
      const compliance = await monitor.calculateCompliance(sloId);

      // Get active violations if requested
      let violations = null;
      if (includeViolations) {
        violations = await monitor.getActiveViolations(sloId);
      }

      return NextResponse.json({
        success: true,
        data: {
          slo,
          errorBudget,
          compliance,
          violations,
        },
      });
    } else {
      // Get all SLO statuses
      const statusSummary = await monitor.getSLOStatusSummary();

      // Filter by category if provided
      const filteredSummary = category
        ? statusSummary.filter((s) => s.category === category)
        : statusSummary;

      return NextResponse.json({
        success: true,
        data: filteredSummary,
      });
    }
  } catch (error) {
    logger.error({ error }, 'Failed to fetch SLO status');
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch SLO status',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, sloId, violationId, userId, data } = body;

    const monitor = getSLOMonitor();

    switch (action) {
      case 'check_violations':
        // Manually trigger violation check
        const violations = await monitor.checkViolations();
        return NextResponse.json({
          success: true,
          data: violations,
        });

      case 'acknowledge_violation':
        if (!violationId) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing violationId',
            },
            { status: 400 }
          );
        }
        await monitor.acknowledgeViolation(violationId, userId);
        return NextResponse.json({
          success: true,
          message: 'Violation acknowledged',
        });

      case 'resolve_violation':
        if (!violationId) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing violationId',
            },
            { status: 400 }
          );
        }
        await monitor.resolveViolation(violationId, userId, data?.resolutionNotes);
        return NextResponse.json({
          success: true,
          message: 'Violation resolved',
        });

      case 'create_slo':
        if (!data) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing SLO data',
            },
            { status: 400 }
          );
        }
        const newSLO = await monitor.createSLO(data);
        return NextResponse.json({
          success: true,
          data: newSLO,
        });

      case 'update_slo':
        if (!sloId || !data) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing sloId or data',
            },
            { status: 400 }
          );
        }
        const updatedSLO = await monitor.updateSLO(sloId, data);
        return NextResponse.json({
          success: true,
          data: updatedSLO,
        });

      case 'delete_slo':
        if (!sloId) {
          return NextResponse.json(
            {
              success: false,
              error: 'Missing sloId',
            },
            { status: 400 }
          );
        }
        await monitor.deleteSLO(sloId);
        return NextResponse.json({
          success: true,
          message: 'SLO deleted',
        });

      default:
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid action',
          },
          { status: 400 }
        );
    }
  } catch (error) {
    logger.error({ error }, 'Failed to process SLO action');
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to process SLO action',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
