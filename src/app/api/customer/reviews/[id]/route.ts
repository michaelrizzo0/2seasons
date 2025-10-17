import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import {
  getReview,
  updateReview,
  deleteReview,
} from '@/lib/reviews/moderation';

/**
 * GET /api/customer/reviews/[id]
 * Get a specific review
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: reviewId } = await params;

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


    // Get review
    const result = await getReview(reviewId);

    if (!result.success || !result.review) {
      return NextResponse.json(
        { error: 'Review not found' },
        { status: 404 }
      );
    }

    // Verify ownership
    if (result.review.customer_id !== customer.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    logger.info(`Retrieved review ${reviewId}`);

    return NextResponse.json({
      review: result.review,
    });
  } catch (error) {
    logger.error(`Error fetching review: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/customer/reviews/[id]
 * Update a review
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: reviewId } = await params;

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
    const { rating, title, comment } = body;

    // Validate at least one field to update
    if (rating === undefined && title === undefined && comment === undefined) {
      return NextResponse.json(
        { error: 'At least one field (rating, title, or comment) must be provided' },
        { status: 400 }
      );
    }

    // Update review
    const result = await updateReview(reviewId, customer.id, {
      rating,
      title,
      comment,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to update review' },
        { status: result.error === 'Review not found' ? 404 : 400 }
      );
    }

    logger.info(`Review ${reviewId} updated by customer ${customer.id}`, {
      requiresModeration: result.requiresModeration,
    });

    return NextResponse.json({
      success: true,
      review: result.review,
      requires_moderation: result.requiresModeration,
      message: result.requiresModeration
        ? 'Review updated and is pending moderation'
        : 'Review updated successfully',
    });
  } catch (error) {
    logger.error(`Error updating review: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/customer/reviews/[id]
 * Delete a review
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: reviewId } = await params;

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


    // Delete review
    const result = await deleteReview(reviewId, customer.id);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to delete review' },
        { status: 500 }
      );
    }

    logger.info(`Review ${reviewId} deleted by customer ${customer.id}`);

    return NextResponse.json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    logger.error(`Error deleting review: ${error}`);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
