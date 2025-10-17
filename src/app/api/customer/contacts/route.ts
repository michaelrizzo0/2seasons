"use server";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { getCustomerSession } from "@/lib/customer-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { normalizeCompanyEmail } from "@/lib/email-utils";
import {
  generateHouseholdInvitationToken,
  generateHouseholdReferenceCode,
} from "@/lib/invitations/household";

const PHONE_REGEX = /^\+?[1-9]\d{1,14}$/;

const inviteContactSchema = z
  .object({
    first_name: z.string().trim().min(1, "First name is required").max(100),
    last_name: z.string().trim().min(1, "Last name is required").max(100),
    email: z
      .string()
      .trim()
      .min(1)
      .email("Invalid email address")
      .max(255)
      .optional(),
    phone: z
      .string()
      .trim()
      .min(7, "Phone number is too short")
      .max(20, "Phone number is too long")
      .optional(),
    relationship: z.string().trim().max(50).optional(),
    invited_via: z.enum(["email", "sms", "link"]).optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.email && !value.phone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide an email or phone number for the household member",
        path: ["email"],
      });
    }
  });

type InvitePayload = z.infer<typeof inviteContactSchema>;

function formatContact(record: Record<string, any>) {
  return {
    id: record.id as string,
    customer_id: record.customer_id as string,
    first_name: record.first_name as string,
    last_name: record.last_name as string,
    email: record.email as string | null,
    phone: record.phone as string | null,
    role: record.role as string,
    relationship: record.relationship as string | null,
    invitation_token: record.invitation_token as string | null,
    invitation_code: record.invitation_code as string | null,
    invited_via: record.invited_via as string | null,
    invited_at: record.invited_at as string | null,
    accepted_at: record.accepted_at as string | null,
    last_login_at: record.last_login_at as string | null,
    created_at: record.created_at as string,
    updated_at: record.updated_at as string,
  };
}

function normalizePhoneNumber(phone?: string | null): string | null {
  if (!phone) {
    return null;
  }

  const trimmed = phone.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith("+")) {
    const cleaned = `+${trimmed.slice(1).replace(/\D/g, "")}`;
    return cleaned.length > 1 ? cleaned : null;
  }

  const digits = trimmed.replace(/\D/g, "");
  if (!digits) {
    return null;
  }

  if (digits.length === 10) {
    return `+1${digits}`;
  }

  if (digits.length >= 11 && digits.length <= 15) {
    return `+${digits}`;
  }

  return null;
}

async function generateUniqueReferenceCode(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  lastName: string
): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate = generateHouseholdReferenceCode(lastName);
    const { data, error } = await supabase
      .from("customer_contacts")
      .select("id")
      .eq("invitation_code", candidate)
      .maybeSingle();

    if (error) {
      logger.error(
        { error: error.message, code: error.code },
        "Failed to check invitation code uniqueness"
      );
      throw new Error("Failed to generate unique reference code");
    }

    if (!data) {
      return candidate;
    }
  }

  throw new Error("Unable to generate a unique invitation code");
}

export async function GET() {
  try {
    const session = await getCustomerSession();

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("customer_contacts")
      .select(
        "id, customer_id, first_name, last_name, email, phone, role, relationship, invitation_code, invitation_token, invited_via, invited_at, accepted_at, last_login_at, created_at, updated_at"
      )
      .eq("customer_id", session.customerId)
      .order("role", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      logger.error(
        { error: error.message, customerId: session.customerId },
        "Failed to load household contacts"
      );
      return NextResponse.json(
        { error: "Failed to load household contacts" },
        { status: 500 }
      );
    }

    const contacts = (data ?? []).map(formatContact);

    return NextResponse.json({
      contacts,
      summary: {
        total: contacts.length,
        accepted: contacts.filter((contact) => contact.accepted_at).length,
        pending: contacts.filter(
          (contact) => !contact.accepted_at && contact.role !== "primary"
        ).length,
      },
    });
  } catch (error: any) {
    logger.error(
      { error: error?.message || error },
      "Unexpected error loading household contacts"
    );
    return NextResponse.json(
      { error: "Failed to load household contacts" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getCustomerSession();

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const json = await request.json();
    const parsed = inviteContactSchema.safeParse(json);

    if (!parsed.success) {
      const message = parsed.error.issues.map((issue) => issue.message).join(", ");
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const payload: InvitePayload = parsed.data;
    const supabase = getSupabaseAdmin();

    const normalizedEmail = payload.email
      ? normalizeCompanyEmail(payload.email)
      : null;

    const normalizedPhone = normalizePhoneNumber(payload.phone);
    if (payload.phone && !normalizedPhone) {
      return NextResponse.json(
        { error: "Phone number format is invalid" },
        { status: 400 }
      );
    }

    if (normalizedPhone && !PHONE_REGEX.test(normalizedPhone)) {
      return NextResponse.json(
        { error: "Phone number format is invalid" },
        { status: 400 }
      );
    }

    const invitationToken = generateHouseholdInvitationToken();
    const invitationCode = await generateUniqueReferenceCode(
      supabase,
      payload.last_name
    );

    const invitedVia =
      payload.invited_via ??
      (normalizedEmail ? "email" : normalizedPhone ? "sms" : "link");

    const relationship =
      payload.relationship && payload.relationship.trim().length > 0
        ? payload.relationship.trim()
        : null;

    const insertPayload = {
      customer_id: session.customerId,
      first_name: payload.first_name,
      last_name: payload.last_name,
      email: normalizedEmail,
      phone: normalizedPhone,
      relationship,
      role: "secondary",
      invited_via: invitedVia,
      invitation_token: invitationToken,
      invitation_code: invitationCode,
      invited_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("customer_contacts")
      .insert(insertPayload)
      .select(
        "id, customer_id, first_name, last_name, email, phone, role, relationship, invitation_code, invitation_token, invited_via, invited_at, accepted_at, last_login_at, created_at, updated_at"
      )
      .single();

    if (error) {
      const constraint = error?.details || error?.code;

      if (constraint?.includes("idx_customer_contacts_email_unique")) {
        return NextResponse.json(
          {
            error:
              "That email is already associated with a household member. Try a different email address.",
          },
          { status: 409 }
        );
      }

      if (constraint?.includes("customer_contacts_email_or_phone_required")) {
        return NextResponse.json(
          { error: "A contact must include an email or phone number" },
          { status: 400 }
        );
      }

      logger.error(
        {
          error: error.message,
          details: error.details,
          customerId: session.customerId,
        },
        "Failed to create household contact"
      );
      return NextResponse.json(
        { error: "Failed to create household contact" },
        { status: 500 }
      );
    }

    const contact = formatContact(data);

    return NextResponse.json({
      success: true,
      contact,
    });
  } catch (error: any) {
    logger.error(
      { error: error?.message || error },
      "Unexpected error creating household contact"
    );
    return NextResponse.json(
      { error: "Failed to create household contact" },
      { status: 500 }
    );
  }
}
