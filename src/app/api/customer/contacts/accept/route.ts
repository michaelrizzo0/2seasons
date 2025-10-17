"use server";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { logger } from "@/lib/logger";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const acceptSchema = z
  .object({
    token: z.string().trim().min(1).optional(),
    code: z.string().trim().toUpperCase().min(6).max(16).optional(),
    last_name: z.string().trim().min(1).optional(),
    password: z.string().min(8, "Password must be at least 8 characters"),
  })
  .refine(
    (value) => {
      if (value.token) {
        return true;
      }
      return Boolean(value.code && value.last_name);
    },
    {
      message: "Provide an invitation token or a reference code with last name",
      path: ["token"],
    }
  );

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = acceptSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues.map((issue) => issue.message).join(", ");
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const { token, code, last_name, password } = parsed.data;
    const supabase = getSupabaseAdmin();

    let contactQuery = supabase
      .from("customer_contacts")
      .select(
        "id, customer_id, first_name, last_name, email, role, invitation_token, invitation_code, accepted_at"
      )
      .limit(1);

    if (token) {
      contactQuery = contactQuery.eq("invitation_token", token);
    } else if (code) {
      contactQuery = contactQuery.eq("invitation_code", code);
    }

    const { data: contact, error: fetchError } = await contactQuery.single();

    if (fetchError || !contact) {
      return NextResponse.json(
        { error: "Invitation not found or already claimed" },
        { status: 404 }
      );
    }

    if (contact.role === "primary") {
      return NextResponse.json(
        { error: "Primary contacts are already active on the account" },
        { status: 400 }
      );
    }

    if (contact.accepted_at) {
      return NextResponse.json(
        { error: "This invitation has already been accepted" },
        { status: 409 }
      );
    }

    if (code && last_name) {
      const normalizedLastName = last_name.trim().toLowerCase();
      if (contact.last_name.trim().toLowerCase() !== normalizedLastName) {
        return NextResponse.json(
          { error: "Household code and last name do not match" },
          { status: 400 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const acceptedAt = new Date().toISOString();

    const { error: loginUpsertError } = await supabase
      .from("customer_contact_logins")
      .upsert(
        {
          contact_id: contact.id,
          auth_method: "password",
          password_hash: passwordHash,
          last_login_at: null,
          created_at: acceptedAt,
          updated_at: acceptedAt,
        },
        { onConflict: "contact_id" }
      );

    if (loginUpsertError) {
      logger.error(
        { error: loginUpsertError.message, contactId: contact.id },
        "Failed to create contact login credentials"
      );
      return NextResponse.json(
        { error: "Failed to activate invitation" },
        { status: 500 }
      );
    }

    const { error: updateError } = await supabase
      .from("customer_contacts")
      .update({
        accepted_at: acceptedAt,
        invitation_token: null,
      })
      .eq("id", contact.id);

    if (updateError) {
      logger.error(
        { error: updateError.message, contactId: contact.id },
        "Failed to finalize contact activation"
      );
      return NextResponse.json(
        { error: "Failed to activate invitation" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      customer_id: contact.customer_id,
      contact_id: contact.id,
      contact_role: contact.role === "primary" ? "primary" : "secondary",
    });
  } catch (error: any) {
    logger.error(
      { error: error?.message || error },
      "Unexpected error accepting household invitation"
    );
    return NextResponse.json(
      { error: "Failed to accept invitation" },
      { status: 500 }
    );
  }
}
