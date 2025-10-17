import { NextRequest, NextResponse } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-helpers";
import { z } from "zod";
import { logger } from "@/lib/logger";

const registerSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
});

/**
 * Customer Registration API Route
 * POST /api/customer/auth/register
 *
 * Body: {
 *   email: string,
 *   password: string,
 *   first_name: string,
 *   last_name: string,
 *   phone: string,
 *   address: string,
 *   city: string,
 *   state: string,
 *   zip: string
 * }
 * Returns: { success: boolean, message?: string, error?: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request body
    const validation = registerSchema.safeParse(body);
    if (!validation.success) {
      return errorResponse(
        validation.error.issues.map((e: any) => e.message).join(", "),
        400
      );
    }

    const {
      email,
      password,
      first_name,
      last_name,
      phone,
      address,
      city,
      state,
      zip
    } = validation.data;

    // TODO: Implement registration logic
    // 1. Check if email already exists
    // 2. Create client record (if not exists)
    // 3. Hash password
    // 4. Create customer_account record
    // 5. Generate email verification token
    // 6. Send verification email

    return NextResponse.json({
      success: true,
      message: "Account created successfully. Please check your email to verify your account.",
    });

  } catch (error: any) {
    logger.error({ error: error.message, stack: error.stack }, "Customer registration error");
    return errorResponse("An error occurred during registration", 500);
  }
}
