import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import {
  getCustomerReviews,
  submitReview,
  getReviewStatistics,
} from '@/lib/reviews/moderation';

/**
 * GET /api/customer/reviews
 * Get all reviews submitted by the authenticated customer
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get customer profile
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50');
    const status = searchParams.get('status') as 'pending' | 'approved' | 'rejected' | 'flagged' | undefined;

    // Get reviews
    const result = await getCustomerReviews(customer.id, {
      limit,
      status,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to fetch reviews' },
        { status: 500 }
      );
    }

    logger.info(`Retrieved ${result.reviews?.length || 0} reviews for customer ${customer.id}`);

    return NextResponse.json({
      reviews: result.reviews || [],
    });
  } catch (error) {
    logger.error(`Error fetching customer reviews: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/customer/reviews
 * Submit a new review
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get customer profile
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Parse request body
    const body = await request.json();
    const { service_request_id, rating, title, comment } = body;

    if (!service_request_id) {
      return NextResponse.json(
        { error: 'service_request_id is required' },
        { status: 400 }
      );
    }

    if (!rating) {
      return NextResponse.json(
        { error: 'rating is required' },
        { status: 400 }
      );
    }

    // Verify service request belongs to customer and is completed
    const { data: serviceRequest, error: serviceError } = await supabase
      .from('service_requests')
      .select('id, customer_id, status')
      .eq('id', service_request_id)
      .single();

    if (serviceError || !serviceRequest) {
      return NextResponse.json(
        { error: 'Service request not found' },
        { status: 404 }
      );
    }

    if (serviceRequest.customer_id !== customer.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (serviceRequest.status !== 'completed') {
      return NextResponse.json(
        { error: 'Can only review completed service requests' },
        { status: 400 }
      );
    }

    // Submit review
    const result = await submitReview({
      customer_id: customer.id,
      service_request_id,
      rating,
      title,
      comment,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to submit review' },
        { status: 400 }
      );
    }

    logger.info(`Review submitted by customer ${customer.id} for service request ${service_request_id}`, {
      reviewId: result.review?.id,
      requiresModeration: result.requiresModeration,
    });

    return NextResponse.json({
      success: true,
      review: result.review,
      requires_moderation: result.requiresModeration,
      message: result.requiresModeration
        ? 'Review submitted and is pending moderation'
        : 'Review submitted successfully',
    }, { status: 201 });
  } catch (error) {
    logger.error(`Error submitting review: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
