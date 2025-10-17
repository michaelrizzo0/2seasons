import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { normalizeCompanyEmail } from "@/lib/email-utils";
import { checkRateLimit } from "@/lib/rate-limiter";
import { logger } from "@/lib/logger";
import { createCustomerSession } from "@/lib/customer-auth";

const loginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

const CUSTOMER_LOGIN_ERROR = "Invalid email or password";

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown";
    const rateCheck = await checkRateLimit(`customer-login:${ip}`);
    if (!rateCheck.allowed) {
      return NextResponse.json({ success: false, error: rateCheck.error }, { status: 429 });
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues.map((issue) => issue.message).join(", ");
      return NextResponse.json({ success: false, error: message }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const normalizedEmail = normalizeCompanyEmail(email);

    if (normalizedEmail !== email.trim().toLowerCase()) {
      logger.info(
        { providedEmail: email, normalizedEmail },
        "Corrected company email domain during customer login"
      );
    }

    const supabase = getSupabaseAdmin();
    const customerQuery = supabase
      .from("customers")
      .select(
        "id, email, first_name, last_name, password_hash, email_verified_at, verified_email, is_portal_active, client_id"
      )
      .ilike("email", normalizedEmail)
      .is("deleted_at", null)
      .maybeSingle();

    const [customerResult, contactResult] = await Promise.allSettled([
      customerQuery,
      supabase
        .from("customer_contacts")
        .select(
          "id, customer_id, first_name, last_name, email, role, relationship, accepted_at, invitation_token, login:customer_contact_logins(password_hash)"
        )
        .ilike("email", normalizedEmail)
        .maybeSingle(),
    ]);

    if (customerResult.status === "fulfilled" && customerResult.value.error) {
      logger.error(
        { error: customerResult.value.error.message, stack: customerResult.value.error.stack },
        "Customer lookup error"
      );
      return NextResponse.json({ success: false, error: CUSTOMER_LOGIN_ERROR }, { status: 401 });
    }

    const primaryCustomer = customerResult.status === "fulfilled" ? customerResult.value.data : null;

    if (primaryCustomer && primaryCustomer.password_hash) {
      const passwordMatch = await bcrypt.compare(password, primaryCustomer.password_hash);

      if (!passwordMatch) {
        return NextResponse.json({ success: false, error: CUSTOMER_LOGIN_ERROR }, { status: 401 });
      }

      const customerId = primaryCustomer.id as string;
      const { data: primaryContact } = await supabase
        .from("customer_contacts")
        .select("id")
        .eq("customer_id", customerId)
        .eq("role", "primary")
        .maybeSingle();

      supabase
        .from("customers")
        .update({
          last_login: new Date().toISOString(),
          is_portal_active: true,
          verified_email: primaryCustomer.verified_email ?? true,
          email_verified_at: primaryCustomer.email_verified_at || new Date().toISOString(),
        })
        .eq("id", customerId)
        .then(({ error }) => {
          if (error) {
            logger.error({ error: error.message, stack: error.stack }, "Failed to update customer login metadata");
          }
        })
        .catch((error) => {
          logger.error({ error: error?.message || error }, "Unexpected error updating customer metadata");
        });

      await createCustomerSession(customerId, primaryCustomer.email as string, {
        contactId: primaryContact?.id ?? null,
        contactRole: "primary",
      });

      const user = {
        id: customerId,
        email: primaryCustomer.email,
        first_name: primaryCustomer.first_name,
        last_name: primaryCustomer.last_name,
        contact_id: primaryContact?.id ?? null,
        contact_role: "primary" as const,
        relationship: "primary",
        client_id: (primaryCustomer as Record<string, unknown>).client_id ?? null,
        email_verified: Boolean(primaryCustomer.email_verified_at ?? primaryCustomer.verified_email),
      };

      return NextResponse.json({
        success: true,
        user,
      });
    }

    if (contactResult.status === "rejected") {
      logger.error(
        { error: contactResult.reason?.message || contactResult.reason },
        "Household contact lookup failed"
      );
      return NextResponse.json({ success: false, error: CUSTOMER_LOGIN_ERROR }, { status: 401 });
    }

    const contactRecord = contactResult.value.data;
    const contactError = contactResult.value.error;

    if (contactError) {
      logger.error({ error: contactError.message }, "Household contact lookup error");
      return NextResponse.json({ success: false, error: CUSTOMER_LOGIN_ERROR }, { status: 401 });
    }

    if (!contactRecord) {
      return NextResponse.json({ success: false, error: CUSTOMER_LOGIN_ERROR }, { status: 401 });
    }

    if (!contactRecord.accepted_at || contactRecord.invitation_token) {
      return NextResponse.json(
        {
          success: false,
          error: "Invitation pending. Ask the household member to accept their invite first.",
        },
        { status: 403 }
      );
    }

    const loginRecord =
      Array.isArray(contactRecord.login) && contactRecord.login.length > 0
        ? contactRecord.login[0]
        : null;

    if (!loginRecord?.password_hash) {
      return NextResponse.json(
        {
          success: false,
          error: "Invitation incomplete. Ask the household member to set their password.",
        },
        { status: 403 }
      );
    }

    const passwordMatch = await bcrypt.compare(password, loginRecord.password_hash);

    if (!passwordMatch) {
      return NextResponse.json({ success: false, error: CUSTOMER_LOGIN_ERROR }, { status: 401 });
    }

    const { data: parentCustomer, error: parentError } = await supabase
      .from("customers")
      .select(
        "id, email, first_name, last_name, email_verified_at, verified_email, client_id, is_portal_active"
      )
      .eq("id", contactRecord.customer_id)
      .is("deleted_at", null)
      .maybeSingle();

    if (parentError || !parentCustomer) {
      logger.error(
        { error: parentError?.message || parentError, customerId: contactRecord.customer_id },
        "Failed to load parent customer for household login"
      );
      return NextResponse.json({ success: false, error: CUSTOMER_LOGIN_ERROR }, { status: 401 });
    }

    const now = new Date().toISOString();

    void supabase
      .from("customer_contact_logins")
      .update({ last_login_at: now })
      .eq("contact_id", contactRecord.id)
      .then(({ error }) => {
        if (error) {
          logger.error({ error: error.message, contactId: contactRecord.id }, "Failed to update login metadata");
        }
      });

    void supabase
      .from("customer_contacts")
      .update({ last_login_at: now })
      .eq("id", contactRecord.id)
      .then(({ error }) => {
        if (error) {
          logger.error({ error: error.message, contactId: contactRecord.id }, "Failed to update contact metadata");
        }
      });

    const contactRole = contactRecord.role === "primary" ? "primary" : "secondary";

    await createCustomerSession(contactRecord.customer_id, parentCustomer.email as string, {
      contactId: contactRecord.id,
      contactRole,
    });

    const user = {
      id: contactRecord.customer_id as string,
      email: parentCustomer.email,
      first_name: contactRecord.first_name || parentCustomer.first_name,
      last_name: contactRecord.last_name || parentCustomer.last_name,
      contact_id: contactRecord.id as string,
      contact_role: contactRole,
      relationship: contactRecord.relationship ?? null,
      client_id: (parentCustomer as Record<string, unknown>).client_id ?? null,
      email_verified: Boolean(
        parentCustomer.email_verified_at ?? parentCustomer.verified_email ?? parentCustomer.is_portal_active
      ),
    };

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error: any) {
    logger.error({ error: error?.message || error, stack: error?.stack }, "Customer login error");
    return NextResponse.json({ success: false, error: CUSTOMER_LOGIN_ERROR }, { status: 401 });
  }
}
