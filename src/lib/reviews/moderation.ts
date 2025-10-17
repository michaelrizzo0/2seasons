/**
 * Review Moderation System
 * Handles review submission, profanity filtering, spam detection, and admin moderation
 */

import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

export interface Review {
  id: string;
  customer_id: string;
  service_request_id: string;
  rating: number;
  title?: string;
  comment?: string;
  status: 'pending' | 'approved' | 'rejected' | 'flagged';
  moderation_notes?: string;
  moderated_by?: string;
  moderated_at?: Date;
  flagged_reason?: string;
  spam_score?: number;
  created_at: Date;
  updated_at: Date;
}

export interface ReviewSubmission {
  customer_id: string;
  service_request_id: string;
  rating: number;
  title?: string;
  comment?: string;
}

export interface ModerationResult {
  approved: boolean;
  flags: string[];
  spam_score: number;
  filtered_content?: {
    title?: string;
    comment?: string;
  };
}

// Profanity word list (basic implementation - extend as needed)
const PROFANITY_LIST = [
  'damn',
  'hell',
  'crap',
  'stupid',
  'idiot',
  'sucks',
  // Add more as needed - keep family-friendly
];

// Spam indicators
const SPAM_INDICATORS = [
  'visit my website',
  'click here',
  'buy now',
  'limited time offer',
  'www.',
  'http://',
  'https://',
  '@',
  'follow me',
  'check out',
  'promo code',
  'discount code',
];

/**
 * Check if content contains profanity
 */
function containsProfanity(text: string): boolean {
  if (!text) return false;

  const lowerText = text.toLowerCase();
  return PROFANITY_LIST.some(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    return regex.test(lowerText);
  });
}

/**
 * Filter profanity from text
 */
function filterProfanity(text: string): string {
  if (!text) return text;

  let filtered = text;
  PROFANITY_LIST.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    filtered = filtered.replace(regex, '*'.repeat(word.length));
  });

  return filtered;
}

/**
 * Calculate spam score (0-100, higher = more likely spam)
 */
function calculateSpamScore(title?: string, comment?: string): number {
  let score = 0;
  const content = `${title || ''} ${comment || ''}`.toLowerCase();

  // Check for spam indicators
  SPAM_INDICATORS.forEach(indicator => {
    if (content.includes(indicator.toLowerCase())) {
      score += 15;
    }
  });

  // Check for excessive capitalization
  const capitalRatio = (content.match(/[A-Z]/g) || []).length / content.length;
  if (capitalRatio > 0.5) {
    score += 20;
  }

  // Check for excessive punctuation
  const punctuationRatio = (content.match(/[!?]/g) || []).length / content.length;
  if (punctuationRatio > 0.1) {
    score += 15;
  }

  // Check for repeated characters (e.g., "aaaaamazing")
  if (/(.)\1{4,}/.test(content)) {
    score += 20;
  }

  // Check for very short reviews with 5-star rating (suspicious)
  if (comment && comment.length < 20) {
    score += 10;
  }

  // Check for email patterns
  if (content.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i)) {
    score += 25;
  }

  // Check for phone number patterns
  if (content.match(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/)) {
    score += 25;
  }

  return Math.min(score, 100);
}

/**
 * Validate review rating
 */
function validateRating(rating: number): { valid: boolean; error?: string } {
  if (typeof rating !== 'number') {
    return { valid: false, error: 'Rating must be a number' };
  }

  if (!Number.isInteger(rating)) {
    return { valid: false, error: 'Rating must be a whole number' };
  }

  if (rating < 1 || rating > 5) {
    return { valid: false, error: 'Rating must be between 1 and 5' };
  }

  return { valid: true };
}

/**
 * Validate review content
 */
function validateContent(submission: ReviewSubmission): { valid: boolean; error?: string } {
  // Validate rating
  const ratingValidation = validateRating(submission.rating);
  if (!ratingValidation.valid) {
    return ratingValidation;
  }

  // Title length validation
  if (submission.title && submission.title.length > 200) {
    return { valid: false, error: 'Title must be 200 characters or less' };
  }

  // Comment length validation
  if (submission.comment && submission.comment.length > 5000) {
    return { valid: false, error: 'Comment must be 5000 characters or less' };
  }

  // At least one of title or comment must be provided
  if (!submission.title?.trim() && !submission.comment?.trim()) {
    return { valid: false, error: 'Either title or comment must be provided' };
  }

  return { valid: true };
}

/**
 * Perform automated moderation on review content
 */
export function moderateReview(
  title?: string,
  comment?: string,
  rating?: number
): ModerationResult {
  const flags: string[] = [];

  // Check for profanity
  if (containsProfanity(title || '')) {
    flags.push('profanity_in_title');
  }
  if (containsProfanity(comment || '')) {
    flags.push('profanity_in_comment');
  }

  // Calculate spam score
  const spamScore = calculateSpamScore(title, comment);
  if (spamScore > 50) {
    flags.push('potential_spam');
  }

  // Check for suspicious patterns
  if (rating === 5 && comment && comment.length < 10) {
    flags.push('suspiciously_short');
  }

  // Check for all caps
  if (comment && comment === comment.toUpperCase() && comment.length > 20) {
    flags.push('excessive_caps');
  }

  // Determine if review should be auto-approved
  const autoApprove = flags.length === 0 && spamScore < 30;

  // Filter profanity if present
  const filtered = {
    title: title ? filterProfanity(title) : undefined,
    comment: comment ? filterProfanity(comment) : undefined,
  };

  return {
    approved: autoApprove,
    flags,
    spam_score: spamScore,
    filtered_content: filtered,
  };
}

/**
 * Submit a review
 */
export async function submitReview(
  submission: ReviewSubmission
): Promise<{ success: boolean; review?: Review; error?: string; requiresModeration?: boolean }> {
  try {
    const supabase = await createClient();

    // Validate content
    const validation = validateContent(submission);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Check if customer has already reviewed this service request
    const { data: existingReview, error: checkError } = await supabase
      .from('service_reviews')
      .select('id')
      .eq('customer_id', submission.customer_id)
      .eq('service_request_id', submission.service_request_id)
      .single();

    if (existingReview) {
      return { success: false, error: 'You have already reviewed this service' };
    }

    // Perform automated moderation
    const moderation = moderateReview(
      submission.title,
      submission.comment,
      submission.rating
    );

    // Determine status based on moderation
    let status: 'pending' | 'approved' | 'flagged' = 'pending';
    if (moderation.approved) {
      status = 'approved';
    } else if (moderation.flags.length > 0) {
      status = 'flagged';
    }

    // Create review
    const { data: review, error } = await supabase
      .from('service_reviews')
      .insert({
        customer_id: submission.customer_id,
        service_request_id: submission.service_request_id,
        rating: submission.rating,
        title: moderation.filtered_content?.title || submission.title,
        comment: moderation.filtered_content?.comment || submission.comment,
        status,
        spam_score: moderation.spam_score,
        flagged_reason: moderation.flags.length > 0 ? moderation.flags.join(', ') : null,
      })
      .select()
      .single();

    if (error) {
      logger.error(`Failed to submit review: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(
      `Review submitted by customer ${submission.customer_id} with status ${status}`,
      { reviewId: review.id, spamScore: moderation.spam_score, flags: moderation.flags }
    );

    return {
      success: true,
      review,
      requiresModeration: !moderation.approved,
    };
  } catch (error) {
    logger.error(`Error submitting review: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get review by ID
 */
export async function getReview(
  reviewId: string
): Promise<{ success: boolean; review?: Review; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('service_reviews')
      .select('*')
      .eq('id', reviewId)
      .single();

    if (error) {
      logger.error(`Failed to get review: ${error.message}`);
      return { success: false, error: error.message };
    }

    return { success: true, review: data };
  } catch (error) {
    logger.error(`Error getting review: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get reviews for a customer
 */
export async function getCustomerReviews(
  customerId: string,
  options?: {
    limit?: number;
    status?: 'pending' | 'approved' | 'rejected' | 'flagged';
  }
): Promise<{ success: boolean; reviews?: Review[]; error?: string }> {
  try {
    const supabase = await createClient();

    let query = supabase
      .from('service_reviews')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (options?.status) {
      query = query.eq('status', options.status);
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) {
      logger.error(`Failed to get customer reviews: ${error.message}`);
      return { success: false, error: error.message };
    }

    return { success: true, reviews: data || [] };
  } catch (error) {
    logger.error(`Error getting customer reviews: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get reviews for a service request
 */
export async function getServiceRequestReviews(
  serviceRequestId: string
): Promise<{ success: boolean; reviews?: Review[]; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('service_reviews')
      .select('*')
      .eq('service_request_id', serviceRequestId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (error) {
      logger.error(`Failed to get service request reviews: ${error.message}`);
      return { success: false, error: error.message };
    }

    return { success: true, reviews: data || [] };
  } catch (error) {
    logger.error(`Error getting service request reviews: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get pending reviews for moderation
 */
export async function getPendingReviews(
  limit: number = 50
): Promise<{ success: boolean; reviews?: Review[]; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('service_reviews')
      .select('*')
      .in('status', ['pending', 'flagged'])
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) {
      logger.error(`Failed to get pending reviews: ${error.message}`);
      return { success: false, error: error.message };
    }

    return { success: true, reviews: data || [] };
  } catch (error) {
    logger.error(`Error getting pending reviews: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Approve a review (admin action)
 */
export async function approveReview(
  reviewId: string,
  moderatorId: string,
  notes?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('service_reviews')
      .update({
        status: 'approved',
        moderated_by: moderatorId,
        moderated_at: new Date().toISOString(),
        moderation_notes: notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reviewId);

    if (error) {
      logger.error(`Failed to approve review: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Review ${reviewId} approved by moderator ${moderatorId}`);
    return { success: true };
  } catch (error) {
    logger.error(`Error approving review: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Reject a review (admin action)
 */
export async function rejectReview(
  reviewId: string,
  moderatorId: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('service_reviews')
      .update({
        status: 'rejected',
        moderated_by: moderatorId,
        moderated_at: new Date().toISOString(),
        moderation_notes: reason,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reviewId);

    if (error) {
      logger.error(`Failed to reject review: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Review ${reviewId} rejected by moderator ${moderatorId}`);
    return { success: true };
  } catch (error) {
    logger.error(`Error rejecting review: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Flag a review for manual review
 */
export async function flagReview(
  reviewId: string,
  reason: string,
  flaggedBy?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('service_reviews')
      .update({
        status: 'flagged',
        flagged_reason: reason,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reviewId);

    if (error) {
      logger.error(`Failed to flag review: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Review ${reviewId} flagged: ${reason}`, { flaggedBy });
    return { success: true };
  } catch (error) {
    logger.error(`Error flagging review: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Update a review (customer can edit their own review)
 */
export async function updateReview(
  reviewId: string,
  customerId: string,
  updates: {
    rating?: number;
    title?: string;
    comment?: string;
  }
): Promise<{ success: boolean; review?: Review; error?: string; requiresModeration?: boolean }> {
  try {
    const supabase = await createClient();

    // Get existing review
    const { data: existingReview, error: fetchError } = await supabase
      .from('service_reviews')
      .select('*')
      .eq('id', reviewId)
      .eq('customer_id', customerId)
      .single();

    if (fetchError || !existingReview) {
      return { success: false, error: 'Review not found' };
    }

    // Validate updates
    if (updates.rating !== undefined) {
      const ratingValidation = validateRating(updates.rating);
      if (!ratingValidation.valid) {
        return { success: false, error: ratingValidation.error };
      }
    }

    // Perform automated moderation on new content
    const moderation = moderateReview(
      updates.title ?? existingReview.title,
      updates.comment ?? existingReview.comment,
      updates.rating ?? existingReview.rating
    );

    // Determine new status
    let status: 'pending' | 'approved' | 'flagged' = 'pending';
    if (moderation.approved) {
      status = 'approved';
    } else if (moderation.flags.length > 0) {
      status = 'flagged';
    }

    // Update review
    const updateData: any = {
      updated_at: new Date().toISOString(),
      status,
      spam_score: moderation.spam_score,
    };

    if (updates.rating !== undefined) {
      updateData.rating = updates.rating;
    }
    if (updates.title !== undefined) {
      updateData.title = moderation.filtered_content?.title || updates.title;
    }
    if (updates.comment !== undefined) {
      updateData.comment = moderation.filtered_content?.comment || updates.comment;
    }
    if (moderation.flags.length > 0) {
      updateData.flagged_reason = moderation.flags.join(', ');
    }

    const { data: review, error } = await supabase
      .from('service_reviews')
      .update(updateData)
      .eq('id', reviewId)
      .select()
      .single();

    if (error) {
      logger.error(`Failed to update review: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Review ${reviewId} updated by customer ${customerId}`);
    return {
      success: true,
      review,
      requiresModeration: !moderation.approved,
    };
  } catch (error) {
    logger.error(`Error updating review: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Delete a review
 */
export async function deleteReview(
  reviewId: string,
  customerId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('service_reviews')
      .delete()
      .eq('id', reviewId)
      .eq('customer_id', customerId);

    if (error) {
      logger.error(`Failed to delete review: ${error.message}`);
      return { success: false, error: error.message };
    }

    logger.info(`Review ${reviewId} deleted by customer ${customerId}`);
    return { success: true };
  } catch (error) {
    logger.error(`Error deleting review: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get review statistics for a service provider
 */
export async function getReviewStatistics(): Promise<{
  success: boolean;
  stats?: {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    flagged: number;
    average_rating: number;
    rating_distribution: Record<number, number>;
  };
  error?: string;
}> {
  try {
    const supabase = await createClient();

    const { data: reviews, error } = await supabase
      .from('service_reviews')
      .select('rating, status');

    if (error) {
      logger.error(`Failed to get review statistics: ${error.message}`);
      return { success: false, error: error.message };
    }

    if (!reviews || reviews.length === 0) {
      return {
        success: true,
        stats: {
          total: 0,
          approved: 0,
          pending: 0,
          rejected: 0,
          flagged: 0,
          average_rating: 0,
          rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        },
      };
    }

    const stats = {
      total: reviews.length,
      approved: reviews.filter(r => r.status === 'approved').length,
      pending: reviews.filter(r => r.status === 'pending').length,
      rejected: reviews.filter(r => r.status === 'rejected').length,
      flagged: reviews.filter(r => r.status === 'flagged').length,
      average_rating:
        reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length,
      rating_distribution: {
        1: reviews.filter(r => r.rating === 1).length,
        2: reviews.filter(r => r.rating === 2).length,
        3: reviews.filter(r => r.rating === 3).length,
        4: reviews.filter(r => r.rating === 4).length,
        5: reviews.filter(r => r.rating === 5).length,
      },
    };

    return { success: true, stats };
  } catch (error) {
    logger.error(`Error getting review statistics: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export default {
  moderateReview,
  submitReview,
  getReview,
  getCustomerReviews,
  getServiceRequestReviews,
  getPendingReviews,
  approveReview,
  rejectReview,
  flagReview,
  updateReview,
  deleteReview,
  getReviewStatistics,
};
