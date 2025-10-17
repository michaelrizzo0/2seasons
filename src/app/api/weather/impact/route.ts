import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { logger } from '@/lib/logger';
import {
  getBookingsAffectedByWeather,
  checkServiceWeatherSafety,
  logWeatherImpact,
  getCurrentWeather,
} from '@/lib/weather-service';

/**
 * GET /api/weather/impact
 * Get bookings affected by weather conditions or alerts
 * Query params:
 * - alert_id: specific alert ID to check
 * - start_date: start of date range (default: now)
 * - end_date: end of date range (default: +7 days)
 * - check_safety: if true, check current weather safety for all bookings
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const alertId = searchParams.get('alert_id');
    const startDateParam = searchParams.get('start_date');
    const endDateParam = searchParams.get('end_date');
    const checkSafety = searchParams.get('check_safety') === 'true';

    const startDate = startDateParam ? new Date(startDateParam) : new Date();
    const endDate = endDateParam
      ? new Date(endDateParam)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Get bookings affected by weather alerts
    const affectedBookings = await getBookingsAffectedByWeather(
      alertId || undefined,
      startDate,
      endDate
    );

    // If check_safety is true, also check current weather for each booking
    if (checkSafety && affectedBookings.length > 0) {
      const supabase = getSupabaseAdmin();

      // Get booking addresses
      const bookingIds = affectedBookings.map((b) => b.booking_id);
      const { data: bookings } = await supabase
        .from('bookings')
        .select(`
          id,
          service_category,
          service_address_id,
          addresses:service_address_id (
            latitude,
            longitude
          )
        `)
        .in('id', bookingIds);

      if (bookings) {
        // Check weather safety for each booking
        const safetyChecks = await Promise.all(
          bookings.map(async (booking: any) => {
            if (!booking.addresses?.latitude || !booking.addresses?.longitude) {
              return {
                booking_id: booking.id,
                safety: null,
                error: 'No coordinates available',
              };
            }

            try {
              const weather = await getCurrentWeather(
                booking.addresses.latitude,
                booking.addresses.longitude
              );

              const safety = await checkServiceWeatherSafety(
                booking.service_category,
                weather
              );

              return {
                booking_id: booking.id,
                weather: {
                  temperature: weather.temperature,
                  conditions: weather.conditions,
                  windSpeed: weather.windSpeed,
                  precipitationProbability: weather.precipitationProbability,
                },
                safety,
              };
            } catch (error: any) {
              return {
                booking_id: booking.id,
                safety: null,
                error: error.message,
              };
            }
          })
        );

        // Merge safety checks with affected bookings
        const enrichedBookings = affectedBookings.map((booking) => {
          const safetyCheck = safetyChecks.find(
            (sc) => sc.booking_id === booking.booking_id
          );
          return {
            ...booking,
            current_weather: safetyCheck?.weather,
            safety_assessment: safetyCheck?.safety,
          };
        });

        return NextResponse.json({
          affected_bookings: enrichedBookings,
          total_affected: enrichedBookings.length,
          unsafe_count: enrichedBookings.filter(
            (b) => b.safety_assessment && !b.safety_assessment.isSafe
          ).length,
        });
      }
    }

    return NextResponse.json({
      affected_bookings: affectedBookings,
      total_affected: affectedBookings.length,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching weather impact');
    return NextResponse.json(
      { error: error.message || 'Failed to fetch weather impact' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/weather/impact
 * Log a weather impact event on a booking
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      weatherAlertId,
      bookingId,
      routeId,
      weatherEvent,
      temperature,
      conditions,
      precipitationProbability,
      windSpeed,
      impactType,
      impactSeverity,
      actionTaken,
      automatedAction,
      notifiedCustomer,
      notifiedTechnician,
      revenueImpact,
      costImpact,
      notes,
      weatherData,
    } = body;

    if (!bookingId || !weatherEvent || !impactType) {
      return NextResponse.json(
        { error: 'Missing required fields: bookingId, weatherEvent, impactType' },
        { status: 400 }
      );
    }

    // Validate impact type
    const validImpactTypes = [
      'cancelled',
      'rescheduled',
      'delayed',
      'route_changed',
      'warning_issued',
      'no_impact',
    ];

    if (!validImpactTypes.includes(impactType)) {
      return NextResponse.json(
        { error: `Invalid impact type. Must be one of: ${validImpactTypes.join(', ')}` },
        { status: 400 }
      );
    }

    const impactId = await logWeatherImpact({
      weatherAlertId,
      bookingId,
      routeId,
      weatherEvent,
      temperature,
      conditions,
      precipitationProbability,
      windSpeed,
      impactType,
      impactSeverity,
      actionTaken,
      automatedAction,
      notifiedCustomer,
      notifiedTechnician,
      handledByEmployeeId: session.employee.id,
      revenueImpact,
      costImpact,
      notes,
      weatherData,
    });

    // Log audit trail
    const { logAudit } = await import('@/lib/auth');
    await logAudit({
      employeeId: session.employee.id,
      employeeName: `${session.employee.first_name} ${session.employee.last_name}`,
      employeePosition: session.employee.position,
      action: 'create',
      tableName: 'weather_impact_log',
      recordId: impactId,
      newValues: { bookingId, weatherEvent, impactType } as any,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
      userAgent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json({
      message: 'Weather impact logged successfully',
      id: impactId,
    });
  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error logging weather impact');
    return NextResponse.json(
      { error: error.message || 'Failed to log weather impact' },
      { status: 500 }
    );
  }
}
