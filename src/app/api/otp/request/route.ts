// POST /api/otp/request
// Generate and send OTP via SMS (Twilio) or Email (Resend)

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { Twilio } from "twilio";
import { Resend } from "resend";
import { checkRateLimit } from "@/lib/rate-limiter";
import { logger } from '@/lib/logger';

const requestSchema = z.object({
  channel: z.enum(["sms", "email"]),
  phone: z.string().optional(),
  email: z.string().email().optional(),
}).refine(
  (data) => {
    if (data.channel === "sms" && !data.phone) return false;
    if (data.channel === "email" && !data.email) return false;
    return true;
  },
  { message: "Phone required for SMS, email required for email" }
);

const OTP_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 3;
const RATE_LIMIT_WINDOW_MINUTES = 15;
const MAX_REQUESTS_PER_WINDOW = 3;

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(req: NextRequest) {
  try {
    // Check rate limit
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    const rateCheck = await checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json({ error: rateCheck.error }, { status: 429 });
    }

    const body = await req.json();
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { channel, phone, email } = parsed.data;
    const customerLookup = channel === "sms" ? phone! : email!;

    // Get client IP and user agent for logging
    const ipAddress = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";

    const supabase = getSupabaseAdmin();

    // Rate limiting: check recent requests from this identifier
    const rateLimitStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MINUTES * 60 * 1000);
    const { data: recentOTPs, error: rateLimitError } = await supabase
      .from("otp_codes")
      .select("id")
      .eq("customer_lookup", customerLookup)
      .eq("channel", channel)
      .gte("created_at", rateLimitStart.toISOString());

    if (rateLimitError) {
      logger.error({ data: rateLimitError }, 'Rate limit check error');
      return NextResponse.json(
        { error: "Failed to verify rate limit" },
        { status: 500 }
      );
    }

    if (recentOTPs && recentOTPs.length >= MAX_REQUESTS_PER_WINDOW) {
      return NextResponse.json(
        {
          error: "Rate limit exceeded",
          message: `Too many requests. Please try again in ${RATE_LIMIT_WINDOW_MINUTES} minutes.`,
        },
        { status: 429 }
      );
    }

    // Generate OTP and hash it
    const code = generateOTP();
    const salt = await bcrypt.genSalt(10);
    const codeHash = await bcrypt.hash(code, salt);

    // Store OTP in database
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
    const { data: otpRecord, error: insertError } = await supabase
      .from("otp_codes")
      .insert({
        customer_lookup: customerLookup,
        channel,
        code_hash: codeHash,
        attempts: 0,
        max_attempts: MAX_ATTEMPTS,
        expires_at: expiresAt.toISOString(),
        ip_address: ipAddress,
        user_agent: userAgent,
      } as any)
      .select()
      .single();

    if (insertError || !otpRecord) {
      logger.error({ data: insertError }, 'Failed to store OTP');
      return NextResponse.json(
        { error: "Failed to generate verification code" },
        { status: 500 }
      );
    }

    // Send OTP via appropriate channel
    if (channel === "sms") {
      await sendSMS(phone!, code);
    } else {
      await sendEmail(email!, code);
    }

    return NextResponse.json({
      success: true,
      message: `Verification code sent via ${channel}`,
      expiresIn: OTP_TTL_MINUTES * 60, // seconds
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'OTP request error');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

async function sendSMS(phone: string, code: string) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    throw new Error("Twilio credentials not configured");
  }

  const client = new Twilio(accountSid, authToken);

  try {
    await client.messages.create({
      body: `Your 2 Seasons HVAC verification code is: ${code}. Valid for ${OTP_TTL_MINUTES} minutes.`,
      from: fromNumber,
      to: phone,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Twilio SMS error');
    throw new Error("Failed to send SMS");
  }
}

async function sendEmail(email: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error("Resend API key not configured");
  }

  const resend = new Resend(apiKey);

  try {
    await resend.emails.send({
      from: "2 Seasons HVAC <noreply@2seasons.com>",
      to: email,
      subject: "Your Verification Code",
      html: `
        <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #0a84ff;">2 Seasons HVAC</h1>
          <p>Your verification code is:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 20px; background: #f5f5f5; border-radius: 8px; text-align: center;">
            ${code}
          </div>
          <p style="color: #666; margin-top: 20px;">This code will expire in ${OTP_TTL_MINUTES} minutes.</p>
          <p style="color: #999; font-size: 12px;">If you didn't request this code, please ignore this email.</p>
        </div>
      `,
    });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Resend email error');
    throw new Error("Failed to send email");
  }
}
