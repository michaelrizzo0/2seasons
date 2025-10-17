import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';

/**
 * Creates a standardized error response
 * @param message - Error message to return
 * @param status - HTTP status code (default: 500)
 * @returns NextResponse with standardized error format
 */
export function errorResponse(message: string, status: number = 500) {
  return NextResponse.json(
    {
      error: {
        message,
        status,
        timestamp: new Date().toISOString(),
      },
    },
    { status }
  );
}

/**
 * Creates a standardized success response
 * @param data - Data to return
 * @param status - HTTP status code (default: 200)
 * @returns NextResponse with standardized success format
 */
export function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
      timestamp: new Date().toISOString(),
    },
    { status }
  );
}

/**
 * Validates request body against expected fields
 * @param body - Request body object
 * @param requiredFields - Array of required field names
 * @returns Error message if validation fails, null otherwise
 */
export function validateRequiredFields(
  body: Record<string, any>,
  requiredFields: string[]
): string | null {
  for (const field of requiredFields) {
    if (!body[field] && body[field] !== 0 && body[field] !== false) {
      return `Missing required field: ${field}`;
    }
  }
  return null;
}

/**
 * Handles API errors consistently
 * @param error - Error object
 * @param defaultMessage - Default error message if error is unknown
 * @returns NextResponse with error details
 */
export function handleApiError(error: unknown, defaultMessage: string = 'An error occurred') {
  logger.error({ error: error.message || error, stack: error.stack }, 'API Error');

  if (error instanceof Error) {
    return errorResponse(error.message, 500);
  }

  return errorResponse(defaultMessage, 500);
}
